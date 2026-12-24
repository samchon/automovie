import type { AutoMovieHumanSide, IAutoMovieStagingGroup } from "@automovie/interface";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/test/staging/onPart";
import type { AutoMovieMotionWhen } from "../../../primitives/act/AutoMovieMotionWhen";
import type { IAutoMovieMotionJoin } from "../../../primitives/act/IAutoMovieMotionJoin";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { barGrip } from "./barGrip";
import { gripOf } from "./gripOf";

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

  /** The hand is round a bar or a handle of the thing, whose radius is stated. */
  export function round(side: AutoMovieHumanSide, thing: string, site: string, radius: number, more: Pick<barGrip.IPlace, "person" | "x" | "turn"> = {}, lasts?: AutoMovieMotionWhen | null): IAutoMovieStagingGroup {
    return holds(thing, barGrip.join(side, { ...more, on: onPart(thing, site), radius }), lasts);
  }

  /** The pads of the fingers hold something thin of the thing, or the palm lies on a face of it. */
  export function pinched(thing: string, hand: Omit<gripOf.IHand, "on" | "hold"> & { readonly site?: string }, lasts?: AutoMovieMotionWhen | null): IAutoMovieStagingGroup {
    const { site, ...place } = hand;
    const { a, b } = gripOf({ ...place, on: onPart(thing, site) });
    return holds(thing, { a: b, b: a }, lasts);
  }
}
