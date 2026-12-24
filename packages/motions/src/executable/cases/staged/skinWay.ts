import type { AutoMovieHumanSide, IAutoMovieFrameOffset } from "@automovie/interface";

import { facing } from "../../../internal/statement/facing";
import { shifted } from "../../../internal/statement/shifted";
import { onPart } from "../../../internal/statement/onPart";
import type { fingerBends } from "./fingerBends";
import type { handCase } from "./handCase";
import { tilted } from "../../../internal/whole-body/tilted";

/** Hands that go along the own body, for the strokes of `handCase`. */
export namespace skinWay {
  /** Which hands go, and with what. */
  export interface IHands {
    readonly sides: readonly AutoMovieHumanSide[];

    /** Site of a hand without its side, such as `MiddlePad`. */
    readonly end: string;
    readonly fingers: fingerBends.IFingers;

    /** Degrees by which the end may tilt on the skin. 45 when absent. */
    readonly tilt?: number;
  }

  /** A site, seconds since the one before was left, and seconds there. */
  export interface IStop {
    /** The site. One that begins with a capital letter is that of the own side of each hand, such as `Temple`. */
    readonly on: string;
    readonly arrives: number;
    readonly lasts?: number;

    /** Metres beside it in its axes, whose `+Y` looks out of the skin and whose `+Z` looks up, or ahead on a level one. */
    readonly shift?: IAutoMovieFrameOffset.IShift;
  }

  /** One stroke for each stop, with every hand at the same moment. */
  export function through({ sides, end, fingers, tilt = 45 }: IHands, stops: readonly [IStop, ...IStop[]]): readonly [handCase.IStroke, ...handCase.IStroke[]] {
    const [first, ...others] = stops.map(({ on, arrives, lasts, shift }): handCase.IStroke => ({
      arrives, ...(lasts === undefined ? {} : { lasts }), hands: Object.fromEntries(sides.map((side) => [side, { fingers }])),
      meets: sides.map((side) => [`${side}${end}`, facing(shifted(onPart("a", siteOf(side, on)), shift)), tilted(tilt)] as const),
    }));
    return [first!, ...others];
  }

  /** The stops between two places, there and back as often as stated, from the first one again. */
  export function rubs(from: Omit<IStop, "arrives">, to: Omit<IStop, "arrives">, count: number, cycle: number): readonly IStop[] {
    return Array.from({ length: count }).flatMap(() => [{ ...to, arrives: cycle / 2 }, { ...from, arrives: cycle / 2 }]);
  }

  function siteOf(side: AutoMovieHumanSide, on: string): string {
    return /^[A-Z]/.test(on) ? `${side}${on}` : on;
  }
}
