import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelRig,
} from "@automovie/interface";

import { neverBack } from "../rig-ties/neverBack";
import { releaseChannel } from "../rig-ties/releaseChannel";

/**
 * How a turnstile holds its three arms: each time one lies level across the lane the
 * hub is caught, until the reader lets the next person through, and it never turns
 * back beyond the last arm.
 *
 * @param hub The joint that turns the arms.
 * @param turn Its greatest turn, degrees.
 */
export function tieTripodArms<Dimension extends string>(
  hub: string,
  turn: number,
): IAutoMovieModelDeclaration.INode<
  Pick<IAutoMovieModelRig, "channels" | "couplings">,
  Dimension
> {
  return {
    channels: [releaseChannel("release")],
    couplings: [
      neverBack<Dimension>(hub, turn, STEP),
      ...[0, 120, 240].map((angle, arm) => {
        const level = { least: angle, most: angle };
        return {
          type: "sum" as const,
          id: `${hub}Catch${arm}`,
          terms: [{ coordinate: { of: hub }, factor: 1 }],
          range: level,
          while: [
            { coordinate: { of: hub }, range: level },
            { coordinate: { of: "release" }, range: { least: 0, most: 0 } },
          ],
        };
      }),
    ],
  };
}

/** From one of three arms to the next, degrees. */
const STEP: number = 120;
