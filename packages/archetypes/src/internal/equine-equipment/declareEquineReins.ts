import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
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
  const bit: number = sumArchetypeTerms([0.05, d.withersHeight]);
  const grasp: number = sumArchetypeTerms([1, EQUINE_SADDLE_BEHIND], [-0.1]);
  return {
    sites: EQUINE_HARNESS_SIDES.map(([side, sign]) => ({
      id: `${side}Rein`,
      kind: "rein",
      symmetry: "round",
      at: {
        // 0.1 m short of the plane of the shoulder joints.
        ...placeEquineBack({
          x: sumArchetypeTerms([sign, 0.08]),
          y: 0.15,
          z: grasp,
        }),
        facing: {
          out: { x: 0, y: 1, z: 0 },
          along: {
            to: placeEquineMouth(props, sumArchetypeTerms([sign, bit])),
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
        overhang: EQUINE_SADDLE_HELD.rein / 2,
      },
      to: placeEquineMouth(props, sumArchetypeTerms([sign, bit])),
      radius: sumArchetypeTerms([0.5, d.reinWidth]),
      color: "#4a3324",
      share: 0,
    })),
  };
}
