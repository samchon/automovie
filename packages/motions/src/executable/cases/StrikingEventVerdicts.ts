import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { StrikingVerdicts } from "./StrikingVerdicts";

/*
 * The striking capture's verdicts read off a plan's events rather than off a
 * strike's displayed limb: whether a defence's events class as its declared
 * outcome, and whether a late kick redirect is refused.
 */
export namespace StrikingEventVerdicts {
  export function defence(
    id: string,
    segment: StrikingVerdicts.ITimed & {
      id: string;
      params: IDefenceParams;
    },
  ): IMotionCaptureCase.IVerdict {
    const name: string = `${id} ${segment.id} defence`;
    const read: number | undefined = StrikingVerdicts.at(segment, "read");
    const set: number | undefined = StrikingVerdicts.at(segment, "set");
    const met: number | undefined = StrikingVerdicts.at(segment, "contact");
    if (read === undefined || set === undefined || met === undefined)
      return {
        name,
        passed: false,
        detail: `the plan lacks its ${[
          ...(read === undefined ? ["read"] : []),
          ...(set === undefined ? ["set"] : []),
          ...(met === undefined ? ["contact"] : []),
        ].join(", ")} event`,
      };
    const margin: number = met - set;
    const movement: number = set - read;
    const shown: string =
      margin >= 0 ? "inTime" : margin > -0.5 * movement ? "late" : "fail";
    const params: IDefenceParams = segment.params;
    return {
      name,
      passed: params.outcome === undefined || params.outcome === shown,
      detail: `read at ${read.toFixed(3)} s, set at ${set.toFixed(3)} s, contact at ${met.toFixed(3)} s: ${shown} (margin ${(1000 * margin).toFixed(0)} ms over a ${(1000 * movement).toFixed(0)} ms movement); declared ${params.outcome ?? "none"}`,
    };
  }

  export function refusal(attempt: () => unknown): IMotionCaptureCase.IVerdict {
    let message: string | undefined;
    try {
      attempt();
    } catch (error) {
      message = error instanceof Error ? error.message : String(error);
    }
    return {
      name: "redirect after the chamber key refused",
      passed:
        message !== undefined && message.includes("cannot be cut into kick"),
      detail: `${message ?? "accepted"}; bound the "cannot be cut into kick" refusal`,
    };
  }
}

type IDefenceParams = { outcome?: string };
