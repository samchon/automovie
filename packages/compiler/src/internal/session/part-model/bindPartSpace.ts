import { AutoMovieGeometryEnvironment } from "@automovie/geometry";
import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieModelReader,
  IAutoMoviePartCopy,
  IAutoMoviePartSpace,
  IAutoMoviePartUse,
} from "@automovie/interface";

import type { IBoundPartSpace } from "./IBoundPartSpace";
import type { IBoundPartTree } from "./IBoundPartTree";
import type { IPartModelSource } from "./IPartModelSource";
import { bindPartTree } from "./bindPartTree";

type Finding = IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>;
type Path = readonly (string | number)[];

/**
 * Bind the seeds, draws, named space quantities and values of every part that a space
 * places or installs.
 *
 * A declared space is bound once. Its copies stay one object, as a registered model stands alike
 * wherever it is named, so whoever lays them out does the work of one.
 */
export function bindPartSpace(
  space: IAutoMoviePartSpace,
  models: IPartModelSource,
): IBoundPartSpace {
  const quantityBound = AutoMovieGeometryEnvironment.bindPartSpaceQuantities(space);
  const errors: Finding[] = [...quantityBound.errors];
  const warnings: Finding[] = [...quantityBound.warnings];
  const owns: Map<IAutoMoviePartSpace, IOwn> = new Map();
  const placed: Map<string, IPlaced> = new Map();
  const bound: IAutoMoviePartSpace = bindOwn(quantityBound.space, []).space;
  enter(quantityBound.space, [], new Set());
  return {
    space: bound,
    errors,
    warnings,
    independent: (path) => {
      const tree = placed.get(JSON.stringify(path))?.tree;
      return tree !== undefined && tree.copies.size === 0 && tree.references.size === 0;
    },
    copyAt: ([place, ...inside]) => {
      const own: IPlaced | undefined = placed.get(place!);
      if (own?.keyed && !inside.length) return own.tree.root;
      return own?.tree.copyAt([own.root, ...inside]);
    },
    referenceAt: ([place, ...inside]) => {
      const own: IPlaced | undefined = placed.get(place!);
      const reference = own?.tree.referenceAt([own.root, ...inside]);
      return own && reference && { ...reference, at: own.place(reference.at) };
    },
  };

  function bindOwn(one: IAutoMoviePartSpace, source: Path): IOwn {
    const known: IOwn | undefined = owns.get(one);
    if (known !== undefined) return known;
    const uses: IPlaced[] = [];
    // A space inside itself meets the declared one here, and the layout tells the cycle.
    owns.set(one, { space: one, uses });
    const use = (
      path: readonly string[],
      declared: IAutoMoviePartUse,
      at: Path,
      copy?: { readonly value: IAutoMoviePartCopy; readonly at: Path },
    ): IAutoMoviePartUse => {
      // Encode path segments as a JSON array so slash-containing placement names never collide with child paths.
      const root: string = JSON.stringify(path);
      const tree: IBoundPartTree = bindPartTree(root, declared, models, undefined, copy);
      const place = (segments: Path): Path => [...at, "use", ...segments.slice(1)];
      const from = (finding: Finding): Finding => ({
        ...finding,
        segments: place(finding.segments),
      });
      errors.push(...tree.errors.map(from));
      warnings.push(...tree.warnings.map(from));
      uses.push({ path, root, tree, place, keyed: copy !== undefined });
      return tree.root;
    };
    const made: IAutoMoviePartSpace = {
      ...one,
      places: one.places.map((place, i) => {
        const { name, use: declared } = place;
        const at = [...source, "places", i];
        if (declared.copies === undefined) return { ...place, use: use([name], declared, at) };
        // Geometry places each key and validates its frame. Resolve each copy's inputs here
        // so that its nested references and draws keep the same path when siblings move.
        const { copies, ...base } = declared;
        for (const [index, value] of copies.entries())
          use([name, value.key], base, at, { value, at: ["root", "copies", index] });
        return place;
      }),
      ...(one.openings && {
        openings: one.openings.map((opening, i) => ({
          ...opening,
          use: use(opening.path, opening.use, [...source, "openings", i]),
        })),
      }),
      ...(one.children && {
        children: one.children.map((child, i) => {
          const boundSpace = bindOwn(child.space, [...source, "children", i, "space"]).space;
          if ("repeat" in child && child.repeat !== undefined) {
            const byKey = child.repeat.byKey;
            if (!byKey) return { ...child, space: boundSpace };
            let anyByKeyChanged: boolean = false;
            const nextByKey: Record<string, IAutoMoviePartSpace.IChildRepeatOverride> = {};
            for (const [key, ov] of Object.entries(byKey)) {
              if (ov.space !== undefined) {
                const nextOvSpace = bindOwn(
                  ov.space,
                  [...source, "children", i, "repeat", "byKey", key, "space"],
                ).space;
                if (nextOvSpace !== ov.space) anyByKeyChanged = true;
                nextByKey[key] = nextOvSpace === ov.space ? ov : { ...ov, space: nextOvSpace };
              } else {
                nextByKey[key] = ov;
              }
            }
            return {
              ...child,
              space: boundSpace,
              repeat: anyByKeyChanged ? { ...child.repeat, byKey: nextByKey } : child.repeat,
            };
          }
          return {
            ...child,
            space: boundSpace,
          };
        }),
      }),
    };
    const own: IOwn = { space: made, uses };
    owns.set(one, own);
    return own;
  }

  /** Enter the uses of each copy under the path that its layout gives it. */
  function enter(
    one: IAutoMoviePartSpace,
    path: readonly string[],
    active: Set<IAutoMoviePartSpace>,
  ): void {
    if (active.has(one)) return;
    active.add(one);
    for (const own of owns.get(one)!.uses)
      placed.set(JSON.stringify([...path, ...own.path]), own);
    for (const child of one.children ?? []) {
      if ("repeat" in child && child.repeat !== undefined) {
        const { keys } = AutoMovieGeometryEnvironment.expandPartSpaceRepeat(child.repeat);
        for (const key of keys) {
          const memberSpace = child.repeat.byKey?.[key]?.space ?? child.space;
          enter(memberSpace, [...path, child.name, key], active);
        }
      } else {
        enter(child.space, [...path, child.name], active);
      }
    }
    active.delete(one);
  }
}

/** One use of a space with all that stands below it. */
interface IPlaced {
  readonly keyed: boolean;
  readonly path: readonly string[];
  /** First segment of the paths in its tree. */
  readonly root: string;
  readonly tree: IBoundPartTree;

  /** The place in the space of what the tree places below its root. */
  readonly place: (segments: Path) => Path;
}

/** One declared space with its uses, by placement name or opening path. */
interface IOwn {
  readonly space: IAutoMoviePartSpace;
  readonly uses: readonly IPlaced[];
}
