import type { IAutoMovieInstantReference, IAutoMovieStagingGroup, IAutoMovieStagingValue } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import type { playRows } from "./playRows";

/** Rhythms of joints of a person below everything else that the body does. */
export namespace grooves {
  /** Share of a pass, and the degrees of joints by `joint.axis` then. */
  export type IKey = readonly [share: number, shown: playRows.IShown];

  /** Joints that go through the same values in every pass. */
  export type IVoice = readonly [IKey, IKey, ...IKey[]];

  /** When it runs. */
  export interface ITime {
    readonly id: string;
    readonly from: IAutoMovieInstantReference;

    /** The person `a` when absent. */
    readonly person?: string;

    /** Seconds of one pass, and how many there are. */
    readonly seconds: number;
    readonly count: number;
  }

  /** The joints go round their values as often as stated. */
  export function run({ id, from, person = "a", seconds, count }: ITime, voices: readonly [IVoice, ...IVoice[]]): IAutoMovieStagingGroup {
    const [first, ...others] = voices.map((keys): AutoMovieMotionPosture.IGroove.IVoice => {
      const [begin, next, ...later] = keys.map(([share, shown]) => ({ share, values: valuesOf(shown) }));
      return { phase: 0, body: person, keys: [begin!, next!, ...later], pace: { type: "keyed" }, ramp: 0.2 };
    });
    return AutoMovieMotionPosture.groove({ id, location: here(), from, voices: [first!, ...others], period: { least: seconds, most: seconds }, count });
  }

  /** There on the first half of a pass and elsewhere on the second one, without a rest at either. */
  export function sways(one: playRows.IShown, other: playRows.IShown): IVoice {
    return [[0, one], [0.5, other], [1, one]];
  }

  /** The same with a stop at both: it is there within a share of a pass after its beat, and stays. */
  export function stops(one: playRows.IShown, other: playRows.IShown, within: number): IVoice {
    return [[0, other], [within, one], [0.5, one], [0.5 + within, other], [1, other]];
  }
}

function valuesOf(shown: playRows.IShown): readonly [IAutoMovieStagingValue, ...IAutoMovieStagingValue[]] {
  const [first, ...others] = Object.entries(shown).map(([key, value]): IAutoMovieStagingValue => {
    const [of, axis] = key.split(".") as [string, string];
    return { of, axis, value };
  });
  return [first!, ...others];
}
