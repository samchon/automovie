import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEnginePhysics,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
  type AutoMovieEnginePhysicsGjkTypes,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanPropReader,
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeBounds,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { wardrobeOpeningMidpoint } from "../../internal/apparel/hands/wardrobeOpeningMidpoint";
import { createWardrobeRefusal } from "../../internal/apparel/hands/createWardrobeRefusal";
import { readWardrobeAffordance } from "../../internal/apparel/hands/readWardrobeAffordance";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanCollidersPlaced } from "../../internal/collider-placement/prepareHumanCollidersPlaced";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { prepareStrikingRegion } from "../../internal/striking-body/prepareStrikingRegion";
import type { HumanThreadInput } from "./HumanThreadInput";
import type { IHumanClosedCollarCourse as ICollarCourse } from "./IHumanClosedCollarCourse";

/**
 * Clegg et al.'s alignment and traversal split, specialized to rigid axial
 * travel. Reuse the neck-loop midpoint of nape and throat as the seat.
 *
 * https://faculty.cc.gatech.edu/~turk/paper_pages/2015_animating_human_dressing/animating_dressing.pdf
 */
function course(
  context: IAutoMovieMotionHumanActionContext,
  props: HumanThreadInput,
  stage: "measure" | "prepare",
): ICollarCourse {
  const { held, garment }: HumanThreadInput = props;
  if (props.direction === "off")
    throw createWardrobeRefusal("opening", props.opening, "a worn collar needs a displayed wear-to-hold transfer before it can be lifted");
  if (held === undefined || context.entry.holds[held.hand] !== garment)
    throw createWardrobeRefusal("opening", props.opening, "enter holding the collar at its declared material handle");
  if (context.beneath?.length)
    throw createWardrobeRefusal("base", context.subject, "the rigid collar needs a stationary head and neck through the passage");
  const reader: IAutoMovieMotionHumanPropReader = context.prop(garment);
  const shapes: readonly IAutoMoviePhysicalShape[] = reader.prop.shapes ?? [];
  if (shapes.length === 0 || reader.prop.hasArticulations === true)
    throw createWardrobeRefusal("opening", props.opening, "the collar needs its rigid rim colliders and fixed aperture");
  const aperture: IAutoMovieAffordance = readWardrobeAffordance(
    reader.prop,
    props.opening,
    "aperture",
  );
  const local: IAutoMovieRigidTransform = wardrobeOpeningMidpoint(aperture);
  const start: IAutoMovieRigidTransform = reader.frame(context.entry.time);
  const initial: IAutoMovieRigidTransform =
    AutoMovieEngineRigidTransform.prepareCompose(start)(local);
  const normal: IAutoMovieVector3 =
    AutoMovieEngineRigidTransform.prepareDirection(initial)({
      x: 0,
      y: 0,
      z: 1,
    });
  const requested: readonly AutoMovieHumanoidBone[] =
    stage === "prepare" ? UPPER : HEAD;
  const bones: IAutoMovieResolvedBones = preparePoseBones(context.body, requested)(
    context.entry.pose,
  );
  function region(site: AutoMovieHumanoidRegion): IAutoMovieVector3 {
    return prepareStrikingRegion(context.body, site)(bones).point;
  }
  const neck: IAutoMovieVector3 =
    AutoMovieEngineVector3.prepareLerp(region("nape"), region("throat"))(0.5);
  const up: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.subtract(region("crown"), neck),
  );
  if (AutoMovieEngineVector3.dot(normal, up) <
    Math.cos((AutoMovieEngineFilmTolerance.SITE_ATTITUDE * Math.PI) / 180))
    throw createWardrobeRefusal("opening", props.opening, "the staged aperture must face along the wearer's neck axis");

  const seated: IAutoMovieRigidTransform = {
    position: neck,
    rotation: initial.rotation,
  };
  const colliders: readonly IAutoMovieMotionHumanColliders.IPlaced[] =
    prepareHumanCollidersPlaced(context.body, requested)(bones);
  // The aperture constrains its plane. The material sweep checks clearance
  // as the rim reaches the neck plane, which can lie above part of the chin.
  const head: IHeadFootprint = readHead(colliders, seated);
  const tolerance: number = AutoMovieEngineFilmTolerance.RIGID;
  if (
    head.halfWidth > aperture.width! / 2 + tolerance ||
    head.halfHeight > aperture.height! / 2 + tolerance
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "opening",
      value: { width: 2 * head.halfWidth, height: 2 * head.halfHeight },
      reason: "the displayed head does not fit through the seated collar's opening",
      fix: "stage a larger neutral collar or a different wearer",
    });
  const front: number = AutoMovieEngineVector3.dot(
    AutoMovieEngineVector3.subtract(initial.position, neck),
    normal,
  );
  if (front < head.high - tolerance)
    throw createWardrobeRefusal("opening", props.opening, "stage the collar wholly above the head before entering this straight passage");
  const place: (socket: IAutoMovieRigidTransform) => IAutoMovieRigidTransform =
    AutoMovieEngineRigidTransform.prepareParent(local);
  const opening: IAutoMovieRigidTransform = place({
    ...seated,
    position: AutoMovieEngineVector3.addScaled(neck, normal, head.high),
  });
  const clear: IAutoMovieRigidTransform = place(seated);
  if (stage === "prepare") certifyCourse(shapes, colliders, [start, opening, clear], garment);
  return { entry: start, opening, clear };
}

interface IHeadFootprint {
  halfWidth: number;
  halfHeight: number;
  high: number;
}

/** Read the aperture-plane footprint and the farthest point along its normal. */
function readHead(
  colliders: readonly IAutoMovieMotionHumanColliders.IPlaced[],
  aperture: IAutoMovieRigidTransform,
): IHeadFootprint {
  const relative: (world: IAutoMovieRigidTransform) => IAutoMovieRigidTransform =
    AutoMovieEngineRigidTransform.prepareRelative(aperture);
  const out: IHeadFootprint = { halfWidth: 0, halfHeight: 0, high: -Infinity };
  for (const { bone, shapes, pose } of colliders) {
    if (bone !== "head") continue;
    const at: IAutoMovieRigidTransform = relative(pose);
    for (const shape of shapes) {
      const { min, max }: IAutoMoviePhysicalShapeBounds.IResult =
        AutoMovieEnginePhysics.preparePhysicalShapeBounds(shape)(at);
      out.halfWidth = Math.max(out.halfWidth, -min.x, max.x);
      out.halfHeight = Math.max(out.halfHeight, -min.y, max.y);
      out.high = Math.max(out.high, max.z);
    }
  }
  if (out.high === -Infinity)
    throw createWardrobeRefusal("opening", "head", "the body needs displayed head colliders");
  return out;
}

/** The engine's convex cast is exact over a straight span with fixed rotation. */
function certifyCourse(
  shapes: readonly IAutoMoviePhysicalShape[],
  colliders: readonly IAutoMovieMotionHumanColliders.IPlaced[],
  route: readonly [IAutoMovieRigidTransform, IAutoMovieRigidTransform, IAutoMovieRigidTransform],
  garment: string,
): void {
  const floor: number = -AutoMovieEngineFilmTolerance.RIGID;
  const gap: ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeGjk> =
    AutoMovieEnginePhysics.preparePhysicalShapeGjk(floor);
  const obstacles: readonly AutoMovieEnginePhysicsGjkTypes.ISolid[] =
    colliders.flatMap(({ pose, shapes }) =>
      shapes.map((shape) =>
        AutoMovieEnginePhysics.preparePhysicalShapeGjkSolid(shape)(pose),
      ),
    );
  for (const shape of shapes) {
    const read: ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeGjkSolid> =
      AutoMovieEnginePhysics.preparePhysicalShapeGjkSolid(shape);
    const [a, b, c]: AutoMovieEnginePhysicsGjkTypes.ISolid[] = route.map(read);
    for (const sweep of [
      AutoMovieEnginePhysics.physicalShapeGjkCast(a!, b!, 0),
      AutoMovieEnginePhysics.physicalShapeGjkCast(b!, c!, 0),
    ])
      if (obstacles.some((other) => gap(sweep, other).lower < floor))
        throw createWardrobeRefusal("reach", garment, "the collar rim cannot clear the displayed head or upper torso along the straight route");
  }
}

const HEAD: readonly AutoMovieHumanoidBone[] = ["head", "neck"];

const UPPER: readonly AutoMovieHumanoidBone[] = [
  ...HEAD,
  "chest",
  "upperChest",
  "leftShoulder",
  "rightShoulder",
];

export { course as prepareHumanClosedCollarCourse };
