import type {
  AutoMovieHumanLimb,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import type { IHumanLimbKey } from "../../prepared-tracks/IHumanLimbKey";
import type { IHumanLimbTrackKeys } from "../../prepared-tracks/IHumanLimbTrackKeys";
import type { prepareFitHumanLimbKey } from "../../prepared-tracks/prepareFitHumanLimbKey";
import type { prepareHumanLimbTrackResult } from "../../prepared-tracks/prepareHumanLimbTrackResult";
import { guardLimbOpening } from "./guardLimbOpening";

/**
 * Keep one guarded seed per limb. A fit retaining a continuation, a warning
 * or a refusal always needs its original key and neighbours.
 */
export function bindLimbOpening(
  body: IAutoMovieMotionHumanBody,
): NonNullable<Parameters<typeof prepareHumanLimbTrackResult>[1]> {
  type Fit = ReturnType<typeof prepareFitHumanLimbKey>;
  interface IEntry {
    readonly key: IHumanLimbKey;
    readonly input: string;
    readonly unchanged: () => boolean;
    readonly result: ReturnType<Fit>;
  }
  const entries: Partial<Record<AutoMovieHumanLimb, IEntry>> = {};
  return (track: IHumanLimbTrackKeys, fit: Fit): ReturnType<Fit> => {
    const { limb, input }: IHumanLimbTrackKeys = track;
    const key: IHumanLimbKey = track.keys[0]!;
    if (track.body !== body ||
        input === undefined || track.keys.length < 2 || track.wristAngles === true)
      return fit(key, 0);
    const prior: IEntry | undefined = entries[limb];
    if (prior !== undefined)
      return key === prior.key && input === prior.input && prior.unchanged()
        ? prior.result
        : fit(key, 0);
    const unchanged: (() => boolean) | undefined = guardLimbOpening(key);
    const result: ReturnType<Fit> = fit(key, 0);
    if (unchanged !== undefined && result.success &&
        result.value.continueSwivel === undefined && result.value.continueShin === undefined &&
        !result.warnings?.length && unchanged())
      entries[limb] = { key, input, unchanged, result };
    return result;
  };
}
