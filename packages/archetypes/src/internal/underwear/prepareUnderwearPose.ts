import type {
  IAutoMovieGarmentWearer,
  IAutoMovieHumanUnderwear,
} from "@automovie/interface";

import type { AutoMovieArchetypeUnderwear as Underwear } from "../../garment/AutoMovieArchetypeUnderwear";
import { prepareGarmentCoverage } from "../garment-coverage/prepareGarmentCoverage";
import { prepareUnderwearCoverage } from "../garment-coverage/prepareUnderwearCoverage";
import { prepareUnderwear } from "./prepareUnderwear";

/** Bind once. Rebuild unoffset anchors from the displayed pose on every update. */
export function prepareUnderwearPose(
  wearer: IAutoMovieGarmentWearer, choices: IAutoMovieHumanUnderwear,
  specification = prepareUnderwearCoverage(wearer, choices),
): Underwear.IPose {
  const { shells,offset }: Underwear.IFit = prepareUnderwear(wearer, choices);
  const check: Underwear.CheckCoverage = prepareGarmentCoverage(
    wearer,
    shells,
    specification,
  );
  const scratch: Float64Array = new Float64Array(
    Math.max(
      0,
      ...shells.map((shell: Underwear.IShell): number => shell.positions.length),
    ),
  );
  const length: number = wearer.positions.length;
  return {shells,update(
    skin: ArrayLike<number>,
    layers: readonly Float32Array[],
  ): Underwear.ICoverageReport {
    if (skin.length !== length || layers.length !== shells.length)
      throw new Error("Changed garment pose layout.");
    for (const [layer,shell] of shells.entries()) {
      const target: Float32Array = layers[layer]!;
      if (target.length !== shell.positions.length)
        throw new Error("Changed garment draw buffer.");
      for (let i: number = 0; i < shell.sources.length; ++i) {
        const a: number = 3 * shell.sources[i]!;
        const b: number = 3 * shell.partners[i]!;
        const u: number = shell.blends[i]!;
        for (let k: number = 0; k < 3; ++k) {
          const value: number = skin[a + k]!;
          shell.positions[3 * i + k] = u === 0 ? value : value + (skin[b + k]! - value) * u;
        }
      }
      offset(skin, shell, scratch);
      target.set(shell.positions);
    }
    return check(skin, layers);
  }};
}
