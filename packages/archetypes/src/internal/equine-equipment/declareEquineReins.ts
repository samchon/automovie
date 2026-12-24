import { EQUINE_HARNESS_SIDES } from "./EQUINE_HARNESS_SIDES";
import type { IEquineTackForm } from "./IEquineTackForm";
import type { IEquineTackProps } from "./IEquineTackProps";
import { placeEquineBack } from "./placeEquineBack";
import { placeEquineMouth } from "./placeEquineMouth";

/**
 * Two reins from the corners of the mouth back to where the hands hold them
 * above the withers. The held run stays on the line as the head moves.
 */
export function declareEquineReins(
  d: IEquineTackProps<"saddle" | "both" | "double" | "trick" | "sidesaddle" | "bareback">,
): IEquineTackForm {
  const { ring, apart, rise, short } = d.fit.reins;
  /** The bit's ring beside the mouth on one side. */
  const bit = (sign: number): number =>
    sign * ring * d.withersHeight;
  const grasp: number = d.saddleBehind - short;
  return {
    sites: EQUINE_HARNESS_SIDES.map(([side, sign]) => ({
      id: `${side}Rein`,
      kind: "rein",
      symmetry: "round",
      at: {
        // Short of the plane of the shoulder joints.
        ...placeEquineBack(d.saddleBehind, {
          x: sign * apart,
          y: rise,
          z: grasp,
        }),
        facing: {
          out: { x: 0, y: 1, z: 0 },
          along: {
            to: placeEquineMouth(d, bit(sign)),
          },
        },
      },
      grip: "power",
      aperture: d.reinWidth,
      length: d.reinGrip,
    })),
    lines: EQUINE_HARNESS_SIDES.map(([side, sign]) => ({
      id: `rein-${side}`,
      from: {
        part: null,
        contact: `${side}Rein`,
        overhang: d.reinGrip / 2,
      },
      to: placeEquineMouth(d, bit(sign)),
      radius: d.reinWidth / 2,
      color: "#4a3324",
      share: 0,
    })),
  };
}
