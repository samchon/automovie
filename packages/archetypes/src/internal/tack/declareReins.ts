import type { AutoMovieArchetypeEquid } from "../../models/animals/equid/AutoMovieArchetypeEquid";
import { MEASURE } from "../authored-measures/MEASURE";
import { sum } from "../authored-measures/sum";
import { measureQuadruped } from "../quadruped-anatomy/measureQuadruped";
import { HARNESS_ENDS } from "./HARNESS_ENDS";
import { HARNESS_SIDES } from "./HARNESS_SIDES";
import type { ITackForm } from "./ITackForm";
import type { ITackWearer } from "./ITackWearer";
import { declareHeldCord } from "./declareHeldCord";
import { measureTack } from "./measureTack";
import { placeTackBack } from "./placeTackBack";
import { placeTackMouth } from "./placeTackMouth";

/**
 * Two reins from the corners of the mouth back to where the hands hold them
 * above the withers.
 *
 * The held run stays where it is, and the rein is drawn from it to the mouth as the
 * head moves, taut or in the curve of its `length`. With its author's `cord` each rein
 * is a limp cord, fast to the bit.
 *
 * @param bitted True where a driving bridle lays its own bit, with its sites.
 */
export function declareReins(
  d: ITackWearer,
  { cord, grip, length, width: diameter }: AutoMovieArchetypeEquid.IReins,
  bitted: boolean,
): ITackForm {
  const { ring, apart, rise, short } = d.fit.reins;
  const color: string = d.colors.reins;
  const sides = HARNESS_SIDES.map(([side, sign]) => {
    /** The bit's ring beside the mouth on this side. */
    const bit = bitted
      ? { part: HARNESS_ENDS.bit[side] }
      : placeTackMouth(d, MEASURE.times(sign, MEASURE.times(ring, d.withersHeight)));
    const out = { x: 0, y: 1, z: 0 };
    return {
      side,
      sign,
      bit,
      out,
      hand: {
        // Short of the plane of the shoulder joints.
        ...placeTackBack({
          x: MEASURE.times(sign, apart),
          y: rise,
          z: MEASURE.less(d.saddleBehind, short),
        }),
        facing: { out, along: { to: bit } },
      },
    };
  });
  const hanging: Readonly<Record<string, number>> = length === undefined
    ? {}
    : { length };
  const forms: ITackForm[] = sides.map(({ side, sign, bit, out, hand }) =>
    cord === undefined
      ? {
          sites: [
            {
              id: `${side}Rein`,
              symmetry: "round",
              at: hand,
              aperture: diameter,
              length: grip,
            },
          ],
          lines: [
            {
              id: `rein-${side}`,
              from: { part: null, contact: `${side}Rein`, overhang: MEASURE.times(0.5, grip) },
              to: bit,
              // The neck strut's own Y runs from the shoulder to the poll.
              // Wrap the line's centre, keeping its inside edge on the coat.
              through: [{
                at: { part: "neck" },
                round: {
                  axis: { x: 0, y: 1, z: 0 },
                  side: { x: sign, y: 0, z: 0 },
                  radius: sum(measureQuadruped(d.body.neck.radius, d.withersHeight), MEASURE.times(0.5, diameter)),
                  clearance: 0,
                },
              }],
              // The held run stays taut. The run down to the bit can sag.
              ...(length === undefined ? {} : { length, hangs: [1] }),
              radius: MEASURE.times(0.5, diameter),
              color,
              share: 0,
            },
          ],
        }
      : declareHeldCord({
          id: `rein-${side}`,
          site: `${side}Rein`,
          held: `${side}Bit`,
          cord,
          hand,
          ring: bit,
          out,
          diameter,
          grip,
          color,
        }),
  );
  return {
    ...measureTack("reins", { width: diameter, grip, ...hanging }),
    parts: forms.flatMap(({ parts }) => parts ?? []),
    sites: [
      ...forms.flatMap(({ sites }) => sites ?? []),
      ...(bitted
        ? []
        : sides.map(({ side, bit }) => ({ id: `${side}Bit`, at: bit }) as const)),
    ],
    lines: forms.flatMap(({ lines }) => lines ?? []),
    carried: { head: forms.flatMap(({ carried }) => carried?.head ?? []) },
  };
}
