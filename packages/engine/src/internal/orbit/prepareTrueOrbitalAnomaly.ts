import { prepareTrueAnomalyOfEccentric } from "./prepareTrueAnomalyOfEccentric";
import { prepareTrueAnomalyOfHyperbolic } from "./prepareTrueAnomalyOfHyperbolic";

import { prepareHyperbolic } from "./prepareHyperbolic";
import { prepareMarkley } from "./prepareMarkley";

/**
 * Invert mean anomaly on an ellipse or hyperbola.
 *
 * The ellipse uses Markley (1995), as in poliastro 21fd771 (MIT). The
 * hyperbola uses that version's M_to_F Newton iteration.
 */

export function prepareTrueOrbitalAnomaly(ecc: number): (m: number) => number {
  if (ecc < 1) {
    const markley: (m: number) => number = prepareMarkley(ecc);
    const turned: (e: number) => number = prepareTrueAnomalyOfEccentric(ecc);
    return (m: number): number => turned(markley(m));
  }
  const hyperbolic: (m: number) => number = prepareHyperbolic(ecc);
  const turned: (f: number) => number = prepareTrueAnomalyOfHyperbolic(ecc);
  return (m: number): number => turned(hyperbolic(m));
}
