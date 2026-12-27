import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieModelReader,
  IAutoMoviePartSpace,
  IAutoMoviePartUse,
} from "@automovie/interface";

import type { IBoundPartSpace } from "./IBoundPartSpace";
import { bindPartTree } from "./bindPartTree";

type Finding = IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>;
type Path = readonly (string | number)[];

/**
 * Bind the seeds, draws and values of every part that a space places or installs.
 *
 * A declared space is bound once. Its copies stay one object, as a registered model stands alike
 * wherever it is named, so whoever lays them out does the work of one.
 */
export function bindPartSpace(
  space: IAutoMoviePartSpace,
  resolve: (id: string) => IAutoMoviePartUse | null,
): IBoundPartSpace {
  const errors: Finding[] = [];
  const warnings: Finding[] = [];
  const owns: Map<IAutoMoviePartSpace, IOwn> = new Map();
  const overridden: Map<string, IOverrides> = new Map();
  const bound: IAutoMoviePartSpace = bindOwn(space, []).space;
  enter(space, [], new Set());
  return {
    space: bound,
    errors,
    warnings,
    isOverridden: ([place, ...inside]) => {
      const own: IOverrides | undefined = overridden.get(place!);
      return own !== undefined &&
        own.paths.has(JSON.stringify([own.root, ...inside]));
    },
  };

  function bindOwn(one: IAutoMoviePartSpace, source: Path): IOwn {
    const known: IOwn | undefined = owns.get(one);
    if (known !== undefined) return known;
    const uses: Map<string, IOverrides> = new Map();
    // A space inside itself meets the declared one here, and the layout tells the cycle.
    owns.set(one, { space: one, uses });
    const use = (
      name: string,
      declared: IAutoMoviePartUse,
      at: Path,
    ): IAutoMoviePartUse => {
      // The name in brackets is no id of a model, which a reference below could mean.
      const root: string = JSON.stringify([name]);
      const tree = bindPartTree(root, declared, resolve);
      const from = (finding: Finding): Finding => ({
        ...finding,
        segments: [...at, "use", ...finding.segments.slice(1)],
      });
      errors.push(...tree.errors.map(from));
      warnings.push(...tree.warnings.map(from));
      if (tree.overriddenPaths.size > 0)
        uses.set(name, { root, paths: tree.overriddenPaths });
      return tree.root;
    };
    const made: IAutoMoviePartSpace = {
      ...one,
      places: one.places.map((place, i) => ({
        ...place,
        use: use(place.name, place.use, [...source, "places", i]),
      })),
      ...(one.openings && {
        openings: one.openings.map((opening, i) => ({
          ...opening,
          use: use(opening.path.join("/"), opening.use, [...source, "openings", i]),
        })),
      }),
      ...(one.children && {
        children: one.children.map((child, i) => ({
          ...child,
          space: bindOwn(child.space, [...source, "children", i, "space"]).space,
        })),
      }),
    };
    const own: IOwn = { space: made, uses };
    owns.set(one, own);
    return own;
  }

  /** Enter the overrides of each copy under the path that its layout gives it. */
  function enter(
    one: IAutoMoviePartSpace,
    path: readonly string[],
    active: Set<IAutoMoviePartSpace>,
  ): void {
    if (active.has(one)) return;
    active.add(one);
    for (const [name, own] of owns.get(one)!.uses)
      overridden.set([...path, name].join("/"), own);
    for (const child of one.children ?? [])
      enter(child.space, [...path, child.name], active);
    active.delete(one);
  }
}

/** The occurrences below one use that have values of their own. */
interface IOverrides {
  /** First segment of the paths. */
  readonly root: string;

  /** The paths as text. */
  readonly paths: ReadonlySet<string>;
}

/** One declared space with the overrides of its uses, by placement name or opening path. */
interface IOwn {
  readonly space: IAutoMoviePartSpace;
  readonly uses: ReadonlyMap<string, IOverrides>;
}
