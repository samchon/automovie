import type { IAutoMovieRigCoupling } from "@automovie/interface";

import { mirrorBoneName } from "./mirrorBoneName";

/**
 * Compare the constraints of mirror partners in either order. An unrelated
 * joint need not read the rig again. The three sets of body targets share
 * this index, and an entirely independent solve never builds it.
 */
export function prepareMirroredCouplings(
  couplings: readonly IAutoMovieRigCoupling[],
): (a: string, b: string) => boolean {
  const definitions = new Map<string, Map<string, number>>();
  let ready = false;

  function index(): void {
    for (const entry of couplings) {
      // Collect original names before JSON escapes quotes and backslashes.
      // One entry can name a joint several times but constrains it only once.
      const names = new Set<string>();
      const direct = JSON.stringify(entry, (_key, value: unknown) => {
        if (typeof value === "string" && (value.startsWith("left") || value.startsWith("right")))
          names.add(value);
        return value;
      });
      let reflected: string | undefined;
      for (const name of names) {
        let own = definitions.get(name);
        if (!own) definitions.set(name, own = new Map());
        if (name.startsWith("left"))
          reflected ??= JSON.stringify(entry, (_key, value: unknown) =>
            typeof value === "string" ? mirrorBoneName(value) ?? value : value);
        const key = name.startsWith("left") ? reflected! : direct;
        own.set(key, (own.get(key) ?? 0) + 1);
      }
    }
    ready = true;
  }

  return (a, b) => {
    if (!ready) index();
    const left = definitions.get(a);
    const right = definitions.get(b);
    if (!left || !right) return left === right;
    if (left.size !== right.size) return false;
    for (const [key, count] of left)
      if (right.get(key) !== count) return false;
    return true;
  };
}
