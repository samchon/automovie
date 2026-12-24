import { EQUINE_HARNESS_ENDS } from "./EQUINE_HARNESS_ENDS";
import { EQUINE_HARNESS_SIDES } from "./EQUINE_HARNESS_SIDES";
import type { IEquineTackForm } from "./IEquineTackForm";
import type { IEquineTackProps } from "./IEquineTackProps";
import { declareHeldCord } from "./declareHeldCord";
import { placeEquineBack } from "./placeEquineBack";
import { placeEquineMouth } from "./placeEquineMouth";

/**
 * Two reins from the corners of the mouth back to where the hands hold them
 * above the withers.
 *
 * With its author's `reinCord` each rein is a limp cord, fast to the bit. Without
 * it, the held run stays where it is and the rein is drawn taut from it to the
 * mouth as the head moves.
 */
export function declareEquineReins(
  d: IEquineTackProps<"saddle" | "both" | "double" | "trick" | "sidesaddle" | "bareback">,
): IEquineTackForm {
  const { ring, apart, rise, short } = d.fit.reins;
  const { reinCord: cord, reinGrip: grip, reinWidth: diameter } = d;
  /** A driving bridle states its own bit, with its sites. */
  const harnessed: boolean = d.tack === "both";
  const sides = EQUINE_HARNESS_SIDES.map(([side, sign]) => {
    /** The bit's ring beside the mouth on this side. */
    const bit = harnessed
      ? { part: EQUINE_HARNESS_ENDS.bit[side] }
      : placeEquineMouth(d, sign * ring * d.withersHeight);
    const out = { x: 0, y: 1, z: 0 };
    return {
      side,
      bit,
      out,
      hand: {
        // Short of the plane of the shoulder joints.
        ...placeEquineBack(d.saddleBehind, {
          x: sign * apart,
          y: rise,
          z: d.saddleBehind - short,
        }),
        facing: { out, along: { to: bit } },
      },
    };
  });
  const forms: IEquineTackForm[] = sides.map(({ side, bit, out, hand }) =>
    cord === undefined
      ? {
          sites: [
            {
              id: `${side}Rein`,
              symmetry: "round",
              at: hand,
              grip: "power",
              aperture: diameter,
              length: grip,
            },
          ],
          lines: [
            {
              id: `rein-${side}`,
              from: { part: null, contact: `${side}Rein`, overhang: grip / 2 },
              to: bit,
              radius: diameter / 2,
              color: LEATHER,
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
          color: LEATHER,
        }),
  );
  return {
    parts: forms.flatMap(({ parts }) => parts ?? []),
    sites: [
      ...forms.flatMap(({ sites }) => sites ?? []),
      ...(harnessed
        ? []
        : sides.map(({ side, bit }) => ({ id: `${side}Bit`, at: bit }) as const)),
    ],
    lines: forms.flatMap(({ lines }) => lines ?? []),
    carried: { head: forms.flatMap(({ carried }) => carried?.head ?? []) },
  };
}

/** The reins' leather. */
const LEATHER: string = "#4a3324";
