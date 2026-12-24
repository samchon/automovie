import type { IAutoMovieHumanScalpHair } from "@automovie/interface";

import type { IHumanAppearanceFinding } from "../appearance-model/IHumanAppearanceFinding";
import { settleHumanFields } from "../appearance-model/settleHumanFields";
import { settleHumanHairDesign } from "../hair-style/settleHumanHairDesign";

/**
 * Turn authored scalp hair into hair that can be grown, and name what was changed.
 *
 * A number outside its range takes the nearest one inside. A shaved scalp emits no
 * hair, so it is left as it is. Colour never affects geometry and is not read.
 *
 * @param input Authored hair.
 * @returns The hair to grow, the authored record itself where nothing is changed.
 */
export function settleHumanScalpHair(input: IAutoMovieHumanScalpHair): {
  readonly hair: IAutoMovieHumanScalpHair;
  readonly findings: readonly IHumanAppearanceFinding[];
} {
  const findings: IHumanAppearanceFinding[] = [];
  if (input.length === 0) return { hair: input, findings };
  const drawn: IAutoMovieHumanScalpHair = settleHumanFields(
    "hair",
    input,
    {
      length: [0, 1500],
      density: [10, 400],
      lift: [0, 40],
      recession: [-20, 60],
    },
    findings,
  );
  const hair: IAutoMovieHumanScalpHair = {
    ...drawn,
    style: typeof drawn.style === "object" ? settleHumanHairDesign(drawn.style, findings) : drawn.style,
  };
  return { hair: findings.length === 0 ? input : hair, findings };
}
