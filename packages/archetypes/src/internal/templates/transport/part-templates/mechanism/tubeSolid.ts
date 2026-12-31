import type { IPartSolid } from "./IPartSolid";
import type { PartFinish } from "./PartFinish";
import type { PartMeasure } from "./PartMeasure";
import type { PartPoint } from "./PartPoint";

/**
 * A straight round wall that runs from `at` along its own `+Y`.
 *
 * @param radii Its outer and its inner radius, metres; the inner one is 0 for a solid rod.
 * @param length How far it runs, metres.
 * @param at The middle of its near end.
 */
export function tubeSolid(
  material: IPartSolid["material"],
  radii: readonly [outer: PartMeasure, inner: PartMeasure],
  length: PartMeasure,
  at: PartPoint,
  options: PartFinish & Pick<IPartSolid, "turn" | "copies"> = {},
): IPartSolid {
  const [outer, inner] = radii;
  return {
    ...options,
    material,
    at,
    shape: {
      type: "tube",
      stations: [
        { y: 0, outer, inner },
        { y: length, outer, inner },
      ],
    },
  };
}
