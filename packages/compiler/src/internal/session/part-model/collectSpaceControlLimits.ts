import { AutoMovieGeometryEnvironment } from "@automovie/geometry";
import type {
  IAutoMovieEnvironmentControlLimit,
  IAutoMoviePartSpace,
} from "@automovie/interface";

/**
 * Collect declared concurrency limits across a space hierarchy (both `space.controlLimits`
 * and `space.layout.controlLimits`), scoping nested member paths under their child names.
 */
export function collectSpaceControlLimits(
  space: IAutoMoviePartSpace,
  members?: Map<IAutoMoviePartSpace.IChildRepeat, ReadonlySet<string>>,
): readonly collectSpaceControlLimits.IScopedLimit[] {
  const out: collectSpaceControlLimits.IScopedLimit[] = [];
  const active: Set<IAutoMoviePartSpace> = new Set();

  const scopeThing = (
    prefix: readonly string[],
    thing: readonly [string, ...string[]],
  ): readonly [string, ...string[]] =>
    prefix.length === 0 ? thing : [prefix[0]!, ...prefix.slice(1), ...thing];

  const scopeLimit = (
    prefix: readonly string[],
    limit: IAutoMovieEnvironmentControlLimit,
  ): IAutoMovieEnvironmentControlLimit =>
    prefix.length === 0
      ? limit
      : {
          ...limit,
          members: limit.members.map((member) => ({
            ...member,
            thing: scopeThing(prefix, member.thing),
          })),
        };

  const visit = (
    current: IAutoMoviePartSpace,
    spacePath: readonly string[],
    source: readonly (string | number)[],
  ): void => {
    if (active.has(current)) return;
    active.add(current);
    const ownLimits = current.controlLimits;
    if (ownLimits && ownLimits.length > 0) {
      for (let i: number = 0; i < ownLimits.length; ++i) {
        out.push({
          limit: scopeLimit(spacePath, ownLimits[i]!),
          segments: ["space", ...source, "controlLimits", i],
        });
      }
    }
    const layoutLimits = current.layout?.controlLimits;
    if (layoutLimits && layoutLimits.length > 0) {
      for (let i: number = 0; i < layoutLimits.length; ++i) {
        out.push({
          limit: scopeLimit(spacePath, layoutLimits[i]!),
          segments: ["space", ...source, "layout", "controlLimits", i],
        });
      }
    }
    for (let i: number = 0; i < (current.children?.length ?? 0); ++i) {
      const child = current.children![i]!;
      if ("repeat" in child && child.repeat !== undefined) {
        // A replacement in the same request must select from these same surviving
        // members. Leave unresolved quantity expressions to the bound space.
        let keys: Iterable<string> | undefined = members?.get(child.repeat);
        if (!keys) {
          const expanded = AutoMovieGeometryEnvironment.expandPartSpaceRepeat(child.repeat);
          keys = expanded.keys;
          if (members && (child.repeat.keys || !expanded.errors.length))
            members.set(child.repeat, new Set(expanded.keys));
        }
        for (const key of keys) {
          const { byKey } = child.repeat;
          const overrideSpace = byKey && Object.hasOwn(byKey, key) ? byKey[key]?.space : undefined;
          const memberSpace = overrideSpace ?? child.space;
          const memberSource =
            overrideSpace !== undefined
              ? [...source, "children", i, "repeat", "byKey", key, "space"]
              : [...source, "children", i, "space"];
          visit(memberSpace, [...spacePath, child.name, key], memberSource);
        }
        continue;
      }
      visit(
        child.space,
        [...spacePath, child.name],
        [...source, "children", i, "space"],
      );
    }
    active.delete(current);
  };

  visit(space, [], []);
  return out;
}

export namespace collectSpaceControlLimits {
  export interface IScopedLimit {
    readonly limit: IAutoMovieEnvironmentControlLimit;
    readonly segments: readonly (string | number)[];
  }
}
