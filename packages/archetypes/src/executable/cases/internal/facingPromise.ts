import type { IArchetypePromise } from "../IArchetypePromise";

/** A site or joint frame points `+Y` this many degrees from a model axis. */
export function facingPromise(
  site: string,
  to: "x" | "y" | "z",
  degrees: number,
): IArchetypePromise {
  return {
    name: `${site} points ${degrees} degrees from ${to}`,
    read: { type: "angle", from: { site, axis: "y" }, to },
    equals: degrees,
    within: 1e-6,
  };
}
