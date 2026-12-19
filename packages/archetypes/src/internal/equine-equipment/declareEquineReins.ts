import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { DIFFERENCE } from "../model-laws/DIFFERENCE";
import { HALF } from "../model-laws/HALF";
import { PRODUCT } from "../model-laws/PRODUCT";
import { EQUINE_HARNESS_SIDES } from "./EQUINE_HARNESS_SIDES";
import { EQUINE_SADDLE_BEHIND } from "./EQUINE_SADDLE_BEHIND";
import { EQUINE_SADDLE_HELD } from "./EQUINE_SADDLE_HELD";
import type { IEquineTackForm } from "./IEquineTackForm";
import type { IEquineTackProps } from "./IEquineTackProps";
import { placeEquineBack } from "./placeEquineBack";
import { placeEquineMouth } from "./placeEquineMouth";

/**
 * Two reins from the corners of the mouth back to where the hands hold them
 * above the withers. The held run stays on the line as the head moves.
 */
export function declareEquineReins(props: IEquineTackProps): IEquineTackForm {
  const { d } = props;
  /** The bit's ring beside the mouth on one side. */
  const bit = (sign: number): number =>
    AutoMovieCoreModelCompiler.derive(
      { terms: [{ factor: 0.05, powers: { sign: 1, withersHeight: 1 } }] },
      { sign, withersHeight: d.withersHeight },
    );
  const grasp: number = AutoMovieCoreModelCompiler.derive(DIFFERENCE, {
    a: EQUINE_SADDLE_BEHIND,
    b: 0.1,
  });
  return {
    sites: EQUINE_HARNESS_SIDES.map(([side, sign]) => ({
      id: `${side}Rein`,
      kind: "rein",
      symmetry: "round",
      at: {
        // 0.1 m short of the plane of the shoulder joints.
        ...placeEquineBack({
          x: AutoMovieCoreModelCompiler.derive(PRODUCT, { a: sign, b: 0.08 }),
          y: 0.15,
          z: grasp,
        }),
        facing: {
          out: { x: 0, y: 1, z: 0 },
          along: {
            to: placeEquineMouth(props, bit(sign)),
          },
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
        overhang: AutoMovieCoreModelCompiler.derive(HALF, {
          a: EQUINE_SADDLE_HELD.rein,
        }),
      },
      to: placeEquineMouth(props, bit(sign)),
      radius: AutoMovieCoreModelCompiler.derive(HALF, { a: d.reinWidth }),
      color: "#4a3324",
      share: 0,
    })),
  };
}
