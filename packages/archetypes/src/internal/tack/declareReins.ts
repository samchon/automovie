import type { AutoMovieArchetypeEquid } from "../../models/animals/equid/AutoMovieArchetypeEquid";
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
      : placeTackMouth(d, sign * ring * d.withersHeight);
    const out = { x: 0, y: 1, z: 0 };
    return {
      side,
      bit,
      out,
      hand: {
        // Short of the plane of the shoulder joints.
        ...placeTackBack(d.saddleBehind, {
          x: sign * apart,
          y: rise,
          z: d.saddleBehind - short,
        }),
        facing: { out, along: { to: bit } },
      },
    };
  });
  const hanging: Readonly<Record<string, number>> = length === undefined ? {} : { length };
  const forms: ITackForm[] = sides.map(({ side, bit, out, hand }) =>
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
              from: { part: null, contact: `${side}Rein`, overhang: grip / 2 },
              to: bit,
              ...(length === undefined ? {} : { length }),
              radius: diameter / 2,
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
