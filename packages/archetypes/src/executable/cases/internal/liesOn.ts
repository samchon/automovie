import type { IArchetypePromise } from "../IArchetypePromise";

/**
 * `upper` lies on `lower`: its lowest point meets the other's highest, with no
 * gap and no overlap.
 */
export function liesOn(upper: string, lower: string): IArchetypePromise {
  return {
    name: `the ${upper} lies on the ${lower}`,
    read: {
      type: "distance",
      from: { parts: [lower], align: { y: "max" } },
      to: { parts: [upper], align: { y: "min" } },
      along: "y",
    },
    equals: 0,
    within: 1e-9,
  };
}
