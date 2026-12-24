import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { IAdditionWork } from "./IAdditionWork";
import { greatestSize } from "./greatestSize";

/**
 * A size that the law of an addition does not pass, before it is written.
 *
 * A swing never leaves its first value, or its first speed over its radians per second. A law that
 * trails adds the difference of two values of the one ahead.
 *
 * @param leaders The coordinates that a law trails.
 */
export function lawSize(
  { addition: { law }, given }: IAdditionWork,
  leaders: readonly IAutoMovieStagedCurve[],
): number {
  switch (law.type) {
    case "wave":
      return law.sines.reduce(
        (sum, { amplitude }) => sum + Math.abs(amplitude),
        0,
      );
    case "decay":
      return law.start === "displacement"
        ? 1
        : 1 / (2 * Math.PI * law.frequency);
    case "keys":
      return greatestSize(given as IAutoMovieStagedCurve);
    case "lag":
      return leaders.reduce((sum, one) => sum + 2 * greatestSize(one), 0);
    case "noise":
      return 1;
  }
}
