import { HUMAN_LIPS_LAW_PUBLISHED_PARAMS } from "./HUMAN_LIPS_LAW_PUBLISHED_PARAMS";
import type { IHumanLipsLawInput } from "./IHumanLipsLawInput";
import type { IHumanLipsLawParams } from "./IHumanLipsLawParams";
import { humanLipsLawLine } from "./humanLipsLawLine";

/**
 * Evaluate the upper vermilion border height at lateral station `s` (mm):
 * - Medially (`|s| <= crestShare * width`), rises from `upper` at the median
 *   to `upper * (1 + bow)` at crista philtri via the even C1 quartic
 *   `1 - (1 - t^2)^2` (zero slope at both median and philtral crest).
 * - Laterally (`|s| > crestShare * width`), descends to the commissure on the
 *   oral fissure line via a matching-slope parabola `1 - u^2`.
 *
 * Basis: `Source` crest station (`params.crestShare`, default 0.125) combined
 * with `ESTIMATE` minimum-degree C1 piecewise polynomial arches.
 */
export function humanLipsLawUpper(
  mouth: IHumanLipsLawInput,
  s: number,
  params: IHumanLipsLawParams = HUMAN_LIPS_LAW_PUBLISHED_PARAMS,
): number {
  if (!(mouth.width > 0))
    throw new Error("lips law: mouth width must be positive");
  if (mouth.upper < 0)
    throw new Error("lips law: upper vermilion height must be non-negative");
  if (!(params.crestShare > 0 && params.crestShare < 0.5))
    throw new Error("lips law: crestShare must lie strictly inside (0, 0.5)");
  const half: number = mouth.width / 2;
  const crest: number = params.crestShare * mouth.width;
  const x: number = Math.min(half, Math.abs(s));
  if (x <= crest) {
    const t: number = x / crest;
    return (
      humanLipsLawLine(mouth, x) +
      mouth.upper * (1 + mouth.bow * (1 - (1 - t * t) ** 2))
    );
  }
  const u: number = (x - crest) / (half - crest);
  return (
    humanLipsLawLine(mouth, x) + mouth.upper * (1 + mouth.bow) * (1 - u * u)
  );
}
