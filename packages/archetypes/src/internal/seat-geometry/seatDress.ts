import type { AutoMovieArchetypeSeat } from "../../models/furniture/AutoMovieArchetypeSeat";
import { scaled } from "../authored-measures/scaled";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { JOINERY_DRESSES } from "../detail-forms/JOINERY_DRESSES";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { barred } from "../detail-forms/barred";
import { roundedBox } from "../detail-forms/roundedBox";
import { turnedForm } from "../detail-forms/turnedForm";
import { seatCushions } from "./seatCushions";

/** A turned pan with a flat top, whose rim is rounded and whose underside lies a little in. */
const ROUND_PAN: IDetailForm.Dress = turnedForm([
  [0.985, 0],
  [0.995, 0.2],
  [1, 0.4],
  [1, 0.7],
  [0.99, 0.88],
  [0.96, 1],
]);

/** A turned leg from a slim foot over a swell to the tenon in the pan. */
const TENONED_LEG: IDetailForm.Dress = turnedForm([
  [0.6, 0],
  [0.7, 0, 0.1],
  [0.86, 0.3],
  [1, 0.6],
  [0.8, 0.9],
  [0.5, 1],
]);

/**
 * What each part of a seat shows in high detail: stuffed cushions or a wooden pan with a back
 * of upright slats, turned legs, and on a column a gas lift over tapering spokes and wheels.
 */
export function seatDress(
  { base, pan, upholstered }: Readonly<AutoMovieArchetypeSeat.IForm>,
  places: number,
): readonly IDetailForm.Row[] {
  // Under a column stands an office chair, whose pan and back are stuffed as well.
  const soft: boolean = upholstered || base === "column";
  return [
    [/^seat$/, soft ? seatCushions("y", places) : pan === "round" ? ROUND_PAN : JOINERY_DRESSES.top],
    [/^back$/, soft ? seatCushions("z", places) : barred("z", scaled<never>(5, places), 0.75, [-0.2, 0.36])],
    [/^leg-/, pan === "round" ? TENONED_LEG : upholstered ? JOINERY_DRESSES.spindle : JOINERY_DRESSES.turnedLeg],
    [/^foot-/, TENONED_LEG],
    [/^plinth$/, roundedBox(0.08)],
    [/^board-/, JOINERY_DRESSES.board],
    [/^(footrest|back-pin)$/, ROUND_DRESSES.bar],
    // An office chair's pad on its post, or a stuffed side.
    [/^arm-(left|right)$/, roundedBox(base === "column" ? 0.45 : 0.3, { along: "z" })],
    [/^arm-post-/, JOINERY_DRESSES.rose],
    [/^column$/, ROUND_DRESSES.telescope],
    [/^spoke$/, turnedForm([[1, 0], [1, 0.12], [0.7, 0.96], [0.7, 1, -0.1], [0.6, 1]])],
    [/^caster$/, JOINERY_DRESSES.caster],
  ];
}
