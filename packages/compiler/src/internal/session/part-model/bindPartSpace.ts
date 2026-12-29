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
  const owns: Map<IAutoMoviePartSpace, Map<string, IOwn>> = new Map();
  const byPath: Map<string, IOwn> = new Map();
  const placed: Map<string, IPlaced> = new Map();
  const bound: IAutoMoviePartSpace = bindOwn(quantityBound.space, [], [], 1).space;
  enter(quantityBound.space, [], new Set());
  return {
    space: bound,
    errors,
    warnings,
    independent: (path) => {
      const tree = placed.get(JSON.stringify(path))?.tree;
      return tree !== undefined && tree.copies.size === 0 && tree.references.size === 0;
    },
    scaleAt: (path) => placed.get(JSON.stringify(path))?.scale,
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

  function validChildScale(scale: number | undefined): number {
    return typeof scale === "number" && Number.isFinite(scale) && scale > 0
      ? scale
      : 1;
  }

  function composeUseScale(
    declared: IAutoMoviePartUse,
    inheritedScale: number,
  ): IAutoMoviePartUse {
    if (inheritedScale === 1) return declared;
    if (declared.scale === undefined) {
      return { ...declared, scale: inheritedScale };
    }
    if (
      typeof declared.scale === "number" &&
      Number.isFinite(declared.scale) &&
      declared.scale > 0
    ) {
      const product: number = declared.scale * inheritedScale;
      return product === declared.scale ? declared : { ...declared, scale: product };
    }
    // Preserve invalid authored scale untouched so `bindPartTree` reports its exact path.
    return declared;
  }

  function recordedScaleOf(use: IAutoMoviePartUse): number | undefined {
    const raw = use.scale;
    return typeof raw === "number" && Number.isFinite(raw) && raw > 0 && raw !== 1
      ? raw
      : undefined;
  }

  function bindOwn(
    one: IAutoMoviePartSpace,
    source: Path,
    spacePath: readonly string[],
    inheritedScale: number,
  ): IOwn {
    const spaceKey: string = JSON.stringify(spacePath);
    const rawScope = quantityBound.scopes.get(spaceKey);
    const spaceScale: number =
      (quantityBound.scales.get(spaceKey) ?? 1) * inheritedScale;
    const enclosing =
      rawScope !== undefined &&
      (Object.keys(rawScope.values).length > 0 || Object.keys(rawScope.units).length > 0)
        ? rawScope
        : undefined;
    const scopeCacheKey: string =
      enclosing === undefined && spaceScale === 1
        ? ""
        : JSON.stringify([enclosing ?? null, spaceScale]);
    let bucket = owns.get(one);
    const known: IOwn | undefined = bucket?.get(scopeCacheKey);
    if (known !== undefined) {
      byPath.set(spaceKey, known);
      return known;
    }
    if (bucket === undefined) {
      bucket = new Map();
      owns.set(one, bucket);
    }
    const uses: IPlaced[] = [];
    // A space inside itself meets the declared one here, and the layout tells the cycle.
    const placeholder: IOwn = { space: one, uses };
    bucket.set(scopeCacheKey, placeholder);
    byPath.set(spaceKey, placeholder);
    const use = (
      path: readonly string[],
      declared: IAutoMoviePartUse,
      at: Path,
      copy?: { readonly value: IAutoMoviePartCopy; readonly at: Path },
    ): IAutoMoviePartUse => {
      // Encode path segments as a JSON array so slash-containing placement names never collide with child paths.
      const root: string = JSON.stringify(path);
      const scaledDeclared: IAutoMoviePartUse = composeUseScale(declared, inheritedScale);
      const effectiveScale: number | undefined = recordedScaleOf(scaledDeclared);
      const tree: IBoundPartTree = bindPartTree(
        root,
        scaledDeclared,
        models,
        undefined,
        copy,
        enclosing,
      );
      const scaledRoot: IAutoMoviePartUse = scaleBoundSlotMaxSize(tree.root, spaceScale);
      const storedTree: IBoundPartTree =
        scaledRoot === tree.root ? tree : { ...tree, root: scaledRoot };
      const place = (segments: Path): Path => [...at, "use", ...segments.slice(1)];
      const from = (finding: Finding): Finding => ({
        ...finding,
        segments: place(finding.segments),
      });
      errors.push(...tree.errors.map(from));
      warnings.push(...tree.warnings.map(from));
      uses.push({
        path,
        root,
        tree: storedTree,
        place,
        keyed: copy !== undefined,
        ...(effectiveScale !== undefined && { scale: effectiveScale }),
      });
      return scaledRoot;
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
          // Do not bind or enter children whose `scale` failed `bindPartSpaceQuantities` validation;
          // preserve the child untouched so `resolvePartSpace` skips it cleanly while siblings survive.
          if (quantityBound.failedPrefixes.has(JSON.stringify([...source, "children", i, "scale"]))) {
            return child;
          }
          const nextScale: number = inheritedScale * validChildScale(child.scale);
          if ("repeat" in child && child.repeat !== undefined) {
            const { keys } = AutoMovieGeometryEnvironment.expandPartSpaceRepeat(child.repeat);
            const defaultPath: readonly string[] = keys.length > 0
              ? [...spacePath, child.name, keys[0]!]
              : [...spacePath, child.name];
            const boundSpace = bindOwn(
              child.space,
              [...source, "children", i, "space"],
              defaultPath,
              nextScale,
            ).space;
            for (const key of keys) {
              const memberSpace = child.repeat.byKey?.[key]?.space;
              if (memberSpace === undefined) {
                bindOwn(
                  child.space,
                  [...source, "children", i, "space"],
                  [...spacePath, child.name, key],
                  nextScale,
                );
              }
            }
            const byKey = child.repeat.byKey;
            if (!byKey) return { ...child, space: boundSpace };
            let anyByKeyChanged: boolean = false;
            const nextByKey: Record<string, IAutoMoviePartSpace.IChildRepeatOverride> = {};
            for (const [key, ov] of Object.entries(byKey)) {
              if (ov.space !== undefined) {
                const nextOvSpace = bindOwn(
                  ov.space,
                  [...source, "children", i, "repeat", "byKey", key, "space"],
                  [...spacePath, child.name, key],
                  nextScale,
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
          const boundSpace = bindOwn(
            child.space,
            [...source, "children", i, "space"],
            [...spacePath, child.name],
            nextScale,
          ).space;
          return {
            ...child,
            space: boundSpace,
          };
        }),
      }),
    };
    const own: IOwn = { space: made, uses };
    bucket.set(scopeCacheKey, own);
    byPath.set(spaceKey, own);
    return own;
  }

  /** Enter the uses of each copy under the path that its layout gives it. */
  function enter(
    one: IAutoMoviePartSpace,
    path: readonly string[],
    active: Set<IAutoMoviePartSpace>,
  ): void {
    if (active.has(one)) return;
    const ownEntry = byPath.get(JSON.stringify(path));
    if (ownEntry === undefined) return;
    active.add(one);
    for (const own of ownEntry.uses)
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

  /** Effective positive uniform scale factor (`!== 1`) captured before reference stripping (#8814). */
  readonly scale?: number;

  /** The place in the space of what the tree places below its root. */
  readonly place: (segments: Path) => Path;
}

/** One declared space with its uses, by placement name or opening path. */
interface IOwn {
  readonly space: IAutoMoviePartSpace;
  readonly uses: readonly IPlaced[];
}

/** Scale evaluated numeric `slot.demand.maxSize` bounds by the enclosing space's uniform scale (#8814). */
function scaleBoundSlotMaxSize(
  use: IAutoMoviePartUse,
  spaceScale: number,
): IAutoMoviePartUse {
  const maxSize = use.slot?.demand?.maxSize;
  if (spaceScale === 1 || maxSize === undefined) return use;
  const scaledX = typeof maxSize.x === "number" ? maxSize.x * spaceScale : maxSize.x;
  const scaledY = typeof maxSize.y === "number" ? maxSize.y * spaceScale : maxSize.y;
  const scaledZ = typeof maxSize.z === "number" ? maxSize.z * spaceScale : maxSize.z;
  if (scaledX === maxSize.x && scaledY === maxSize.y && scaledZ === maxSize.z) {
    return use;
  }
  return {
    ...use,
    slot: {
      ...use.slot!,
      demand: {
        ...use.slot!.demand!,
        maxSize: {
          ...(scaledX !== undefined ? { x: scaledX } : {}),
          ...(scaledY !== undefined ? { y: scaledY } : {}),
          ...(scaledZ !== undefined ? { z: scaledZ } : {}),
        },
      },
    },
  };
}
