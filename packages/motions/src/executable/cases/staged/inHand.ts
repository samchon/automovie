import type { AutoMovieBodySide, IAutoMovieModelDeclaration, IAutoMoviePartModel, IAutoMovieStagingGroup, IAutoMovieStagingValue } from "@automovie/interface";

import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { placeModel } from "../../../internal/test/staging/placeModel";
import type { AutoMovieMotionWhen } from "../../../primitives/act/AutoMovieMotionWhen";
import type { IAutoMovieMotionJoin } from "../../../primitives/act/IAutoMovieMotionJoin";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { barGrip } from "./barGrip";
import { gripOf } from "./gripOf";
import { propAct } from "./propAct";

/** A thing that a hand holds from the first second on. */
export namespace inHand {
  /** The thing without a place of its own. What holds it places it. */
  export function placed({ body: { start: _, ...body }, ...thing }: IPlacedModel): IPlacedModel {
    return { ...thing, body };
  }

  /** The declared thing without a place of its own, with its joints at some values. */
  export function loose(declaration: IAutoMovieModelDeclaration | IAutoMoviePartModel, values?: readonly IAutoMovieStagingValue[]): IPlacedModel {
    // A state of joints belongs to a start, so the thing gets one that nothing keeps.
    const thing: IPlacedModel = lying(declaration, { at: ORIGIN, ...(values === undefined ? {} : { values }) });
    return values === undefined ? placed(thing) : thing;
  }

  /** The declared thing at a place, with its joints at some values. */
  export function lying(declaration: IAutoMovieModelDeclaration | IAutoMoviePartModel, { values, ...place }: ILies): IPlacedModel {
    const { body, ...model }: IPlacedModel = placeModel({ declaration, ...place });
    return { ...model, body: { ...body, ...(body.start === undefined || values === undefined ? {} : { start: { ...body.start, values } }) } };
  }
  export interface ILies extends Omit<Parameters<typeof placeModel>[0], "declaration"> {
    /** Degrees and metres of its joints at the begin. */
    readonly values?: readonly IAutoMovieStagingValue[];
  }

  /** What `b` of the join belongs to leads the thing, whose site is `a`: the act `<thing> held`. */
  export function holds(thing: string, { a, b }: Pick<IAutoMovieMotionJoin, "a" | "b">, lasts: AutoMovieMotionWhen | null = null): IAutoMovieStagingGroup {
    return AutoMovieMotionContact.hold({ a, b, id: `${thing} held`, location: here(), from: STAGE_START, lead: 0, lasts, stance: UNSTATED });
  }

  /** The hand is round a bar or a handle of the thing, whose radius is stated. */
  export function round(side: AutoMovieBodySide, thing: string, site: string, radius: number, more: Pick<barGrip.IPlace, "person" | "x" | "turn"> = {}, lasts?: AutoMovieMotionWhen | null): IAutoMovieStagingGroup {
    return holds(thing, barGrip.join(side, { ...more, on: onPart(thing, site), radius }), lasts);
  }

  /** The same with the fingers closed on it: the acts `<thing> held` and `<side> hand closed`. */
  export function grips(side: AutoMovieBodySide, thing: string, site: string, radius: number, more: Pick<barGrip.IPlace, "x" | "turn"> = {}, lasts: AutoMovieMotionWhen | null = null): readonly IAutoMovieStagingGroup[] {
    return [round(side, thing, site, radius, more, lasts), propAct.shapes(`${side} hand closed`, STAGE_START, side, barGrip.closed(radius), 0.2, lasts)];
  }

  /** The pads of the fingers hold something thin of the thing, or the palm lies on a face of it. */
  export function pinched(thing: string, hand: Omit<gripOf.IHand, "on" | "hold"> & { readonly site?: string }, lasts?: AutoMovieMotionWhen | null): IAutoMovieStagingGroup {
    const { site, ...place } = hand;
    const { a, b } = gripOf({ ...place, on: onPart(thing, site) });
    return holds(thing, { a: b, b: a }, lasts);
  }
}
