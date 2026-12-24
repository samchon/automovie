import type { AutoMovieHumanSide, IAutoMovieStagingGroup } from "@automovie/interface";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/test/staging/onPart";
import type { AutoMovieMotionWhen } from "../../../primitives/act/AutoMovieMotionWhen";
import type { IAutoMovieMotionJoin } from "../../../primitives/act/IAutoMovieMotionJoin";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { gripOn } from "./gripOn";

/** A thing that a hand holds from the first second on. */
export namespace inHand {
  /** The thing without a place of its own. What holds it places it. */
  export function placed({ body: { start: _, ...body }, ...thing }: IPlacedModel): IPlacedModel {
    return { ...thing, body };
  }

  /** What `b` of the join belongs to leads the thing, whose site is `a`: the act `<thing> held`. */
  export function holds(thing: string, { a, b }: Pick<IAutoMovieMotionJoin, "a" | "b">, lasts: AutoMovieMotionWhen | null = null): IAutoMovieStagingGroup {
    return AutoMovieMotionContact.hold({ a, b, id: `${thing} held`, location: here(), from: STAGE_START, lead: 0, lasts, stance: UNSTATED });
  }

  /** The palm is round a site of the thing. */
  export function round(side: AutoMovieHumanSide, thing: string, site: string, grip?: gripOn.IGrip): IAutoMovieStagingGroup {
    return holds(thing, gripOn(side, onPart(thing, site), grip));
  }
}
