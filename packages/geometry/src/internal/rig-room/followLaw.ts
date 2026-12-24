import type { IAutoMovieResolvedRig } from "@automovie/interface";

import type { IRigFollow } from "./IRigFollow";
import type { IRigRow } from "./IRigRow";
import { followRod } from "./followRod";
import { followSwing } from "./followSwing";
import { readRows } from "./readRows";

/**
 * The value that a table, a rod or the swing of a ball gives to its follower, with its slopes.
 *
 * @param step Change of all coordinates that the caller wants to take, as `followerOf` reads it.
 */
export function followLaw(
  rig: Pick<IAutoMovieResolvedRig, "rig" | "links" | "coordinates">,
  law:
    | IAutoMovieResolvedRig.ITable
    | IAutoMovieResolvedRig.IRod
    | IAutoMovieResolvedRig.ISwing,
  values: ArrayLike<number>,
  step: ArrayLike<number> | null = null,
): IRigFollow {
  if (law.type === "rod") return followRod(law, values[law.leader]!);
  if (law.type === "table") {
    const { leader, rows, repeats } = law;
    const { value, falling, growing }: IRigRow = readRows(
      { rows, repeats: repeats === true },
      values[leader]!,
    );
    return { value, slopes: [{ leader, falling, growing }] };
  }
  const { ball } = law;
  return followSwing(
    rig,
    law,
    values[ball]!,
    values[ball + 1]!,
    step === null ? [0, 0] : [step[ball]!, step[ball + 1]!],
  );
}
