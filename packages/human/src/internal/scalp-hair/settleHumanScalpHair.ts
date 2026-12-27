import type {
  IAutoMovieHumanScalpHair,
  IAutoMovieHumanScalpPoint,
} from "@automovie/interface";

import type { IHumanAppearanceFinding } from "../appearance-model/IHumanAppearanceFinding";
import { settleHumanFields } from "../appearance-model/settleHumanFields";
import { settleHumanHairColor } from "../hair-material/settleHumanHairColor";
import { settleHumanHairDesign } from "../hair-style/settleHumanHairDesign";

/**
 * Turn authored scalp hair into hair that can be grown, and name what was changed.
 *
 * A number outside its range takes the nearest one inside. A shaved scalp emits no
 * hair, so it is left as it is. Of two places of a hairline at one bearing the first
 * counts, and a line without a place becomes the round one.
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
      fibreUm: [20, 200],
    },
    findings,
  );
  const hair: IAutoMovieHumanScalpHair = {
    ...drawn,
    style: typeof drawn.style === "object"
      ? settleHumanHairDesign(drawn.style, findings)
      : drawn.style,
    color: settleHumanHairColor("hair.color", drawn.color, findings),
    curl: typeof drawn.curl === "object"
      ? settleHumanFields(
          "hair.curl",
          drawn.curl,
          { diameterMm: [1, 200], pitchMm: [1, 500] },
          findings,
        )
      : drawn.curl,
    hairline: typeof drawn.hairline === "object"
      ? settleLine(drawn.hairline)
      : drawn.hairline,
  };
  return { hair: findings.length === 0 ? input : hair, findings };

  function settleLine(
    line: readonly IAutoMovieHumanScalpPoint[],
  ): IAutoMovieHumanScalpHair["hairline"] {
    const taken: Set<number> = new Set();
    const places: readonly IAutoMovieHumanScalpPoint[] = line.map(
      (
        place: IAutoMovieHumanScalpPoint,
        i: number,
      ): IAutoMovieHumanScalpPoint => settleHumanFields(
        `hair.hairline[${i}]`, place, { bearing: [-180, 180], elevation: [-90, 90] }, findings,
      ),
    ).filter(({ bearing }: IAutoMovieHumanScalpPoint, i: number): boolean => {
      const turn: number = (bearing + 360) % 360;
      if (!taken.has(turn)) return Boolean(taken.add(turn));
      findings.push({ path: `hair.hairline[${i}]`, reason: "Another place has this bearing. This one is left out." });
      return false;
    });
    if (places.length > 0) return places;
    findings.push({
      path: "hair.hairline",
      reason: "A line needs a place. The round one is drawn.",
    });
    return "round";
  }
}
