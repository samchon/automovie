import {
  AutoMovieGeometryPhysics as Physics,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMoviePhysicalShapeNearest,
  IAutoMovieResolvedBone,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { effectorSite } from "../human-goals/effectorSite";
import type { IHumanAction } from "../human-action/IHumanAction";
import { motionFailure } from "../motion/motionFailure";
import type { IRig } from "../performance/retainedRigs";
import type { IStrikingSurface } from "./IStrikingSurface";

/**
 * Where the measured solids of a body part come nearest a ball.
 *
 * A ball meets a chest or a thigh wherever it arrives, not at the point that the
 * declaration names the part by.
 */
export function bodyTouch(
  actor: Reader.ISubject,
  rig: IRig | undefined,
  effector: Extract<IHumanAction.Part, { type: "custodyStrike" }>["props"]["effector"],
  centre: Vector,
): IAutoMovieResult<IStrikingSurface, IAutoMovieCompilerFinding, null> {
  let name: string | undefined;
  if (effector.type === "segment") name = effector.link;
  else {
    const site: string | undefined = effectorSite(effector);
    name = site === undefined ? undefined : rig?.sites.get(site)?.bone;
  }
  const segment = (rig?.geometry ?? rig?.segments ?? rig?.profile)?.segments.find((item) => item.bone === name);
  const joint: IAutoMovieResolvedBone | undefined = segment && actor.bones?.find((item) => item?.bone === name);
  if (!segment || !joint) return motionFailure("motion.impact", "reference", effector.type,
    "a posed body part with measured solids", "The ball has no surface to come off.", ["effector"]);
  const { bone } = joint;
  const world: Frame = Rigid.prepareCompose(actor.root)(Rigid.bone(joint));
  const local: Vector = Rigid.prepareLocalPoint(world)(centre);
  const rest: Frame = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  let nearest: IAutoMoviePhysicalShapeNearest.IResult | undefined;
  for (const shape of segment.shapes) {
    const found: IAutoMoviePhysicalShapeNearest.IResult = Physics.preparePhysicalShapeNearest(shape)(rest, local, local);
    if (!nearest || found.distance < nearest.distance) nearest = found;
  }
  if (!nearest) return motionFailure("motion.impact", "reference", bone, "a nearest solid",
    "The body part has no solid.", ["effector"]);
  return { success: true, value: { bone, material: nearest.point,
    normal: Rigid.prepareDirection(world)(nearest.normal), distance: nearest.distance } };
}
