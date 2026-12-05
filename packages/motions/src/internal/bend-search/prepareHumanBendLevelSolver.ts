import type { IAutoMovieVector3 } from "@automovie/interface";
import type { IHumanBendChain } from "./IHumanBendChain";
import type {
  IHumanBendSearchCandidate,
} from "./IHumanBendSearchCandidate";
import type { IHumanBendSearchScore } from "./IHumanBendSearchScore";
import {
  prepareSearchHumanBendSearch,
} from "./prepareSearchHumanBendSearch";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IHumanBendFixed as IFixed } from "./IHumanBendFixed";
import type { IHumanBendMoment as IMoment } from "./IHumanBendMoment";
import type {
  IHumanBendCarried as ICarried,
} from "./IHumanBendCarried";
import type { IHumanBendArmPreset } from "./IHumanBendArmPreset";

/** Choose an admitted elbow by target height and its stable tie score. */
export function prepareHumanBendLevelSolver(
  props: IFixed,
  preparePreset: IHumanBendArmPreset,
  value: string,
  segment: string,
  height: (chain: IHumanBendChain, moment: IMoment) => number,
  tied: (moment: IMoment) => (candidate: IHumanBendSearchCandidate) => number,
): (moment: IMoment) => IAutoMovieVector3 {
  const fallback: ((posture: ICarried) => IAutoMovieVector3) | undefined =
    props.fallback === undefined
      ? undefined
      : preparePreset(
          props.body,
          props.side,
          props.fallback,
        );
  const search: ReturnType<typeof prepareSearchHumanBendSearch> =
    prepareSearchHumanBendSearch(props.body, props.side);
  return (moment: IMoment): IAutoMovieVector3 => {
    const tie: (candidate: IHumanBendSearchCandidate) => number = tied(moment);
    const found: IHumanBendSearchCandidate | string = search(moment)(
      moment,
      (
        chain: IHumanBendChain,
      ): ((
        candidate: IHumanBendSearchCandidate,
      ) => IHumanBendSearchScore) => {
        const held: number = height(chain, moment);
        return (
          candidate: IHumanBendSearchCandidate,
        ): IHumanBendSearchScore => ({
          get overshoot(): number {
            return candidate.overshoot;
          },
          floor: candidate.floor,
          positive: candidate.positive,

          // Metres from the held height; the second key only breaks a tie.
          deviation: Math.abs(candidate.elbow.y - held) + 1e-4 * tie(candidate),
        });
      },
    );
    if (typeof found !== "string" && found.overshoot === 0) return found.elbow;
    if (fallback !== undefined) return fallback(moment.posture);
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "elbow",
      value,
      feasible: { kind: "alternatives", values: ["natural"] },
      reason: `no elbow place holds the ${props.side} ${segment} for this hand goal: ${
        typeof found === "string"
          ? found
          : "every place leaves a joint out of range or the forearm inside the body"
      }`,
      fix: "leave the elbow natural, or move the target to where the arm can bend to it",
    });
  };
}
