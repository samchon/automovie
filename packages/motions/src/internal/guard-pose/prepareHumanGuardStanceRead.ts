import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { HUMAN_STANCE_BOUNCE } from "./HUMAN_STANCE_BOUNCE";
import { HUMAN_STANCE_RATE } from "./HUMAN_STANCE_RATE";
import { HUMAN_STANCE_TUCK } from "./HUMAN_STANCE_TUCK";
import type { IHumanGuardStanceState } from "./IHumanGuardStanceState";

/** Prepare a read of the root, neck and head through the stance clock. */
export function prepareHumanGuardStanceRead(
  stood: IHumanGuardStanceState,
): (t: number) => IAutoMovieMotionHumanPosture {
  const entry: IAutoMovieMotionHumanPosture = stood.entry;
  const sink: number = Math.abs(Math.min(0, stood.height - entry.root.y));
  const neck: readonly [number, number, number] = entry.joints.neck ?? [0, 0, 0];
  const head: readonly [number, number, number] = entry.joints.head ?? [0, 0, 0];
  const { share } = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return (t: number): IAutoMovieMotionHumanPosture => {
    const s: number = share(
      Math.min(1, Math.max(0, (t - stood.start) / (stood.end - stood.start))),
    );
    const bounce: number =
      stood.bounce && t > stood.end
        ? HUMAN_STANCE_BOUNCE *
          sink *
          0.5 *
          (1 - Math.cos(2 * Math.PI * HUMAN_STANCE_RATE * (t - stood.end)))
        : 0;
    return {
      ...entry,
      root: {
        x: entry.root.x + (stood.centre.x - entry.root.x) * s,
        y: entry.root.y + (stood.height - entry.root.y) * s - bounce,
        z: entry.root.z + (stood.centre.z - entry.root.z) * s,
      },
      yaw: entry.yaw + stood.turn * s,
      joints: {
        ...entry.joints,
        neck: [
          neck[0] + (HUMAN_STANCE_TUCK - neck[0]) * s,
          neck[1],
          neck[2] + stood.facing * s,
        ],
        head: [head[0], head[1], head[2] + stood.facing * s],
      },
    };
  };
}
