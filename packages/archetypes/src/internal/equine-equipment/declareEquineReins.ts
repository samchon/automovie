import { EQUINE_HARNESS_SIDES } from "./EQUINE_HARNESS_SIDES";
import { EQUINE_SADDLE_HELD } from "./EQUINE_SADDLE_HELD";
import type { IEquineTackForm } from "./IEquineTackForm";
import type { IEquineTackProps } from "./IEquineTackProps";
import { placeEquineMouth } from "./placeEquineMouth";

/**
 * Two reins from the corners of the mouth back to where the hands hold them
 * above the withers. The held run stays on the line as the head moves.
 */
export function declareEquineReins(props: IEquineTackProps): IEquineTackForm {
  const { d, back, shoulder } = props;
  const bit: number = 0.05 * d.withersHeight;
  return {
    sites: EQUINE_HARNESS_SIDES.map(([side, sign]) => ({
      id: `${side}Rein`,
      kind: "rein",
      symmetry: "round",
      at: {
        part: null,
        offset: { x: sign * 0.08, y: back + 0.15, z: shoulder - 0.1 },
        facing: {
          out: { x: 0, y: 1, z: 0 },
          along: { to: placeEquineMouth(props, sign * bit) },
        },
      },
      grip: "power",
      aperture: d.reinWidth,
      length: EQUINE_SADDLE_HELD.rein,
    })),
    lines: EQUINE_HARNESS_SIDES.map(([side, sign]) => ({
      id: `rein-${side}`,
      from: {
        part: null,
        contact: `${side}Rein`,
        overhang: EQUINE_SADDLE_HELD.rein / 2,
      },
      to: placeEquineMouth(props, sign * bit),
      radius: d.reinWidth / 2,
      color: "#4a3324",
      share: 0,
    })),
  };
}
