import type { IAutoMovieHumanScalpHair } from "@automovie/interface";

import type { IHumanAppearanceFinding } from "../appearance-model/IHumanAppearanceFinding";
import { settleHumanFields } from "../appearance-model/settleHumanFields";
import { settleHumanHairDesign } from "../hair-style/settleHumanHairDesign";
import { isHumanHairParted } from "./isHumanHairParted";
import { isHumanHairlineShaped } from "./isHumanHairlineShaped";

/**
 * Turn authored scalp hair into hair that can be grown, and name what was changed.
 *
 * A number outside its range takes the nearest one inside. The `rectangular` and
 * `triangular` hairlines are described in words alone, so the round one stands
 * for them. A shaved scalp emits no hair, so it is left as it is. Colour never
 * affects geometry and is not read.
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
  const { lift, ...rest }: IAutoMovieHumanScalpHair = settleHumanFields(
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
  const shaped: boolean = isHumanHairlineShaped(rest.hairline);
  if (!shaped)
    findings.push({ path: "hair.hairline", reason: `${rest.hairline} has no measured boundary, and the round one is drawn.` });
  const parted: boolean = isHumanHairParted(rest);
  if (lift !== undefined && !parted)
    findings.push({
      path: "hair.lift",
      reason: "Only hair that falls from a part, a bob or a crop past 47 mm, is lifted. The hair is drawn without it.",
    });
  const hair: IAutoMovieHumanScalpHair = {
    ...rest,
    style: typeof rest.style === "object"
      ? settleHumanHairDesign(rest.style, findings)
      : rest.style,
    hairline: shaped ? rest.hairline : "round",
    ...(lift === undefined || !parted ? {} : { lift }),
  };
  return { hair: findings.length === 0 ? input : hair, findings };
}
