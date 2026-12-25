import type { AutoMovieBodySide, IAutoMovieDirections, IAutoMovieFrameReference } from "@automovie/interface";

import { OPEN } from "../../../internal/statement/OPEN";
import { ZERO } from "../../../internal/statement/ZERO";
import { bounded } from "../../../internal/statement/bounded";
import { facing } from "../../../internal/statement/facing";
import { shifted } from "../../../internal/statement/shifted";
import { onPart } from "../../../internal/statement/onPart";
import { turnedBy } from "../../../internal/statement/turnedBy";
import type { IAutoMovieMotionJoin } from "../../../primitives/act/IAutoMovieMotionJoin";
import type { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { outOf } from "../../../internal/whole-body/outOf";

type IContact = AutoMovieMotionPassage.ICourse.IContact;

/** A palm on a ball, whose site lies in its middle. */
export namespace ballGrip {
  /** Which ball, and from where the palm lies on it. */
  export interface IPlace {
    /** The middle of the ball. */
    readonly on: IAutoMovieFrameReference;

    /** Metres from there to its surface, as the declaration of the ball states it. */
    readonly radius: number;

    /** Who holds it. `a` when absent. */
    readonly person?: string;

    /**
     * Degrees about the `+Z` of the ball from its `+X` side up to the palm of a left hand, and from
     * its `-X` side up to that of a right one. 0, both hands lie at its sides. 0 when absent.
     */
    readonly up?: number;
  }

  /** The palm on the ball as a contact of a course. The fingers may point anywhere along the ball. */
  export function touch(side: AutoMovieBodySide, place: IPlace, span: Pick<IContact, "from" | "to" | "sets">): IContact {
    return { a: placeOf(side, place), b: middleOf(side, place), hold: LIES, ...span };
  }

  /** The palm on the ball as two frames that agree. `a` belongs to the ball and `b` to the hand. */
  export function join(side: AutoMovieBodySide, place: IPlace): IAutoMovieMotionJoin {
    return { a: placeOf(side, place), b: facing(middleOf(side, place)), hold: LIES };
  }

  /** The middle of the ball with its `+Y` toward the palm. */
  function placeOf(side: AutoMovieBodySide, { on, up = 0 }: IPlace): IAutoMovieFrameReference {
    return shifted(on, undefined, turnedBy("z", (-outOf(side)) * (90 - up)));
  }

  function middleOf(side: AutoMovieBodySide, { person = "a", radius }: IPlace): IAutoMovieFrameReference {
    return shifted(onPart(person, `${side}Palm`), { y: radius });
  }
}

const SOME = bounded(25);
const LIES: IAutoMovieDirections = { x: ZERO, y: ZERO, z: ZERO, turnX: SOME, turnY: OPEN, turnZ: SOME };
