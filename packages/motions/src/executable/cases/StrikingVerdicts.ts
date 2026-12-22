import type {
  AutoMovieHumanoidBone,
  IAutoMovieCompilerMotion,
  IAutoMoviePerformanceReader,
} from "@automovie/interface";

import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import type { StrikingLimb } from "./StrikingLimb";
import { everydayVerdicts } from "./internal/everydayVerdicts";

/**
 * Every verdict of one strike evaluated through public compiler reads.
 */
export function StrikingVerdicts(
  strike: StrikingVerdicts.IStrike,
): IMotionCaptureCase.IVerdict[] {
  return [
    StrikingVerdicts.contact(strike),
    StrikingVerdicts.penetration(strike),
    ...StrikingVerdicts.slip(strike),
    StrikingVerdicts.rangeOfMotion(strike),
    ...(strike.action.action === "kick" ? [StrikingVerdicts.goal(strike)] : []),
  ];
}

export namespace StrikingVerdicts {
  export type Class = "guard" | "head" | "trunk" | "leg";

  export interface ITimed {
    offset: number;
    end: number;
    motion: {
      end: number;
      events: readonly { name: string; time: number }[];
      decisive?: string;
    };
  }

  export interface IDeclared {
    feint?: number;
    accuracy?: unknown;
  }

  export interface IStrike {
    motion: IAutoMovieCompilerMotion;
    reader: IAutoMoviePerformanceReader;
    id: string;
    other?: string;
    action: IAutoMoviePerformanceReader.IAction;
    limb: StrikingLimb.End;
    meets?: readonly Class[];
  }

  export function at(segment: ITimed, event: string): number | undefined {
    const time = segment.motion.events.find((e) => e.name === event)?.time;
    return time === undefined ? undefined : segment.offset + time;
  }

  export function peak(segment: ITimed): number {
    const contact = segment.motion.decisive === undefined
      ? undefined
      : segment.motion.events.find((e) => e.name === segment.motion.decisive)?.time;
    return Math.min(
      segment.end,
      contact !== undefined
        ? segment.offset + contact
        : (at(segment, "shown") ?? at(segment, "chamber") ?? segment.end),
    );
  }

  export function classify(bone: AutoMovieHumanoidBone): Class {
    if (/^(head|neck|jaw)$|Eye$/.test(bone)) return "head";
    if (/^(hips|spine|chest|upperChest)$/.test(bone)) return "trunk";
    if (/(UpperLeg|LowerLeg|Foot|Toes)$/.test(bone)) return "leg";
    return "guard";
  }

  export function contact(strike: IStrike): IMotionCaptureCase.IVerdict {
    const name = `${strike.id} ${strike.action.action} contact`;
    return {
      name,
      passed: false,
      detail:
        strike.other === undefined
          ? "Unsupported compiler observation: per-strike planned aim record and limb-surface extension gap are not exposed on IAutoMovieCompilerMotion."
          : "Unsupported compiler observation: body-to-body tapered-capsule strike contact and stop record are not exposed on IAutoMovieCompilerMotion.",
    };
  }

  export function penetration(strike: IStrike): IMotionCaptureCase.IVerdict {
    const audit = strike.motion.audit.humanVerdicts(
      strike.reader,
      { numerator: 24, denominator: 1 },
      strike.action.interval,
    );
    return {
      name: `${strike.id} ${strike.action.action} penetration`,
      passed: audit.success && audit.value.clean,
      detail: JSON.stringify(audit.success ? audit.value : audit.errors),
    };
  }

  export function slip(strike: IStrike): IMotionCaptureCase.IVerdict[] {
    return everydayVerdicts.standard({ motion: strike.motion, reader: strike.reader }, strike.id);
  }

  export function rangeOfMotion(strike: IStrike): IMotionCaptureCase.IVerdict {
    const peakRom = strike.motion.audit.rangePeak(strike.reader, strike.id, {
      interval: strike.action.interval,
      rate: { numerator: 48, denominator: 1 },
    });
    return {
      name: `${strike.id} ${strike.action.action} range of motion`,
      passed: peakRom.success && peakRom.value.value <= 1e-6,
      detail: peakRom.success
        ? `largest overshoot ${peakRom.value.value.toFixed(6)} deg; bound 0.000001 deg`
        : JSON.stringify(peakRom.errors),
    };
  }

  export function goal(strike: IStrike): IMotionCaptureCase.IVerdict {
    return {
      name: `${strike.id} ${strike.action.action} leg goal`,
      passed: false,
      detail: "Unsupported compiler observation: authored limb-point goal readback is not exposed on IAutoMovieCompilerMotion.",
    };
  }
}
