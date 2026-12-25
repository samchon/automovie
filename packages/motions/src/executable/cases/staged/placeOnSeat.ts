import type { AutoMovieBodySide, IAutoMovieDirections, IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieStagingGroup } from "@automovie/interface";

import { OPEN } from "../../../internal/statement/OPEN";
import { keptFrom } from "../../../internal/statement/keptFrom";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import type { IAutoMovieMotionJoin } from "../../../primitives/act/IAutoMovieMotionJoin";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { FOOT_PARTS } from "../../../internal/whole-body/FOOT_PARTS";
import { placeSitter } from "./placeSitter";

/**
 * The person `a` who begins on a seat of a thing and faces the way the seat faces. A thing that
 * moves takes them along from the first second.
 *
 * @param props.seat Site of the seat, with its `+Y` up and its `+Z` ahead.
 * @param props.back Metres from the site back to where the person sits.
 * @param props.sole Metres from the seat down to what bears the soles.
 * @param props.ahead Degrees by which the shanks lean, as `placeSitter` counts them.
 */
export function placeOnSeat({ seat, back, sole, ...pose }: Pick<Parameters<typeof placeSitter>[0], "person" | "ahead" | "values"> & { readonly seat: IAutoMovieFrameReference; readonly back: number; readonly sole: number }): IPlacedModel {
  const { body: { start, ...body }, ...sitter } = placeSitter({ ...pose, id: "a", on: { x: 0, y: 0, z: -back }, sole: -sole });
  return { ...sitter, body: { ...body, start: { ...start!, in: seat } } };
}
export namespace placeOnSeat {
  /**
   * The person sits where they began, in balance and with the soles where they are: the act
   * `a sits`.
   *
   * @param seat What bears the seat.
   * @param floors What bears each sole. A side that is not named is free.
   */
  export function stays(seat: IAutoMovieFrameReference, floors: Readonly<Partial<Record<AutoMovieBodySide, IAutoMovieFrameReference>>>, lasts: IAutoMovieInstantReference | null = null): IAutoMovieStagingGroup {
    return AutoMovieMotionContact.bear({
      id: "a sits", location: here(), from: STAGE_START, lasts, balanced: ["a"], pose: UNSTATED,
      ends: [{ a: seat, b: onPart("a", "seat"), hold: LEANS }, ...soles(floors)],
    });
  }

  /** Both parts of each sole where they are at the begin. */
  export function soles(floors: Readonly<Partial<Record<AutoMovieBodySide, IAutoMovieFrameReference>>>): readonly IAutoMovieMotionJoin[] {
    return SIDES.flatMap((side) => {
      const floor: IAutoMovieFrameReference | undefined = floors[side];
      return floor === undefined ? [] : FOOT_PARTS.map((part) => ({ a: floor, b: onPart("a", `${side}${part}`), hold: keptFrom(STAGE_START) }));
    });
  }

  /** The pelvis tips over the seat bones as the trunk leans. */
  export const LEANS: IAutoMovieDirections = { ...keptFrom(STAGE_START), turnX: OPEN };
}
