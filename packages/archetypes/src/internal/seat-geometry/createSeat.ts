import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeSeat } from "../../models/furniture/AutoMovieArchetypeSeat";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { dressModel } from "../detail-forms/dressModel";
import { SEAT_FORMS } from "./SEAT_FORMS";
import { addSeatArticulations } from "./addSeatArticulations";
import { addSeatLifts } from "./addSeatLifts";
import { declareSeat } from "./declareSeat";
import { drawSeat } from "./drawSeat";
import { seatDress } from "./seatDress";

/** The sites that a seat may have on both of its sides. */
const PAIRS = [
  ["leftArm", "rightArm"],
  ["leftFootrest", "rightFootrest"],
  ["leftCornerSeat", "rightCornerSeat"],
  ["frontLeftGrip", "frontRightGrip"],
  ["rearLeftGrip", "rearRightGrip"],
] as const;

/** A chair, stool, bench or sofa with its measured contacts. */
export function createSeat(
  { detail, ...params }: AutoMovieArchetypeSeat.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSeat.Affordance,
  AutoMovieArchetypeSeat.Dimension
> {
  const form = params.form ?? SEAT_FORMS[params.kind];
  const places: number = form.shared ? (params.places ?? 1) : 1;
  const seat = dressModel(
    addSeatLifts(
      addSeatArticulations(
        declareSeat(drawSeat(params, form, places, seed), params, form, places),
        form,
      ),
      form,
      params.footHeight !== undefined,
    ),
    detail,
    detail === "high" ? seatDress(form, places) : [],
  );
  const pairs = PAIRS.filter(([left]) =>
    seat.sites?.some(({ id }) => id === left),
  );
  return pairs.length === 0
    ? seat
    : { ...seat, rig: { symmetries: sidesAlike(pairs) } };
}
