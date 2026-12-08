import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import type { IHumanEvaluated } from "./IHumanEvaluated";
import type { IRead } from "./IRead";
import type { IStep } from "./IStep";
import type { Sample } from "./Sample";
import { prepareSteps } from "./prepareSteps";
import { projectedSteps } from "./projectedSteps";

/** Bind the tracks and the joint-frame dependencies they use before reading. */
export function prepareEvaluation(
  body: IAutoMovieMotionHumanBody,
  motion: IAutoMovieMotionHumanPrepared,
  still: boolean,
  terminal?: number,
): Sample {
  const steps: readonly IStep[] = prepareSteps(body, motion, still, terminal);
  const coupled: boolean = steps.some(
    (step: IStep): boolean => step.dependencies !== undefined,
  );
  return (t, inputs, channels, beneath, near): IHumanEvaluated => {
    let read: IRead = {
      posture: {
        ...(beneath ?? {
          root: { x: 0, y: 0, z: 0 },
          yaw: 0,
          pitch: 0,
          roll: 0,
        }),
        joints: { ...beneath?.joints },
        limbs: {},
      },
      laid: [],
      closed: [],
    };
    if (channels !== undefined && coupled) {
      for (const { lay } of projectedSteps(steps, t, channels))
        read = lay(read, t, inputs, near);
    } else {
      for (const { reads, lay } of steps)
        if (reads(t, channels)) read = lay(read, t, inputs, near);
    }
    return { posture: read.posture, closed: read.closed };
  };
}
