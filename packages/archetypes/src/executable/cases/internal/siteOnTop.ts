import type { IArchetypePromise } from "../IArchetypePromise";

/** A site lies on the highest point of the part that carries it. */
export function siteOnTop(site: string, part: string): IArchetypePromise {
  return {
    name: `the ${site} site lies on the top of the ${part}`,
    read: {
      type: "distance",
      from: { parts: [part], align: { y: "max" } },
      to: { site },
      along: "y",
    },
    equals: 0,
    within: 1e-9,
  };
}
