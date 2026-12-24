import { AutoMovieArchetypeStairs } from "@automovie/archetypes";
import type { AutoMovieHumanSide, IAutoMovieInstantReference, IAutoMovieStagingGroup, IAutoMovieVector3 } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { onPart } from "../../../internal/test/staging/onPart";
import { barGrip } from "./barGrip";
import { inHand } from "./inHand";
import { propAct } from "./propAct";
import type { walkWay } from "./walkWay";

/** A flight of four treads before the person `a`, who goes up from the floor or down from its landing. */
export namespace stairWay {
  export const COUNT: number = 4;
  export const RISER: number = 0.17;
  export const TREAD: number = 0.28;

  /** Metres ahead of the person to the first nosing. */
  const FRONT: number = 0.2;

  /** The flight `stairs`, with a rail on both sides. */
  export function flight(down: boolean = false): IPlacedModel {
    return inHand.lying(AutoMovieArchetypeStairs.create({
      location: here(), id: "stairs", steps: COUNT, tread: TREAD, riser: RISER, mass: 40, rail: "both", railHeight: 0.9, railDiameter: 2 * RAIL, occupancy: "under50",
    }, 1), { at: { x: 0, y: 0, z: down ? FRONT + (COUNT - 1) * TREAD : FRONT }, facing: down ? 180 : 0, fixed: true });
  }

  /** The ground below somebody on its landing. */
  export const LANDING: IAutoMovieVector3 = { x: 0, y: COUNT * RISER, z: 0 };

  /** How somebody goes. */
  export interface IClimb {
    readonly down?: boolean;

    /** Whether both feet come to each tread. One foot does when absent, and the other one closes up on the last. */
    readonly each?: boolean;

    /** The right foot when absent. */
    readonly first?: AutoMovieHumanSide;
  }

  /** The steps over the flight, with the middle of a sole over the middle of each tread. */
  export function climb({ down = false, each = false, first = "right" }: IClimb = {}): Pick<walkWay.IWalk, "steps" | "by" | "seconds" | "lowers" | "lifts" | "leans"> {
    const treads = Array.from({ length: COUNT }, (_, index) => ({ y: (down ? -1 : 1) * (index + 1) * RISER, z: FRONT + (index + 0.5) * TREAD - SOLE }));
    const places = each ? treads.flatMap((place) => [place, place]) : [...treads, treads.at(-1)!];
    return {
      steps: places.map((place, index) => ({ ...place, side: (index % 2 === 0) === (first === "left") ? "left" as const : "right" as const })),
      // A leg that stands one or two risers lower does not reach the hips of a person who stands upright.
      by: "scene", seconds: 0.85, lowers: each ? -0.1 : -0.13, lifts: 0.055, leans: down ? 0 : 0.055,
    };
  }

  /** A hand closes round a rail and glides along it until a moment: the act `rail`. */
  export function rails(hand: AutoMovieHumanSide, from: IAutoMovieInstantReference, until: string | null): readonly IAutoMovieStagingGroup[] {
    // The rail of the left side of the flight is on the right of somebody who comes down.
    const { a, b, hold } = barGrip.join(hand, { on: onPart("stairs", "leftRail"), radius: RAIL, turn: 180 });
    return propAct.steadies("rail", hand, from, { a, b, hold: { ...hold, x: { type: "open" } } }, 0.5, until);
  }

  const RAIL: number = 0.019;

  /** Metres from below the hips ahead to the middle of a sole. */
  const SOLE: number = 0.04;
}
