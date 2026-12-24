import type { AutoMovieHumanSide, IAutoMovieDirections, IAutoMovieStagingGroup, IAutoMovieVector3 } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/test/staging/onPart";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { barGrip } from "./barGrip";
import { propAct } from "./propAct";
import { walkWay } from "./walkWay";

/** Things that bear a walker on the way: taken in the hands of the person `a`, and set down ahead between the steps. */
export namespace aidWay {
  /** A handle of a thing whose length runs ahead, which the hand closes on from above. */
  export interface IHandle {
    readonly side: AutoMovieHumanSide;
    readonly thing: string;
    readonly site: string;

    /** Metres from its middle line to its surface. */
    readonly radius: number;
  }

  /** The hand round it with the thumb ahead. */
  export function grip({ side, thing, site, radius }: IHandle) {
    return barGrip.join(side, { on: onPart(thing, site), radius, turn: side === "left" ? 180 : 0 });
  }

  /** The hand comes to the handle of a thing that stands on its `tip`, and leads it from then on: the act `<side> takes`. */
  export function takes(handle: IHandle, stands: IAutoMovieVector3): IAutoMovieStagingGroup {
    const { side, thing } = handle;
    return propAct.takes({ id: `${side} takes`, from: at(STAGE_START.id, 0.2), thing, grip: grip(handle), lies: worldAt(stands), base: "tip", arrives: ARRIVES, closes: { side, digits: ALL, open: "cupped" }, clear: 0.02 });
  }

  /** The hand comes to a handle of a thing that something else leads, until a moment or to the end: the act `<side> holds`. */
  export function follows(handle: IHandle, until: string | null): readonly IAutoMovieStagingGroup[] {
    return propAct.steadies(`${handle.side} holds`, handle.side, at(STAGE_START.id, 0.2), grip(handle), ARRIVES, until);
  }

  /** The tip of a thing goes from place to place, each time while both feet wait for a step. */
  export interface ISets {
    readonly id: string;
    readonly thing: string;
    readonly walk: Pick<walkWay.IWalk, "steps" | "seconds" | "still">;

    /** Before which steps it goes, counted from 0, and where it then stands. */
    readonly stops: readonly (readonly [before: number, place: IAutoMovieVector3])[];

    /** Seconds on the way, and seconds for which the last place outlasts the walk. */
    readonly moves: number;
    readonly rest: number;

    /** Metres over the ground on the way. */
    readonly clear?: number;
    readonly hold?: IAutoMovieDirections;
  }

  /** Set the tip down on its places: `contact0`, `leave0` and so on. */
  export function sets({ id, thing, walk, stops, moves, rest, clear = 0.04, hold = propAct.nearly(35) }: ISets): IAutoMovieStagingGroup {
    const leaves: readonly number[] = [...stops.map(([before]) => stoodAt(walk, before)), walkWay.lasts(walk) + rest];
    const [first, ...others] = stops.map(([, place], index): propAct.IPressed => [worldAt(place), moves, leaves[index + 1]! - leaves[index]! - moves]);
    return propAct.presses(id, at(STAGE_START.id, leaves[0]!), onPart(thing, "tip"), [first!, ...others], { clear, hold });
  }

  /** Seconds from the begin at which both feet stand before a step, counted from 0. */
  export function stoodAt({ steps, seconds, still = 0.3 }: ISets["walk"], before: number): number {
    return before === 0 ? still : walkWay.lasts({ steps: steps.slice(0, before), seconds, still });
  }

  /** Seconds from the begin at which the hands hold what they came to. */
  export const HELD: number = 1.1;
}

const ARRIVES: number = 0.6;
const ALL = ["Thumb", "Index", "Middle", "Ring", "Little"] as const;
