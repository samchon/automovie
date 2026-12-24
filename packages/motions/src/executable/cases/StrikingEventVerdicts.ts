import type {
  IAutoMovieCompilerMotion,
  IAutoMovieMotionHumanDefenceOutcome,
} from "@automovie/interface";

import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";

/** Verdicts read off the events of a defence and off a refused cut. */
export namespace StrikingEventVerdicts {
  export type Outcome = IAutoMovieMotionHumanDefenceOutcome.Outcome;

  export interface IDefence {
    /** Film seconds at which the defender has read the strike and starts to move. */
    read: number;

    /** Film seconds at which the defence is in place. */
    set: number;

    /** The attacker's own impact in film seconds, never the defender's reading of it. */
    impact: number;
  }

  /**
   * Class a defence as the reaction contract does: in place by the impact is in
   * time, at least half made by then is late and anything else fails.
   */
  export function classify({ read, set, impact }: IDefence): Outcome {
    const margin: number = impact - set;
    return margin >= 0 ? "inTime" : margin >= -0.5 * (set - read) ? "late" : "fail";
  }

  /** The defence moves, and has the promised outcome when the scenario promises one. */
  export function defence(name: string, props: IDefence, promised?: Outcome): IMotionCaptureCase.IVerdict {
    const shown: Outcome = classify(props);
    return {
      name,
      passed: props.set > props.read && (promised === undefined || shown === promised),
      detail: `read at ${props.read.toFixed(3)} s, set at ${props.set.toFixed(3)} s, impact at ${props.impact.toFixed(3)} s: ${shown}; promised ${promised ?? "none"}`,
    };
  }

  /**
   * A cut outside its declared window is refused on its time, and on nothing
   * else.
   *
   * @param errors The refusal's findings, or null when the cut was accepted.
   */
  export function lateCut(
    name: string,
    errors: readonly IAutoMovieCompilerMotion.IFinding[] | null,
  ): IMotionCaptureCase.IVerdict {
    if (errors === null) return { name, passed: false, detail: "the cut was accepted" };
    return {
      name,
      passed: errors.length !== 0 && errors.every((row) =>
        "producer" in row && row.producer === "motion.interruption" && row.kind === "timing"),
      detail: JSON.stringify(errors),
    };
  }
}
