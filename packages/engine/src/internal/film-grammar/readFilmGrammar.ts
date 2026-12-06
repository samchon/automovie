import {
  AutoMovieGrammarStyleIntent,
  type IAutoMovieGrammarDiagnostic,
  type IAutoMovieGrammarInput,
  type IAutoMovieGrammarReading,
  type IAutoMovieGrammarStyleClaim,
  type IAutoMovieNormalizedGrammarShot,
} from "@automovie/interface";

import { AutoMovieEngineGrammarStyleSuppression } from "../../film/AutoMovieEngineGrammarStyleSuppression";
import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";
import { DEFAULT_MINIMUM_CUT_ANGLE_DEGREES } from "./DEFAULT_MINIMUM_CUT_ANGLE_DEGREES";
import { DEFAULT_REESTABLISH_DISTANCE } from "./DEFAULT_REESTABLISH_DISTANCE";
import type { IGrammarShotSizes } from "./IGrammarShotSizes";
import { assertGrammarPositive } from "./assertGrammarPositive";
import { claimKey } from "./claimKey";
import { inspectGrammarCut } from "./inspectGrammarCut";
import { inspectShotSize } from "./inspectShotSize";
import { normalizeGrammarShot } from "./normalizeGrammarShot";
import { prepareGrammarShotSizes } from "./prepareGrammarShotSizes";

export function readFilmGrammar(
  props: IAutoMovieGrammarInput,
): IAutoMovieGrammarReading {
  const minimumCutAngleDegrees: number =
    props.minimumCutAngleDegrees ?? DEFAULT_MINIMUM_CUT_ANGLE_DEGREES;
  const reestablishDistance: number =
    props.reestablishDistance ?? DEFAULT_REESTABLISH_DISTANCE;
  assertGrammarPositive(minimumCutAngleDegrees, "minimumCutAngleDegrees");
  assertGrammarPositive(reestablishDistance, "reestablishDistance");
  const shots: IAutoMovieNormalizedGrammarShot[] = props.shots.map(
    (
      shot: IAutoMovieGrammarInput["shots"][number],
    ): IAutoMovieNormalizedGrammarShot => normalizeGrammarShot(shot),
  );
  shots.forEach(
    (shot: IAutoMovieNormalizedGrammarShot, index: number): void => {
      if (
        shots.findIndex(
          (other: IAutoMovieNormalizedGrammarShot): boolean =>
            other.id === shot.id,
        ) < index
      )
        throw new Error(`Film grammar shot id "${shot.id}" is duplicated.`);
    },
  );
  const sizes: IGrammarShotSizes[] = prepareGrammarShotSizes(shots);

  const diagnostics: IAutoMovieGrammarDiagnostic[] = [];
  shots.forEach((shot: IAutoMovieNormalizedGrammarShot, i: number): void =>
    inspectShotSize(diagnostics, shot, sizes[i]!),
  );
  for (let i: number = 1; i < shots.length; ++i)
    inspectGrammarCut(
      diagnostics,
      shots[i - 1]!,
      shots[i]!,
      sizes[i - 1]!.end,
      sizes[i]!.start,
      { minimumCutAngleDegrees, reestablishDistance },
    );
  if (shots.length !== 0) {
    const sum: number = shots.reduce(
      (sum: number, shot: IAutoMovieNormalizedGrammarShot): number =>
        sum + shot.duration,
      0,
    );
    const average: number = sum / shots.length;
    diagnostics.push({
      code: "grammar-pacing",
      severity: "advisory",
      shot: shots[shots.length - 1]!.id,
      previousShot: null,
      fact: `edited durations are [${shots
        .map(
          (shot: IAutoMovieNormalizedGrammarShot): string =>
            `${AutoMovieEngineMath.roundToThousandths(shot.duration)}s`,
        )
        .join(
          ", ",
        )}], average shot length ${AutoMovieEngineMath.roundToThousandths(average)}s`,
      impact:
        "the duration series is the measurable basis for judging whether the cut rhythm serves the beat",
      recovery:
        "compare the duration series with the intended dramatic cadence, then trim, extend, or explicitly mark rhythmic-pacing",
    });
  }
  // Which declaration excepted which finding is decided exactly once, here,
  // while the decision is being made. Recomputing it downstream from the same
  // table is how a suppression and a report of that suppression come to
  // disagree about the same edit.
  const exercised: string[] = [];
  const reported: IAutoMovieGrammarDiagnostic[] = diagnostics.filter(
    (diagnostic: IAutoMovieGrammarDiagnostic): boolean => {
      if (diagnostic.code === "grammar-pacing") {
        // Pacing is the one film-wide finding, so any participating shot's
        // marker excepts it and every such marker is exercised by it.
        const marked: IAutoMovieNormalizedGrammarShot[] = shots.filter(
          (shot: IAutoMovieNormalizedGrammarShot): boolean =>
            shot.styleIntent.includes("rhythmic-pacing"),
        );
        for (const shot of marked)
          exercised.push(claimKey(shot.id, "rhythmic-pacing"));
        return marked.length === 0;
      }
      const shot: IAutoMovieNormalizedGrammarShot = shots.find(
        (candidate: IAutoMovieNormalizedGrammarShot): boolean =>
          candidate.id === diagnostic.shot,
      )!;
      const intent: AutoMovieGrammarStyleIntent | undefined =
        shot.styleIntent.find(
          (candidate: AutoMovieGrammarStyleIntent): boolean =>
            AutoMovieEngineGrammarStyleSuppression[candidate] ===
            diagnostic.code,
        );
      if (intent === undefined) return true;
      exercised.push(claimKey(shot.id, intent));
      return false;
    },
  );
  const claims: IAutoMovieGrammarStyleClaim[] = shots.flatMap(
    (shot: IAutoMovieNormalizedGrammarShot): IAutoMovieGrammarStyleClaim[] =>
      shot.styleIntent.map(
        (intent: AutoMovieGrammarStyleIntent): IAutoMovieGrammarStyleClaim => ({
          shot: shot.id,
          intent,
        }),
      ),
  );
  return {
    reported,
    unmatched: claims.filter(
      (claim: IAutoMovieGrammarStyleClaim): boolean =>
        exercised.includes(claimKey(claim.shot, claim.intent)) === false,
    ),
  };
}
