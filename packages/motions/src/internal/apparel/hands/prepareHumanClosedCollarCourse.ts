import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanPropReader,
  IAutoMoviePhysicalShape,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareHumanCollidersPlaced } from "../../collider-placement/prepareHumanCollidersPlaced";
import { prepareStrikingRegion } from "../../striking-body/prepareStrikingRegion";
import type { HumanThreadInput } from "../overhead/HumanThreadInput";
import type { IHumanClosedCollarCourse as ICollarCourse } from "../overhead/IHumanClosedCollarCourse";
import { CLOSED_COLLAR_HEAD as HEAD } from "./CLOSED_COLLAR_HEAD";
import { CLOSED_COLLAR_UPPER as UPPER } from "./CLOSED_COLLAR_UPPER";
import { createWardrobeRefusal } from "./createWardrobeRefusal";
import type { IHeadFootprint } from "./prepare-human-closed-collar-course/IHeadFootprint";
import { certifyCourse } from "./prepare-human-closed-collar-course/certifyCourse";
import { readHead } from "./prepare-human-closed-collar-course/readHead";
import { readWardrobeAffordance } from "./readWardrobeAffordance";
import { wardrobeOpeningMidpoint } from "./wardrobeOpeningMidpoint";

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

export { course as prepareHumanClosedCollarCourse };
