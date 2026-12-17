import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareEncodeHumanArm } from "../arm-placement/prepareEncodeHumanArm";
import { prepareHumanArmAnglesAngles } from "../arm-placement/prepareHumanArmAnglesAngles";
import { prepareHumanArmSetup } from "../arm-trajectory/kinematics/prepareHumanArmSetup";
import { HUMAN_ARM_COORDINATE_ACCELERATIONS } from "../arm-trajectory/timing/HUMAN_ARM_COORDINATE_ACCELERATIONS";
import { HUMAN_ARM_COORDINATE_RATES } from "../arm-trajectory/timing/HUMAN_ARM_COORDINATE_RATES";
import { prepareHumanArmTrajectoryPlayback } from "../arm-trajectory/timing/prepareHumanArmTrajectoryPlayback";
import { MOTION_TIME_RESOLUTION } from "../authored-motion-timing/MOTION_TIME_RESOLUTION";
import { prepareAssembleHumanPosture } from "../body-kinematics/prepareAssembleHumanPosture";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { prepareHumanBeneathObservation } from "../reference-frames/prepareHumanBeneathObservation";

/** Approach the joints displayed by the first held frame, including its elbow branch. */
export function prepareSupportingDrape(
  context: IAutoMovieMotionHumanActionContext,
  motion: IAutoMovieMotionHumanPrepared,
  at: number,
  mode: "measure" | "place",
): IAutoMovieResult<{
  duration: number;
  tracks: IAutoMovieMotionHumanPreparedPosture[];
}, IAutoMovieMotionError, null> {
  const observe = prepareHumanBeneathObservation(
    { ...context, beneath: [motion] },
    motion.end,
  );
  // A zero-length authored approach must not use the linked pose as its
  // own entry. Compare the held joints with the actual initial posture.
  const from: ReturnType<typeof observe> = at === 0
    ? { success: true as const, value: context.entry.posture }
    : observe(0);
  if (!from.success) return from;
  const to = observe(at);
  if (!to.success) return withContactWarnings(to, from);
  const assemble = prepareAssembleHumanPosture(context.body);
  const first = assemble(from.value).pose;
  const last = assemble(to.value).pose;
  const tracks: IAutoMovieMotionHumanPreparedPosture[] = [];
  let duration = 0;
  for (const side of ["left", "right"] as const) {
    const setup = prepareHumanArmSetup(context.body, side);
    const encode = prepareEncodeHumanArm(setup);
    const angles = prepareHumanArmAnglesAngles(side);
    const start = encode(angles(first));
    const end = encode(angles(last));
    for (let axis = 0; axis < start.length; ++axis) {
      // For the two-stop quintic the derivative peaks at 1/2 and the
      // second derivative at (3 +/- sqrt(3))/6. Time and play the same
      // shoulder chart: interpolating clinical triples changes both peaks.
      const delta = Math.abs(end[axis]! - start[axis]!);
      duration = Math.max(duration,
        15 * delta / (8 * HUMAN_ARM_COORDINATE_RATES[axis]!),
        Math.sqrt(10 * delta / (Math.sqrt(3) * HUMAN_ARM_COORDINATE_ACCELERATIONS[axis]!)));
    }
    if (mode === "measure") continue;
    if (duration > at + MOTION_TIME_RESOLUTION)
      return withContactWarnings(refuseHumanMotion({
        kind: "participant", performer: context.subject, axis: "roles",
        value: at, feasible: { kind: "range", minimum: duration, maximum: null, unit: "s" },
        reason: "the agreed approach is too short to enter the displayed arm hold",
        fix: "include the helper's arm travel when agreeing the drape phase",
      }, context.offset), from, to);
    if (at === 0) continue;
    const zero = start.map(() => 0);
    const play = prepareHumanArmTrajectoryPlayback(
      [setup],
      [0, at],
      [[start, end]],
      0,
      {
        velocities: [[zero, zero]],
        accelerations: [[zero, zero]],
      },
    );
    const base = from.value;
    tracks.push({
      type: "posture",
      start: 0,
      end: at,
      over: true,
      slot: tracks.length,
      name: `support.drape.${side}`,
      channels: [`${side}Arm`],
      driven: [`${side}Arm`],
      read: (t) => {
        const arm = play(t);
        return {
          ...base,
          joints: {
            [setup.bones.upper]: arm.upper,
            [setup.bones.lower]: arm.lower,
            [setup.bones.hand]: arm.hand,
          },
        };
      },
    });
  }
  return withContactWarnings(
    { success: true, value: { duration, tracks } },
    from,
    to,
  );
}
