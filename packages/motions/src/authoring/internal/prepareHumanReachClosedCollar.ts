import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEnginePhysics,
  type AutoMovieEnginePhysicsGjkTypes,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanReach,
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeBounds,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanTimingSeconds } from "../../compose/internal/humanTimingSeconds";
import { humanTimingTransport } from "../../compose/internal/humanTimingTransport";
import { joinHumanParts } from "../../compose/prepared/joinHumanParts";
import { prepareHumanPart } from "../../compose/prepared/prepareHumanPart";
import { wardrobeHands } from "../../dressing/internal/wardrobeHands";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanCollidersPlaced } from "../../posture/internal/prepareHumanCollidersPlaced";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { StrikingBody } from "../../striking/internal/StrikingBody";
import { AutoMovieMotionHumanCustody } from "../AutoMovieMotionHumanCustody";
import type {
  HumanThreadInput,
  IHumanThreadMeasure,
} from "./prepareHumanReachThread";

/** Measure a level held collar's approach and straight head passage. */
export function measureHumanReachClosedCollar(
  context: IAutoMovieMotionHumanActionContext,
  props: HumanThreadInput,
): IHumanThreadMeasure {
  const { entry, opening, clear }: ICollarCourse = course(context, props, "measure");
  const first: number = humanTimingTransport(
    AutoMovieEngineVector3.distance(entry.position, opening.position),
  );
  const last: number = first + humanTimingTransport(
    AutoMovieEngineVector3.distance(opening.position, clear.position),
  );
  return { opening: first, clear: last, end: last + humanTimingSeconds("brief") };
}

/** Lower a closed rigid collar over a stationary head and wear it at release. */
export function prepareHumanReachClosedCollar<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanReach.IThread<Instant>,
  times: IHumanThreadMeasure,
): IAutoMovieMotionHumanPreparedPart {
  const { phases, garment, held }: typeof props = props;
  const route: ICollarCourse = course(context, props, "prepare");
  return joinHumanParts([
    AutoMovieMotionHumanCustody.share(context, {
      phases,
      prop: garment,
      frame: { type: "world", transform: IDENTITY },
      holders: [{ side: held!.hand, site: held!.site, end: "end" as Instant }],
      path: [
        { time: "start" as Instant, pose: route.entry },
        { time: props.times.opening, pose: route.opening },
        { time: props.times.clear, pose: route.clear },
      ],
    }),
    prepareHumanPart({
      events: [
        { name: "collarOpening", time: times.opening },
        { name: "collarClear", time: times.clear },
        { name: "collarWorn", time: times.end },
      ],
      wears: [{ prop: garment, bone: "neck", start: 1 }],
    }),
  ]);
}

interface ICollarCourse {
  entry: IAutoMovieRigidTransform;
  opening: IAutoMovieRigidTransform;
  clear: IAutoMovieRigidTransform;
}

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
    throw wardrobeHands.refusal("opening", props.opening, "a worn collar needs a displayed wear-to-hold transfer before it can be lifted");
  if (held === undefined || context.entry.holds[held.hand] !== garment)
    throw wardrobeHands.refusal("opening", props.opening, "enter holding the collar at its declared material handle");
  if (context.beneath?.length)
    throw wardrobeHands.refusal("base", context.subject, "the rigid collar needs a stationary head and neck through the passage");
  const reader: IAutoMovieMotionHumanPropReader = context.prop(garment);
  const shapes: readonly IAutoMoviePhysicalShape[] = reader.prop.shapes ?? [];
  if (shapes.length === 0 || reader.prop.hasArticulations === true)
    throw wardrobeHands.refusal("opening", props.opening, "the collar needs its rigid rim colliders and fixed aperture");
  const aperture: IAutoMovieAffordance = wardrobeHands.site(reader.prop, props.opening, "aperture");
  const local: IAutoMovieRigidTransform = wardrobeHands.middle(aperture);
  const start: IAutoMovieRigidTransform = reader.frame(context.entry.time);
  const initial: IAutoMovieRigidTransform =
    AutoMovieEngineRigidTransform.prepareCompose(start)(local);
  const normal: IAutoMovieVector3 =
    AutoMovieEngineRigidTransform.prepareDirection(initial)({ x: 0, y: 0, z: 1 });
  const requested: readonly AutoMovieHumanoidBone[] =
    stage === "prepare" ? UPPER : HEAD;
  const bones: IAutoMovieResolvedBones = preparePoseBones(context.body, requested)(
    context.entry.pose,
  );
  function region(site: AutoMovieHumanoidRegion): IAutoMovieVector3 {
    return StrikingBody.prepareRegion(context.body, site)(bones).point;
  }
  const neck: IAutoMovieVector3 =
    AutoMovieEngineVector3.prepareLerp(region("nape"), region("throat"))(0.5);
  const up: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.subtract(region("crown"), neck),
  );
  if (AutoMovieEngineVector3.dot(normal, up) <
    Math.cos((AutoMovieEngineFilmTolerance.SITE_ATTITUDE * Math.PI) / 180))
    throw wardrobeHands.refusal("opening", props.opening, "the staged aperture must face along the wearer's neck axis");

  const seated: IAutoMovieRigidTransform = { position: neck, rotation: initial.rotation };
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
    AutoMovieEngineVector3.subtract(initial.position, neck), normal,
  );
  if (front < head.high - tolerance)
    throw wardrobeHands.refusal("opening", props.opening, "stage the collar wholly above the head before entering this straight passage");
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
    throw wardrobeHands.refusal("opening", "head", "the body needs displayed head colliders");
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
      shapes.map((shape) => AutoMovieEnginePhysics.preparePhysicalShapeGjkSolid(shape)(pose)),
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
        throw wardrobeHands.refusal("reach", garment, "the collar rim cannot clear the displayed head or upper torso along the straight route");
  }
}

const IDENTITY: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

const HEAD: readonly AutoMovieHumanoidBone[] = ["head", "neck"];
const UPPER: readonly AutoMovieHumanoidBone[] = [
  ...HEAD, "chest", "upperChest", "leftShoulder", "rightShoulder",
];
