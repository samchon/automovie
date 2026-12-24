import type { AutoMovieHumanSide, IAutoMovieDirections, IAutoMovieFrameReference } from "@automovie/interface";

import { facing } from "../../../internal/statement/facing";
import { shifted } from "../../../internal/statement/shifted";
import { onPart } from "../../../internal/test/staging/onPart";
import { turnedBy } from "../../../internal/test/staging/turnedBy";
import type { IAutoMovieMotionJoin } from "../../../primitives/act/IAutoMovieMotionJoin";
import type { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";

type IContact = AutoMovieMotionPassage.ICourse.IContact;

/**
 * A hand that closes round a bar, a handle or a rail, whose length runs along the `+X` of its site.
 *
 * The middle line of the bar lies in the site, and stands off the palm by the radius of the bar.
 */
export namespace barGrip {
  /** Where along the bar the hand is, and how. */
  export interface IPlace {
    /** The site of the bar. */
    readonly on: IAutoMovieFrameReference;

    /** Metres from the middle line of the bar to its surface at that place, as the declaration of the thing states it. */
    readonly radius: number;

    /** Who grips. `a` when absent. */
    readonly person?: string;

    /** Metres along the bar from the site to the hand. 0 when absent. */
    readonly x?: number;

    /**
     * Degrees about the normal of the site by which the hand is turned. At 0 the thumb of a left hand
     * and the little finger of a right one lie toward `-X`, and at 180 toward `+X`. 0 when absent.
     */
    readonly turn?: number;

    /**
     * How the hand may turn. `free`, it lies anywhere round the bar and nearly square to it, as on a
     * round bar that it hangs from. `firm`, it leads the thing in all directions and gives a little.
     * `free` when absent.
     */
    readonly hold?: "free" | "firm";
  }

  /** The hand round the bar as a contact of a course, which lets both sites face each other itself. */
  export function touch(side: AutoMovieHumanSide, place: IPlace, span: Pick<IContact, "from" | "to" | "sets">): IContact {
    return { a: placeOf(place), b: closedOn(side, place), hold: HOLDS[place.hold ?? "free"], ...span };
  }

  /** The hand round the bar as two frames that agree. `a` belongs to the thing and `b` to the hand. */
  export function join(side: AutoMovieHumanSide, place: IPlace): IAutoMovieMotionJoin {
    return { a: placeOf(place), b: facing(closedOn(side, place)), hold: HOLDS[place.hold ?? "free"] };
  }

  function placeOf({ on, x = 0, turn = 0 }: IPlace): IAutoMovieFrameReference {
    return shifted(on, { x }, turnedBy("y", turn));
  }

  /** The middle line of what the hand closes on, as seen from the palm. */
  function closedOn(side: AutoMovieHumanSide, { person = "a", radius }: IPlace): IAutoMovieFrameReference {
    return shifted(onPart(person, `${side}Palm`), { y: radius });
  }
}

const ZERO = { type: "held", value: 0 } as const;
const bounded = (degrees: number) => ({ type: "bounded", least: -degrees, most: degrees }) as const;

const FREE: IAutoMovieDirections = { x: ZERO, y: ZERO, z: ZERO, turnX: { type: "open" }, turnY: bounded(20), turnZ: bounded(15) };
const HOLDS = { free: FREE, firm: { ...FREE, turnX: bounded(15), turnY: bounded(15) } } as const satisfies Record<string, IAutoMovieDirections>;
