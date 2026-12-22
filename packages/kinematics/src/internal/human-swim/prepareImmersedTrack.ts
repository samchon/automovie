import { AutoMovieGeometryBoneIndex as Index } from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieJointPose,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { ISupportTrack } from "../human-support/ISupportTrack";
import { motionFailure } from "../motion/motionFailure";
import type { IRig } from "../performance/retainedRigs";
import { prepareWaterPose } from "./prepareWaterPose";
import { surfaceStroke } from "./surfaceStroke";

/**
 * Prepare a fixed-duration passive immersion or single immersed breaststroke
 * on a level water plane with no rigid contact support.
 */
export function prepareImmersedTrack(
  { row }: IHumanAction,
  { props }: Extract<IHumanAction.Part, { type: "immersed" }>,
  rig: IRig,
  entry: Frame,
  times: ReadonlyMap<string, number>,
  entered?: readonly IAutoMovieJointPose[],
): IAutoMovieResult<ISupportTrack, IAutoMovieCompilerFinding, null> {
  const fail = (kind: string, reason: string, axis: string = row.action) =>
    motionFailure(
      "motion.swim",
      kind,
      axis,
      "a measured immersed body on an ordered water interval",
      reason,
    );
  if (!rig.resolve || !rig.skeleton)
    return fail("reference", "The immersed swimmer has no articulated reference pose.");
  const start: number | undefined = times.get(props.start);
  const end: number | undefined = times.get(props.end);
  if (start === undefined || end === undefined || start >= end)
    return fail("timing", "The immersion window requires ordered start and end instants.");
  if (props.water.density !== undefined && props.water.density <= 0)
    return fail("parameter", "Water density must be positive.", "density");
  if (props.speed !== undefined && props.speed < 0)
    return fail("parameter", "Immersed speed cannot be negative.", "speed");
  // The body settles at the waterline without momentum, buoyancy or drag.
  if (props.speed) return fail("service", "No law carries the body through the water at a speed.", "speed");
  if (props.water.density !== undefined)
    return fail("service", "No law floats the body higher or lower in a denser water.", "density");
  if (props.water.fins) return fail("service", "No law drives the body with fins.", "fins");

  const strokeName: "breaststroke" | "float" =
    props.stroke === "breaststroke" ? "breaststroke" : "float";
  const stroke = surfaceStroke(strokeName)!;
  const pelvis = rig.resolve({ skeleton: rig.skeleton.id, root: null, joints: [] })[Index.hips]?.worldPosition;
  if (!pelvis)
    return fail("reference", "The immersed swimmer has no measured pelvis.");
  const at = prepareWaterPose({
    entry,
    entered,
    pelvis,
    pitch: stroke.pitchDeg,
    height: props.water.surface,
    start,
    settled: end,
    joints(time: number) {
      const u: number = (time - start) / (end - start);
      return stroke.joints(u <= 0 || u >= 1 ? 0 : 2 * Math.PI * u);
    },
  });
  if (!at)
    return fail("reference", "The entered body lies on its side and has no heading.");
  return {
    success: true,
    value: {
      contacts: [],
      footfalls: [],
      airborne: [{ start, end }],
      knots: [start, end],
      at,
    },
  };
}
