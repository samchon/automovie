import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsEasedStep } from "../../services/AutoMovieKinematicsEasedStep";
import type { IEasedStep } from "./IEasedStep";
import { easedShare } from "./easedShare";
import { readEasedStep } from "./readEasedStep";

/** Evaluate one target share or product against an already prepared peak step. */
export function answerEasedStep(
  step: IEasedStep,
  peak: number,
  knownGreatest: number | null,
  meets: AutoMovieKinematicsEasedStep.IProps["meets"],
): {
  readonly greatest: number;
  readonly result: IAutoMovieStagingResult<AutoMovieKinematicsEasedStep.IStep>;
} {
  const share: number = meets.type === "share"
    ? meets.share
    : easedShare(step, meets.product);
  const [done, speed]: readonly [number, number, number] = readEasedStep(step, share);
  const greatest: number = knownGreatest ??
    (share === peak ? speed : readEasedStep(step, peak)[1]);
  const product: number = share <= step.bends[0] ? 3 : (share * speed) / done;
  return {
    greatest,
    result: {
      success: true,
      value: {
        ...step,
        greatest,
        share,
        done,
        product,
      },
    },
  };
}
