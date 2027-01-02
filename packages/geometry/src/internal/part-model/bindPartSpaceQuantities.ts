import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieModelDeclaration,
  IAutoMovieModelReader,
  IAutoMoviePartSlot,
  IAutoMoviePartSpace,
} from "@automovie/interface";

import { deriveNumericSeed } from "../counter-random/deriveNumericSeed";
import { stationPathKey } from "../environment-runtime/stationPathKey";
import { familyFinding } from "../family/familyFinding";
import type { IModelMeasure } from "../model-draw/IModelMeasure";
import { drawModel } from "../model-draw/drawModel";
import { modelArithmetic } from "../model-draw/modelArithmetic";
import { expandPartSpaceRepeat } from "./expandPartSpaceRepeat";
import { scalePartSpacePayload } from "./scalePartSpacePayload";
import { setOwnProperty } from "./setOwnProperty";

type Path = readonly (string | number)[];
type Finding = IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>;

/** Enumerable own symbol marking a child whose `scale` already failed so a second bind omits it without duplicate findings. */
const INVALID_SCALE_CHILD: unique symbol = Symbol("partSpace.invalidScaleChild");

function hasInvalidScaleMark(child: object): boolean {
  return INVALID_SCALE_CHILD in child;
}

function markInvalidScaleChild<Child extends IAutoMoviePartSpace.IChild>(
  child: Child,
): Child {
  const marked = {
    ...child,
    scale: undefined,
  } as Child & { [INVALID_SCALE_CHILD]?: true };
  marked[INVALID_SCALE_CHILD] = true;
  return marked;
}

/**
 * Evaluate a space hierarchy's named quantities (`draw`, `values`, `bindings`, `seed`)
 * and resolve bound expressions across `layout`, `places`, `openings`, `ways`, and
 * `children`, keyed deterministically by name rather than array index.
 *
 * Shared by Geometry (`resolvePartSpace`) and Compiler (`bindPartSpace`) and idempotent
 * when run on an already-bound space.
 */
export function bindPartSpaceQuantities(
  space: IAutoMoviePartSpace,
  options?: bindPartSpaceQuantities.IOptions,
): bindPartSpaceQuantities.IResult {
  const errors: Finding[] = [];
  const warnings: Finding[] = [];
  const scopes = new Map<string, bindPartSpaceQuantities.IScope>();
  const scales = new Map<string, number>();
  const failedPrefixes = new Set<string>();
  const active = new Set<IAutoMoviePartSpace>();
  const prevSpaces = options?.previous?.spaces;
  const prevChildren = options?.previous?.children;
  const nextSpaces = new Map<IAutoMoviePartSpace, Map<number, IAutoMoviePartSpace>>();
  const nextChildren = new Map<
    IAutoMoviePartSpace.IChild,
    Map<number, IAutoMoviePartSpace.IChild>
  >();
  // Call-local memo tables for subtree predicates so deep chains stay O(N) instead of O(D^2)/O(D^3).
  const memoHasQuantities = new Map<IAutoMoviePartSpace, boolean>();
  const memoHasQuantitiesOrScale = new Map<IAutoMoviePartSpace, boolean>();
  const memoHasRandomDraw = new Map<IAutoMoviePartSpace, boolean>();

  const rootValues: Readonly<Record<string, number>> = options?.bindings ?? {};
  const rootUnits: Readonly<Record<string, string>> = options?.units ?? {};
  const rootSeed: number | undefined = options?.seed;
  let rootScale: number = 1;
  if (options?.scale !== undefined) {
    const rawRootScale: number = options.scale;
    if (typeof rawRootScale === "number" && rawRootScale > 0 && rawRootScale < Infinity) {
      rootScale = rawRootScale;
    } else {
      errors.push(
        familyFinding(
          "model.space",
          "range",
          ["scale"],
          typeof rawRootScale === "number" && Math.abs(rawRootScale) < Infinity
            ? rawRootScale
            : null,
          "Expected a positive finite scale on the root space.",
          "Provide a positive finite scale factor.",
        ),
      );
      failedPrefixes.add(JSON.stringify(["scale"]));
    }
  }

  const boundRoot = bindSpace(
    space,
    [],
    [],
    rootValues,
    rootUnits,
    rootSeed,
    undefined,
    undefined,
    undefined,
    undefined,
    rootScale,
  );
  const rootScope = scopes.get("[]") ?? { values: rootValues, units: rootUnits };
  return {
    space: boundRoot.space,
    values: rootScope.values,
    units: rootScope.units,
    scopes,
    scales,
    failedPrefixes,
    errors,
    warnings,
    pureScaleCache: { spaces: nextSpaces, children: nextChildren },
  };

  function getCachedSpace(
    raw: IAutoMoviePartSpace,
    scale: number,
  ): IAutoMoviePartSpace | undefined {
    return nextSpaces.get(raw)?.get(scale) ?? prevSpaces?.get(raw)?.get(scale);
  }

  function storeCachedSpace(
    raw: IAutoMoviePartSpace,
    scale: number,
    bound: IAutoMoviePartSpace,
  ): void {
    let bucket = nextSpaces.get(raw);
    if (!bucket) nextSpaces.set(raw, (bucket = new Map()));
    bucket.set(scale, bound);
  }

  function getCachedChild(
    raw: IAutoMoviePartSpace.IChild,
    parentScale: number,
  ): IAutoMoviePartSpace.IChild | undefined {
    return (
      nextChildren.get(raw)?.get(parentScale) ??
      prevChildren?.get(raw)?.get(parentScale)
    );
  }

  function storeCachedChild(
    raw: IAutoMoviePartSpace.IChild,
    parentScale: number,
    bound: IAutoMoviePartSpace.IChild,
  ): void {
    let bucket = nextChildren.get(raw);
    if (!bucket) nextChildren.set(raw, (bucket = new Map()));
    bucket.set(parentScale, bound);
  }

  function recordScales(
    rawSpace: IAutoMoviePartSpace,
    spacePath: readonly (string | null)[],
    spaceScale: number,
    seen: Set<IAutoMoviePartSpace> = new Set(),
  ): void {
    if (seen.has(rawSpace)) return;
    if (spaceScale !== 1) scales.set(JSON.stringify(spacePath), spaceScale);
    if (!rawSpace.children?.length) return;
    seen.add(rawSpace);
    for (const child of rawSpace.children) {
      const childScale: number = child.scale === undefined ? spaceScale : spaceScale * child.scale;
      if (childScale <= 0 || childScale === Infinity) continue;
      if ("repeat" in child && child.repeat !== undefined) {
        const { byKey } = child.repeat;
        const { keys } = expandPartSpaceRepeat(child.repeat, []);
        let template: boolean = false;
        for (const key of keys) {
          const member = byKey && Object.hasOwn(byKey, key) ? byKey[key]?.space : undefined;
          if (member) recordScales(member, [...spacePath, child.name, key], childScale, seen);
          else template = true;
        }
        if (template) recordScales(child.space, [...spacePath, child.name, null], childScale, seen);
      } else {
        recordScales(child.space, [...spacePath, child.name], childScale, seen);
      }
    }
    seen.delete(rawSpace);
  }

  function resolveChildScale(
    child: IAutoMoviePartSpace.IChildCommon,
    at: Path,
    parentScale: number,
  ): number | undefined {
    const raw = child.scale;
    if (raw === undefined) return parentScale;
    if (typeof raw !== "number" || !(raw > 0) || raw === Infinity) {
      errors.push(
        familyFinding(
          "model.space",
          "range",
          [...at, "scale"],
          typeof raw === "number" && Math.abs(raw) < Infinity ? raw : null,
          `Expected a positive finite scale on child space "${child.name}".`,
          "Provide a positive finite scale factor.",
        ),
      );
      failedPrefixes.add(JSON.stringify([...at, "scale"]));
      return undefined;
    }
    const next: number = parentScale * raw;
    // Nested scales can underflow to zero or overflow.
    if (!(next > 0) || next === Infinity) {
      errors.push(
        familyFinding(
          "model.space",
          "range",
          [...at, "scale"],
          raw,
          `Combined scale on child space "${child.name}" is outside positive finite range.`,
          "Provide a scale factor whose product with enclosing scales stays positive and finite.",
        ),
      );
      failedPrefixes.add(JSON.stringify([...at, "scale"]));
      return undefined;
    }
    return next;
  }

  function bindSpace(
    current: IAutoMoviePartSpace,
    spacePath: readonly (string | null)[],
    source: Path,
    parentValues: Readonly<Record<string, number>>,
    parentUnits: Readonly<Record<string, string>>,
    inheritedSeed: number | undefined,
    childSeed: number | undefined,
    childValues: Readonly<Record<string, number>> | undefined,
    childBindings: Readonly<Record<string, IAutoMovieModelDeclaration.IExpression<string>>> | undefined,
    childSourceAt: Path | undefined,
    spaceScale: number,
    override?: IAutoMoviePartSpace.IChildRepeatOverride,
  ): { readonly space: IAutoMoviePartSpace; readonly changed: boolean } {
    if (active.has(current)) return { space: current, changed: false };
    if (spaceScale !== 1) scales.set(JSON.stringify(spacePath), spaceScale);
    const hasOwnDecl: boolean =
      current.draw !== undefined ||
      current.bindings !== undefined ||
      (current.values !== undefined && Object.keys(current.values).length > 0) ||
      childBindings !== undefined ||
      (childValues !== undefined && Object.keys(childValues).length > 0);
    const hasParentValues: boolean = Object.keys(parentValues).length > 0;

    // Fast path: when neither this space nor its ancestors carry quantities, draws, or scale,
    // only recurse into children if any child introduces quantities or a uniform scale.
    if (!hasOwnDecl && !hasParentValues && spaceScale === 1) {
      if (!current.children?.length) {
        return { space: current, changed: false };
      }
      const nextSeed = childSeed ?? current.seed ?? inheritedSeed;
      let anyChildChanged = false;
      active.add(current);
      const nextChildrenList: IAutoMoviePartSpace.IChild[] = current.children.map((child, i) => {
        if ("repeat" in child && child.repeat !== undefined) {
          const repeated = bindRepeatedChild(
            child,
            i,
            spacePath,
            source,
            parentValues,
            parentUnits,
            nextSeed,
            undefined,
            1,
          );
          if (repeated.changed) anyChildChanged = true;
          return repeated.child;
        }
        const childHasOwn =
          hasInvalidScaleMark(child) ||
          child.scale !== undefined ||
          child.seed !== undefined ||
          child.values !== undefined ||
          child.bindings !== undefined ||
          spaceTreeHasQuantitiesOrScale(child.space, active, memoHasQuantitiesOrScale);
        if (!childHasOwn) return child;
        const at: Path = [...source, "children", i];
        if (hasInvalidScaleMark(child)) {
          failedPrefixes.add(JSON.stringify([...at, "scale"]));
          return child;
        }
        const nextScale = resolveChildScale(child, at, 1);
        if (nextScale === undefined) {
          anyChildChanged = true;
          return markInvalidScaleChild(child);
        }
        const pureChild: boolean =
          child.seed === undefined &&
          child.values === undefined &&
          child.bindings === undefined &&
          !spaceTreeHasQuantities(child.space, active, memoHasQuantities);
        if (pureChild) {
          const cachedChild = getCachedChild(child, 1);
          if (cachedChild !== undefined) {
            storeCachedChild(child, 1, cachedChild);
            recordScales(child.space, [...spacePath, child.name], nextScale);
            anyChildChanged = true;
            return cachedChild;
          }
        }
        const errBefore = errors.length;
        const warnBefore = warnings.length;
        const failBefore = failedPrefixes.size;
        const derivedSeed: number | undefined =
          nextSeed !== undefined ? childStreamSeed(nextSeed, child.name) : undefined;
        const sub = bindSpace(
          child.space,
          [...spacePath, child.name],
          [...at, "space"],
          parentValues,
          parentUnits,
          derivedSeed,
          child.seed,
          child.values,
          child.bindings,
          at,
          nextScale,
        );
        if (
          !sub.changed &&
          child.scale === undefined &&
          child.bindings === undefined &&
          child.values === undefined
        ) {
          return child;
        }
        anyChildChanged = true;
        const boundChild: IAutoMoviePartSpace.IChild = {
          ...child,
          space: sub.space,
          scale: undefined,
          bindings: undefined,
          values: undefined,
        };
        if (
          pureChild &&
          errors.length === errBefore &&
          warnings.length === warnBefore &&
          failedPrefixes.size === failBefore
        ) {
          storeCachedChild(child, 1, boundChild);
        }
        return boundChild;
      });
      active.delete(current);
      if (!anyChildChanged) return { space: current, changed: false };
      return {
        space: { ...current, children: nextChildrenList },
        changed: true,
      };
    }

    // Pure uniform-scale path: no quantities or draws in this space or ancestors, `spaceScale !== 1`.
    if (!hasOwnDecl && !hasParentValues && spaceScale !== 1) {
      const pureSubtree: boolean = !spaceTreeHasQuantities(current, active, memoHasQuantities);
      if (pureSubtree) {
        const cached = getCachedSpace(current, spaceScale);
        if (cached !== undefined) {
          storeCachedSpace(current, spaceScale, cached);
          recordScales(current, spacePath, spaceScale);
          return { space: cached, changed: true };
        }
      }
      const errBefore = errors.length;
      const warnBefore = warnings.length;
      const failBefore = failedPrefixes.size;
      const nextSeed = childSeed ?? current.seed ?? inheritedSeed;
      active.add(current);
      const scaled = scalePartSpacePayload({ space: current, scale: spaceScale });
      const scaledChildren: IAutoMoviePartSpace.IChild[] | undefined = current.children
        ? current.children.map((child, i) => {
            if ("repeat" in child && child.repeat !== undefined) {
              return bindRepeatedChild(
                child,
                i,
                spacePath,
                source,
                parentValues,
                parentUnits,
                nextSeed,
                undefined,
                spaceScale,
              ).child;
            }
            const at: Path = [...source, "children", i];
            if (hasInvalidScaleMark(child)) {
              failedPrefixes.add(JSON.stringify([...at, "scale"]));
              return child;
            }
            const nextScale = resolveChildScale(child, at, spaceScale);
            const raw = child as {
              readonly frame?: Parameters<typeof scalePartSpacePayload.frame>[0];
              readonly place?: Parameters<typeof scalePartSpacePayload.place>[0];
            };
            const hasFrame = raw.frame !== undefined;
            const hasPlace = raw.place !== undefined;
            const nextFrame = hasFrame
              ? scalePartSpacePayload.frame(raw.frame!, spaceScale)
              : undefined;
            const nextPlace = hasPlace
              ? scalePartSpacePayload.place(raw.place!, spaceScale)
              : undefined;
            if (nextScale === undefined) {
              return markInvalidScaleChild({
                ...child,
                ...(hasFrame ? { frame: nextFrame } : {}),
                ...(hasPlace ? { place: nextPlace } : {}),
              } as IAutoMoviePartSpace.IChild);
            }
            const derivedSeed: number | undefined =
              nextSeed !== undefined ? childStreamSeed(nextSeed, child.name) : undefined;
            const sub = bindSpace(
              child.space,
              [...spacePath, child.name],
              [...at, "space"],
              parentValues,
              parentUnits,
              derivedSeed,
              child.seed,
              child.values,
              child.bindings,
              at,
              nextScale,
            );
            return {
              ...child,
              ...(hasFrame ? { frame: nextFrame } : {}),
              ...(hasPlace ? { place: nextPlace } : {}),
              space: sub.space,
              scale: undefined,
              bindings: undefined,
              values: undefined,
            } as IAutoMoviePartSpace.IChild;
          })
        : undefined;
      active.delete(current);
      const resultSpace: IAutoMoviePartSpace = {
        ...current,
        ...(scaled.layout !== undefined ? { layout: scaled.layout } : {}),
        places: scaled.places,
        ...(scaled.openings !== undefined ? { openings: scaled.openings } : {}),
        ...(scaled.ways !== undefined ? { ways: scaled.ways } : {}),
        ...(scaled.stations !== undefined ? { stations: scaled.stations } : {}),
        ...(scaled.links !== undefined ? { links: scaled.links } : {}),
        ...(scaledChildren !== undefined ? { children: scaledChildren } : {}),
      };
      if (
        pureSubtree &&
        errors.length === errBefore &&
        warnings.length === warnBefore &&
        failedPrefixes.size === failBefore
      ) {
        storeCachedSpace(current, spaceScale, resultSpace);
      }
      return { space: resultSpace, changed: true };
    }

    active.add(current);
    const parentMeasures = new Map<object, IModelMeasure>();
    const values: Record<string, number> = Object.create(null) as Record<string, number>;
    const units: Record<string, string> = Object.create(null) as Record<string, string>;

    // Seed precedence: child explicit seed > space explicit seed > draw explicit seed > name-derived enclosing seed.
    const effectiveSeed: number | undefined =
      childSeed ?? current.seed ?? current.draw?.seed ?? inheritedSeed;

    // 1. Evaluate `space.bindings` against enclosing parent quantities.
    const boundOnSpace: Record<string, number> = Object.create(null) as Record<string, number>;
    const boundUnits: Record<string, string> = Object.create(null) as Record<string, string>;
    if (current.bindings) {
      for (const [key, expr] of Object.entries(current.bindings)) {
        const expectedUnit = current.draw?.units && Object.hasOwn(current.draw.units, key)
          ? current.draw.units[key]
          : undefined;
        const measured = evaluateExpressionAt(
          expr,
          parentValues,
          parentUnits,
          expectedUnit,
          [...source, "bindings", key],
          parentMeasures,
        );
        if (measured !== undefined) {
          boundOnSpace[key] = measured.value;
          if (measured.unit !== undefined) boundUnits[key] = measured.unit;
        }
      }
    }

    // 2. Evaluate `child.bindings` against enclosing parent quantities (wins over space.bindings).
    const boundFromChild: Record<string, number> = Object.create(null) as Record<string, number>;
    if (childBindings && childSourceAt) {
      for (const [key, expr] of Object.entries(childBindings)) {
        const expectedUnit = current.draw?.units && Object.hasOwn(current.draw.units, key)
          ? current.draw.units[key]
          : undefined;
        const measured = evaluateExpressionAt(
          expr,
          parentValues,
          parentUnits,
          expectedUnit,
          [...(override?.bindings && Object.hasOwn(override.bindings, key)
            ? [...childSourceAt, "repeat", "byKey", spacePath[spacePath.length - 1]!]
            : childSourceAt), "bindings", key],
          parentMeasures,
        );
        if (measured !== undefined) {
          boundFromChild[key] = measured.value;
          if (measured.unit !== undefined) boundUnits[key] = measured.unit;
        }
      }
    }

    // 3. Merge explicit fixed values for `drawModel` or direct use.
    const fixed: Record<string, number> = Object.create(null) as Record<string, number>;
    if (current.draw?.fixed) {
      for (const [k, v] of Object.entries(current.draw.fixed)) {
        if (v !== undefined) fixed[k] = v;
      }
    }
    for (const [k, v] of Object.entries(boundOnSpace)) fixed[k] = v;
    if (current.values) {
      for (const [k, v] of Object.entries(current.values)) fixed[k] = v;
    }
    for (const [k, v] of Object.entries(boundFromChild)) fixed[k] = v;
    if (childValues) {
      for (const [k, v] of Object.entries(childValues)) fixed[k] = v;
    }

    // 4. Evaluate `space.draw` once per space occurrence (single evaluation per quantity).
    if (current.draw) {
      const drawn = drawModel({
        ...current.draw,
        ...(effectiveSeed !== undefined ? { seed: effectiveSeed } : {}),
        fixed,
      });
      const prefixDraw = (finding: Finding): Finding => ({
        ...finding,
        segments: [...source, "draw", ...finding.segments],
      });
      if (!drawn.success) {
        errors.push(...drawn.errors.map(prefixDraw));
      }
      if (drawn.warnings) {
        warnings.push(...drawn.warnings.map(prefixDraw));
      }
      for (const [k, u] of Object.entries(current.draw.units)) setOwnProperty(units, k, u);
      for (const [k, u] of Object.entries(boundUnits)) {
        if (!Object.hasOwn(units, k)) setOwnProperty(units, k, u);
      }
      for (const [k, v] of Object.entries(fixed)) setOwnProperty(values, k, v);
      if (drawn.value) {
        for (const [k, v] of Object.entries(drawn.value.dimensions)) {
          if (typeof v === "number") setOwnProperty(values, k, v);
        }
      }
    } else {
      // No draw: inherit root/bound quantities + explicit values.
      if (spacePath.length === 0) {
        for (const [k, v] of Object.entries(parentValues)) setOwnProperty(values, k, v);
        for (const [k, u] of Object.entries(parentUnits)) setOwnProperty(units, k, u);
      }
      for (const [k, u] of Object.entries(boundUnits)) setOwnProperty(units, k, u);
      for (const [k, v] of Object.entries(fixed)) setOwnProperty(values, k, v);
    }

    scopes.set(JSON.stringify(spacePath), { values, units });

    // 5. Bind expressions across layout, places, openings, ways, and children using one shared
    //    `measures` cache so repeated expression objects evaluate once.
    const ownMeasures = new Map<object, IModelMeasure>();
    const bindPayload = <T>(payload: T, rootSegs: Path, defaultUnit?: string): T =>
      resolvePayload(payload, values, units, ownMeasures, [...source, ...rootSegs], defaultUnit);

    const boundLayout = current.layout
      ? bindPayload(current.layout, ["layout"])
      : undefined;

    const boundPlaces = current.places.map((place, i) => {
      if (place.atStop !== undefined) {
        const atStop = bindPayload(place.atStop, ["places", i, "atStop"]);
        return atStop === place.atStop ? place : { ...place, atStop };
      }
      const rawPlace = place as {
        readonly frame?: unknown;
        readonly along?: unknown;
      };
      const hasFrame: boolean = rawPlace.frame !== undefined;
      const boundFrame = hasFrame
        ? bindPayload(rawPlace.frame, ["places", i, "frame"])
        : undefined;
      const boundAlong = rawPlace.along !== undefined
        ? bindPayload(rawPlace.along, ["places", i, "along"])
        : undefined;
      if (boundFrame === rawPlace.frame && boundAlong === rawPlace.along) return place;
      return {
        ...place,
        ...(hasFrame ? { frame: boundFrame } : {}),
        ...(boundAlong !== undefined ? { along: boundAlong } : {}),
      } as typeof place;
    });

    const boundOpenings = current.openings
      ? current.openings.map((opening, i) => {
          const boundCut = bindPayload(opening.cut, ["openings", i, "cut"], "m");
          return boundCut === opening.cut ? opening : { ...opening, cut: boundCut };
        })
      : undefined;

    const boundWays = current.ways
      ? current.ways.map((way, i) => bindPayload(way, ["ways", i]))
      : undefined;

    const boundChildren = current.children
      ? current.children.map((child, i) => {
          if ("repeat" in child && child.repeat !== undefined) {
            return bindRepeatedChild(
              child,
              i,
              spacePath,
              source,
              values,
              units,
              effectiveSeed,
              bindPayload,
              spaceScale,
            ).child;
          }
          const at: Path = [...source, "children", i];
          if (hasInvalidScaleMark(child)) {
            failedPrefixes.add(JSON.stringify([...at, "scale"]));
            return child;
          }
          const nextScale = resolveChildScale(child, at, spaceScale);
          const raw = child as {
            readonly frame?: unknown;
            readonly place?: unknown;
          };
          const hasFrame = raw.frame !== undefined;
          const hasPlace = raw.place !== undefined;
          const boundFrame = hasFrame ? bindPayload(raw.frame, ["children", i, "frame"]) : undefined;
          const boundPlace = hasPlace ? bindPayload(raw.place, ["children", i, "place"]) : undefined;
          const nextFrame = hasFrame && spaceScale !== 1
            ? scalePartSpacePayload.frame(
                boundFrame as Parameters<typeof scalePartSpacePayload.frame>[0],
                spaceScale,
              )
            : boundFrame;
          const nextPlace = hasPlace && spaceScale !== 1
            ? scalePartSpacePayload.place(
                boundPlace as Parameters<typeof scalePartSpacePayload.place>[0],
                spaceScale,
              )
            : boundPlace;
          if (nextScale === undefined) {
            return markInvalidScaleChild({
              ...child,
              ...(hasFrame ? { frame: nextFrame } : {}),
              ...(hasPlace ? { place: nextPlace } : {}),
              bindings: undefined,
              values: undefined,
            } as IAutoMoviePartSpace.IChild);
          }
          // Derive each child's stream seed from its literal `child.name`, NEVER its array index.
          const derivedSeed: number | undefined =
            effectiveSeed !== undefined
              ? childStreamSeed(effectiveSeed, child.name)
              : undefined;
          const sub = bindSpace(
            child.space,
            [...spacePath, child.name],
            [...at, "space"],
            values,
            units,
            derivedSeed,
            child.seed,
            child.values,
            child.bindings,
            at,
            nextScale,
          );
          const nextChild = {
            ...child,
            ...(hasFrame ? { frame: nextFrame } : {}),
            ...(hasPlace ? { place: nextPlace } : {}),
            space: sub.space,
            scale: undefined,
            bindings: undefined,
            values: undefined,
          } as IAutoMoviePartSpace.IChild;
          return nextChild;
        })
      : undefined;

    active.delete(current);
    const preScaled: IAutoMoviePartSpace = {
      ...current,
      ...(boundLayout !== undefined ? { layout: boundLayout } : {}),
      places: boundPlaces,
      ...(boundOpenings !== undefined ? { openings: boundOpenings } : {}),
      ...(boundWays !== undefined ? { ways: boundWays } : {}),
      ...(boundChildren !== undefined ? { children: boundChildren } : {}),
      draw: undefined,
      bindings: undefined,
      values: undefined,
    };
    if (spaceScale === 1) return { space: preScaled, changed: true };
    const scaled = scalePartSpacePayload({ space: preScaled, scale: spaceScale });
    const resultSpace: IAutoMoviePartSpace = {
      ...preScaled,
      ...(scaled.layout !== undefined ? { layout: scaled.layout } : {}),
      places: scaled.places,
      ...(scaled.openings !== undefined ? { openings: scaled.openings } : {}),
      ...(scaled.ways !== undefined ? { ways: scaled.ways } : {}),
      ...(scaled.stations !== undefined ? { stations: scaled.stations } : {}),
      ...(scaled.links !== undefined ? { links: scaled.links } : {}),
    };
    return { space: resultSpace, changed: true };
  }

  function bindRepeatedChild(
    child: IAutoMoviePartSpace.IChildRepeated,
    index: number,
    spacePath: readonly (string | null)[],
    source: Path,
    parentValues: Readonly<Record<string, number>>,
    parentUnits: Readonly<Record<string, string>>,
    effectiveSeed: number | undefined,
    bindPayload: (<T>(payload: T, rootSegs: Path, defaultUnit?: string) => T) | undefined,
    parentScale: number,
  ): { readonly child: IAutoMoviePartSpace.IChildRepeated; readonly changed: boolean } {
    const at: Path = [...source, "children", index];
    if (hasInvalidScaleMark(child)) {
      failedPrefixes.add(JSON.stringify([...at, "scale"]));
      return { child, changed: false };
    }
    const nextScale = resolveChildScale(child, at, parentScale);
    const rep = child.repeat;
    let repeatChanged = false;
    const nextCount = bindPayload && rep.count !== undefined
      ? bindPayload(rep.count, ["children", index, "repeat", "count"], "")
      : rep.count;
    const nextSpan = bindPayload && rep.span !== undefined
      ? bindPayload(rep.span, ["children", index, "repeat", "span"], "m")
      : rep.span;
    const boundRelation = bindPayload
      ? bindPayload(rep.relation, ["children", index, "repeat", "relation"])
      : rep.relation;
    const nextRelation = parentScale !== 1
      ? scalePartSpacePayload.repeatRelation(
          boundRelation as IAutoMoviePartSpace.IChildRepeatRelation,
          parentScale,
        )
      : boundRelation;
    if (nextCount !== rep.count || nextSpan !== rep.span || nextRelation !== rep.relation) {
      repeatChanged = true;
    }
    const boundRepeatBase: IAutoMoviePartSpace.IChildRepeat = repeatChanged
      ? {
          ...rep,
          ...(nextCount !== undefined ? { count: nextCount } : {}),
          ...(nextSpan !== undefined ? { span: nextSpan } : {}),
          relation: nextRelation,
        }
      : rep;

    if (nextScale === undefined) {
      return {
        child: markInvalidScaleChild({
          ...child,
          repeat: boundRepeatBase,
          bindings: undefined,
          values: undefined,
        }),
        changed: true,
      };
    }

    const { keys } = expandPartSpaceRepeat(boundRepeatBase, [...at, "repeat"]);
    const selected = (key: string) =>
      rep.byKey && Object.hasOwn(rep.byKey, key) ? rep.byKey[key] : undefined;
    const usesTemplate = keys.some((key) => selected(key)?.space === undefined);
    const childHasOwn =
      nextScale !== 1 ||
      child.scale !== undefined ||
      child.seed !== undefined ||
      child.values !== undefined ||
      child.bindings !== undefined ||
      Object.keys(parentValues).length > 0 ||
      (usesTemplate && spaceTreeHasQuantitiesOrScale(child.space, active, memoHasQuantitiesOrScale));
    const hasPerKeyDraw = usesTemplate && spaceTreeHasRandomDraw(child.space, active, memoHasRandomDraw);
    const hasByKey = rep.byKey !== undefined && Object.keys(rep.byKey).length > 0;
    if (!repeatChanged && !childHasOwn && !hasPerKeyDraw && !hasByKey) {
      return { child, changed: false };
    }

    const derivedBaseSeed: number | undefined =
      effectiveSeed !== undefined ? childStreamSeed(effectiveSeed, child.name) : undefined;
    // Bind a template only when a selected member consumes it.
    const shared = !hasPerKeyDraw && keys.some((key) => {
      const ov = selected(key);
      return ov?.space === undefined && ov?.seed === undefined &&
        ov?.values === undefined && ov?.bindings === undefined;
    });
    const sharedSub = shared ? bindSpace(
      child.space,
      [...spacePath, child.name, null],
      [...at, "space"],
      parentValues,
      parentUnits,
      derivedBaseSeed,
      child.seed,
      child.values,
      child.bindings,
      at,
      nextScale,
    ) : { space: child.space, changed: false };

    const nextByKey: Record<string, IAutoMoviePartSpace.IChildRepeatOverride> = {};
    const live = new Set(keys);
    let byKeyChanged = !!rep.byKey && Object.keys(rep.byKey).some((key) => !live.has(key));
    for (const key of live) {
      const ov = selected(key);
      if (!hasPerKeyDraw && !ov) continue;
      const targetSpace = ov?.space ?? child.space;
      const ovHasWork =
        (ov?.space === undefined && hasPerKeyDraw) ||
        ov?.seed !== undefined ||
        ov?.values !== undefined ||
        ov?.bindings !== undefined ||
        (ov?.space !== undefined &&
          (nextScale !== 1 ||
            child.values !== undefined ||
            child.bindings !== undefined ||
            Object.keys(parentValues).length > 0 ||
            spaceTreeHasQuantitiesOrScale(ov.space, active, memoHasQuantitiesOrScale)));
      if (!ovHasWork) {
        if (ov) setOwnProperty(nextByKey, key, ov);
        continue;
      }
      // Key-derived stream seed depends ONLY on `child.name` and literal `key`, never array index.
      const keySeed: number | undefined =
        effectiveSeed !== undefined
          ? childStreamSeed(effectiveSeed, stationPathKey([child.name, key]))
          : undefined;
      const mergedValues =
        child.values || ov?.values
          ? { ...child.values, ...ov?.values }
          : undefined;
      const mergedBindings =
        child.bindings || ov?.bindings
          ? { ...child.bindings, ...ov?.bindings }
          : undefined;
      const sub = bindSpace(
        targetSpace,
        [...spacePath, child.name, key],
        ov?.space ? [...at, "repeat", "byKey", key, "space"] : [...at, "space"],
        parentValues,
        parentUnits,
        keySeed,
        ov?.seed ?? child.seed,
        mergedValues,
        mergedBindings,
        at,
        nextScale,
        ov,
      );
      setOwnProperty(nextByKey, key, { space: sub.space });
      byKeyChanged = true;
    }

    const nextRepeat: IAutoMoviePartSpace.IChildRepeat = byKeyChanged
      ? { ...boundRepeatBase, byKey: nextByKey }
      : boundRepeatBase;
    const changed =
      repeatChanged ||
      byKeyChanged ||
      sharedSub.changed ||
      child.scale !== undefined ||
      child.bindings !== undefined ||
      child.values !== undefined;
    if (!changed) return { child, changed: false };
    return {
      child: {
        ...child,
        repeat: nextRepeat,
        space: sharedSub.space,
        scale: undefined,
        bindings: undefined,
        values: undefined,
      },
      changed: true,
    };
  }

  function evaluateExpressionAt(
    expr: IAutoMovieModelDeclaration.IExpression<string>,
    values: Readonly<Record<string, number>>,
    units: Readonly<Record<string, string>>,
    expectedUnit: string | undefined,
    at: Path,
    measures: Map<object, IModelMeasure>,
  ): IModelMeasure | undefined {
    if (typeof expr === "number") {
      if (Math.abs(expr) === Infinity) {
        errors.push(
          familyFinding(
            "model.space",
            "range",
            at,
            null,
            "Expected a finite numeric quantity.",
            "Provide a finite number.",
          ),
        );
        return undefined;
      }
      return { value: expr };
    }
    try {
      const measure = modelArithmetic(
        expr,
        (quantity): IModelMeasure => {
          if (!Object.hasOwn(values, quantity.dimension)) {
            throw new MissingQuantityError(quantity.dimension);
          }
          const value = values[quantity.dimension]!;
          const unit = Object.hasOwn(units, quantity.dimension) ? units[quantity.dimension] : undefined;
          return unit === undefined ? { value } : { value, unit };
        },
        undefined,
        measures,
        expectedUnit,
      );
      if (
        expectedUnit !== undefined &&
        measure.unit !== undefined &&
        measure.unit !== expectedUnit
      ) {
        errors.push(
          familyFinding(
            "model.space",
            "range",
            at,
            measure.unit,
            `Expected unit ${expectedUnit}, received ${measure.unit}.`,
            `Supply a quantity in ${expectedUnit}.`,
          ),
        );
        return undefined;
      }
      return measure;
    } catch (error) {
      if (error instanceof MissingQuantityError) {
        errors.push(
          familyFinding(
            "model.space",
            "reference",
            at,
            error.dimension,
            `Unknown space quantity "${error.dimension}".`,
            `Declare "${error.dimension}" in the space draw or bindings.`,
          ),
        );
        return undefined;
      }
      if (error instanceof RangeError) {
        errors.push(
          familyFinding(
            "model.space",
            "range",
            at,
            null,
            error.message,
            "Correct the unit or arithmetic expression at this path.",
          ),
        );
        return undefined;
      }
      throw error;
    }
  }

  function resolvePayload<T>(
    payload: T,
    values: Readonly<Record<string, number>>,
    units: Readonly<Record<string, string>>,
    measures: Map<object, IModelMeasure>,
    basePath: Path,
    initialUnit?: string,
  ): T {
    const path: (string | number)[] = [...basePath];
    return visitNode(payload, initialUnit) as T;

    function visitNode(node: unknown, expectedUnit: string | undefined): unknown {
      if (node === null || typeof node !== "object") return node;
      if (ArrayBuffer.isView(node)) return node;
      if (Array.isArray(node)) {
        let out: unknown[] | undefined;
        for (let i: number = 0; i < node.length; ++i) {
          const item = node[i];
          path.push(i);
          const mapped = visitNode(item, expectedUnit);
          path.pop();
          if (out !== undefined) out[i] = mapped;
          else if (!Object.is(mapped, item)) {
            out = node.slice(0, i);
            out[i] = mapped;
          }
        }
        return out ?? node;
      }
      const record = node as Readonly<Record<string, unknown>>;
      if (isExpressionObject(record)) {
        const measured = evaluateExpressionAt(
          record as unknown as IAutoMovieModelDeclaration.IExpression<string>,
          values,
          units,
          expectedUnit,
          [...path],
          measures,
        );
        if (measured === undefined) {
          failedPrefixes.add(JSON.stringify(basePath));
          return node;
        }
        return measured.value;
      }
      // The receiver belongs to this layout. The filling owns its other expressions.
      if ("part" in record && record.slot && typeof record.slot === "object") {
        const slot = record.slot as IAutoMoviePartSlot;
        const bind = (demand: IAutoMoviePartSlot.IDemand, ...prefix: (string | number)[]) => {
          if (!demand.maxSize) return demand;
          path.push("slot", ...prefix, "demand", "maxSize");
          const maxSize = visitNode(demand.maxSize, "m");
          path.length -= 3 + prefix.length;
          return maxSize === demand.maxSize ? demand : { ...demand, maxSize };
        };
        const prior = slot.prior?.map((item, index) => {
          const demand = bind(item.demand, "prior", index);
          return demand === item.demand ? item : { ...item, demand };
        });
        const demand = slot.demand && bind(slot.demand);
        if (demand !== slot.demand || prior?.some((item, index) => item !== slot.prior?.[index]))
          return { ...record, slot: { ...slot, ...(prior && { prior }), ...(demand && { demand }) } };
      }
      // Keep other part payloads, compiler references, nested declarations and raw meshes opaque.
      if (
        "part" in record ||
        (record.type === "reference" && typeof record.target === "string") ||
        (record.type === "mesh" && record.mesh !== undefined && typeof record.mesh === "object") ||
        record.type === "space"
      ) {
        return node;
      }
      let out: Record<string, unknown> | undefined;
      const entries = Object.entries(record);
      for (let i: number = 0; i < entries.length; ++i) {
        const [key, value] = entries[i]!;
        if (
          key === "location" ||
          key === "seed" ||
          key === "choices" ||
          key === "couplings" ||
          key === "lightSets" ||
          key === "use"
        ) {
          if (out !== undefined) setOwnProperty(out, key, value);
          continue;
        }
        const childUnit = unitForField(key, record, expectedUnit);
        path.push(key);
        const mapped = visitNode(value, childUnit);
        path.pop();
        if (out !== undefined) setOwnProperty(out, key, mapped);
        else if (!Object.is(mapped, value)) {
          out = {};
          for (let j: number = 0; j < i; ++j) {
            const [pk, pv] = entries[j]!;
            setOwnProperty(out, pk, pv);
          }
          setOwnProperty(out, key, mapped);
        }
      }
      return out ?? node;
    }
  }
}

export namespace bindPartSpaceQuantities {
  /** Caller-owned pure-scale memo table transferred across incremental `previous` calls. */
  export interface IPureScaleCache {
    readonly spaces: ReadonlyMap<
      IAutoMoviePartSpace,
      ReadonlyMap<number, IAutoMoviePartSpace>
    >;
    readonly children: ReadonlyMap<
      IAutoMoviePartSpace.IChild,
      ReadonlyMap<number, IAutoMoviePartSpace.IChild>
    >;
  }

  export interface IOptions {
    readonly bindings?: Readonly<Record<string, number>>;
    readonly units?: Readonly<Record<string, string>>;
    readonly seed?: number;
    readonly scale?: number;
    readonly previous?: IPureScaleCache;
  }

  export interface IScope {
    readonly values: Readonly<Record<string, number>>;
    readonly units: Readonly<Record<string, string>>;
  }

  export interface IResult {
    readonly space: IAutoMoviePartSpace;
    readonly values: Readonly<Record<string, number>>;
    readonly units: Readonly<Record<string, string>>;
    readonly scopes: ReadonlyMap<string, IScope>;
    /** Effective positive uniform scale factor per visited space path (`JSON.stringify(spacePath)`) whose effective scale differs from `1`. */
    readonly scales: ReadonlyMap<string, number>;
    readonly failedPrefixes: ReadonlySet<string>;
    readonly errors: readonly Finding[];
    readonly warnings: readonly Finding[];
    readonly pureScaleCache: IPureScaleCache;
  }
}

class MissingQuantityError extends Error {
  public readonly dimension: string;
  public constructor(dimension: string) {
    super(`Missing bound quantity "${dimension}".`);
    this.dimension = dimension;
  }
}

function spaceTreeHasQuantitiesOrScale(
  space: IAutoMoviePartSpace,
  active: ReadonlySet<IAutoMoviePartSpace>,
  memo: Map<IAutoMoviePartSpace, boolean>,
): boolean {
  const cached = memo.get(space);
  if (cached !== undefined) return cached;
  if (active.has(space)) return false;
  const visiting = new Set<IAutoMoviePartSpace>(active);
  const evalNode = (node: IAutoMoviePartSpace): boolean => {
    const known = memo.get(node);
    if (known !== undefined) return known;
    if (visiting.has(node)) return false;
    if (
      node.draw !== undefined ||
      node.bindings !== undefined ||
      (node.values !== undefined && Object.keys(node.values).length > 0)
    ) {
      memo.set(node, true);
      return true;
    }
    visiting.add(node);
    let found: boolean = false;
    let sawCycle: boolean = false;
    for (const child of node.children ?? []) {
      if (
        hasInvalidScaleMark(child) ||
        child.scale !== undefined ||
        child.seed !== undefined ||
        child.values !== undefined ||
        child.bindings !== undefined
      ) {
        found = true;
        break;
      }
      if (visiting.has(child.space)) {
        sawCycle = true;
      } else if (evalNode(child.space)) {
        found = true;
        break;
      }
      if ("repeat" in child && child.repeat?.byKey) {
        for (const ov of Object.values(child.repeat.byKey)) {
          if (
            ov.seed !== undefined ||
            ov.values !== undefined ||
            ov.bindings !== undefined
          ) {
            found = true;
            break;
          }
          if (ov.space !== undefined) {
            if (visiting.has(ov.space)) sawCycle = true;
            else if (evalNode(ov.space)) {
              found = true;
              break;
            }
          }
        }
        if (found) break;
      }
    }
    visiting.delete(node);
    if (found || !sawCycle) memo.set(node, found);
    return found;
  };
  return evalNode(space);
}

function spaceTreeHasQuantities(
  space: IAutoMoviePartSpace,
  active: ReadonlySet<IAutoMoviePartSpace>,
  memo: Map<IAutoMoviePartSpace, boolean>,
): boolean {
  const cached = memo.get(space);
  if (cached !== undefined) return cached;
  if (active.has(space)) return false;
  const visiting = new Set<IAutoMoviePartSpace>(active);
  const evalNode = (node: IAutoMoviePartSpace): boolean => {
    const known = memo.get(node);
    if (known !== undefined) return known;
    if (visiting.has(node)) return false;
    if (
      node.draw !== undefined ||
      node.bindings !== undefined ||
      (node.values !== undefined && Object.keys(node.values).length > 0)
    ) {
      memo.set(node, true);
      return true;
    }
    visiting.add(node);
    let found: boolean = false;
    let sawCycle: boolean = false;
    for (const child of node.children ?? []) {
      if (
        child.seed !== undefined ||
        child.values !== undefined ||
        child.bindings !== undefined
      ) {
        found = true;
        break;
      }
      if (visiting.has(child.space)) {
        sawCycle = true;
      } else if (evalNode(child.space)) {
        found = true;
        break;
      }
      if ("repeat" in child && child.repeat?.byKey) {
        for (const ov of Object.values(child.repeat.byKey)) {
          if (
            ov.seed !== undefined ||
            ov.values !== undefined ||
            ov.bindings !== undefined
          ) {
            found = true;
            break;
          }
          if (ov.space !== undefined) {
            if (visiting.has(ov.space)) sawCycle = true;
            else if (evalNode(ov.space)) {
              found = true;
              break;
            }
          }
        }
        if (found) break;
      }
    }
    visiting.delete(node);
    if (found || !sawCycle) memo.set(node, found);
    return found;
  };
  return evalNode(space);
}

/** Whether a draw's dimensions depend on the stream seed rather than only on authored values. */
function drawDependsOnSeed(draw: unknown): boolean {
  if (draw === null || typeof draw !== "object") return false;
  const record = draw as {
    readonly seed?: unknown;
    readonly bands?: Readonly<Record<string, unknown>> | undefined;
    readonly choices?: Readonly<Record<string, unknown>> | undefined;
  };
  if (record.seed !== undefined) return false;
  if (record.bands !== undefined && Object.values(record.bands).some(bandDependsOnSeed))
    return true;
  if (record.choices === undefined) return false;
  for (const choice of Object.values(record.choices)) {
    if (choice === null || typeof choice !== "object") continue;
    const axis = choice as {
      readonly value?: unknown;
      readonly options?: Readonly<Record<string, unknown>> | undefined;
    };
    if (axis.value === undefined) return true;
    for (const option of Object.values(axis.options ?? {})) {
      if (option === null || typeof option !== "object") continue;
      const candidate = option as {
        readonly bands?: Readonly<Record<string, unknown>> | undefined;
        readonly choices?: Readonly<Record<string, unknown>> | undefined;
      };
      if (candidate.bands !== undefined && Object.values(candidate.bands).some(bandDependsOnSeed))
        return true;
      if (candidate.choices !== undefined && drawDependsOnSeed({ choices: candidate.choices }))
        return true;
    }
  }
  return false;
}

/** Whether a band, figure or value entry has a width that a seed draws from. */
function bandDependsOnSeed(entry: unknown): boolean {
  if (entry === null || typeof entry !== "object") return false;
  const record = entry as {
    readonly rows?: Readonly<Record<string, Readonly<Record<string, number>> | undefined>> | undefined;
    readonly dimension?: string | undefined;
    readonly least?: number | undefined;
    readonly most?: number | undefined;
    readonly minimum?: unknown;
    readonly maximum?: unknown;
  };
  if (record.rows !== undefined && record.dimension !== undefined) {
    let minimum: number = Infinity;
    let maximum: number = -Infinity;
    for (const row of Object.values(record.rows)) {
      const value = row?.[record.dimension];
      if (typeof value !== "number") continue;
      minimum = Math.min(minimum, value);
      maximum = Math.max(maximum, value);
    }
    return (record.least ?? minimum) !== (record.most ?? maximum);
  }
  if ("minimum" in record) {
    if (typeof record.minimum === "number" && typeof record.maximum === "number")
      return record.minimum !== record.maximum;
    return true;
  }
  return false;
}

function spaceTreeHasRandomDraw(
  space: IAutoMoviePartSpace,
  active: ReadonlySet<IAutoMoviePartSpace>,
  memo: Map<IAutoMoviePartSpace, boolean>,
): boolean {
  const cached = memo.get(space);
  if (cached !== undefined) return cached;
  if (active.has(space)) return false;
  const visiting = new Set<IAutoMoviePartSpace>(active);
  const evalNode = (node: IAutoMoviePartSpace): boolean => {
    const known = memo.get(node);
    if (known !== undefined) return known;
    if (visiting.has(node)) return false;
    if (drawDependsOnSeed(node.draw)) {
      memo.set(node, true);
      return true;
    }
    if (!node.children?.length) {
      memo.set(node, false);
      return false;
    }
    visiting.add(node);
    let found: boolean = false;
    let sawCycle: boolean = false;
    for (const child of node.children) {
      // A nested replacement can introduce the only draw in the subtree.
      // Counts bound by an enclosing draw may not be concrete yet.
      const overrides = child.repeat?.byKey;
      if (overrides) {
        const live = child.repeat?.keys && new Set(child.repeat.keys);
        for (const [key, member] of Object.entries(overrides)) {
          if (!member.space || (live && !live.has(key))) continue;
          if (visiting.has(member.space)) sawCycle = true;
          else if (evalNode(member.space)) {
            found = true;
            break;
          }
        }
        if (found) break;
      }
      if (visiting.has(child.space)) {
        sawCycle = true;
      } else if (evalNode(child.space)) {
        found = true;
        break;
      }
    }
    visiting.delete(node);
    if (found || !sawCycle) memo.set(node, found);
    return found;
  };
  return evalNode(space);
}

function childStreamSeed(parentSeed: number, childName: string): number {
  return deriveNumericSeed(parentSeed, "space", childName);
}

function isExpressionObject(record: Readonly<Record<string, unknown>>): boolean {
  if (typeof record.dimension === "string") return true;
  if (typeof record.operator === "string" && "left" in record && "right" in record) return true;
  return record.function === "ordered" || (typeof record.function === "string" && "of" in record);
}

const METRE_FIELDS: ReadonlySet<string> = new Set([
  "xyz",
  "offset",
  "position",
  "rest",
  "at",
  "width",
  "height",
  "depth",
  "radius",
  "chord",
  "stepX",
  "stepZ",
  "length",
  "spacing",
  "gap",
  "clearance",
  "margin",
  "thickness",
  "wallThickness",
  "slabThickness",
  "headroom",
  "landing",
  "tolerance",
  "elevation",
  "amplitude",
  "mean",
  "originHeight",
  "maximumRiser",
  "x",
  "y",
  "z",
]);

const DEGREE_FIELDS: ReadonlySet<string> = new Set([
  "degrees",
  "heading",
  "facingDeg",
  "yaw",
  "pitch",
  "roll",
  "angle",
  "stepAngle",
]);

const PLAIN_FIELDS: ReadonlySet<string> = new Set([
  "xyzw",
  "turn",
  "rotation",
  "out",
  "slopeX",
  "slopeZ",
  "count",
  "rows",
  "columns",
]);

function unitForField(
  key: string,
  parent: Readonly<Record<string, unknown>>,
  inheritedUnit: string | undefined,
): string | undefined {
  if (key === "along") {
    // Facing frame `along` is a unitless direction vector; opening/relation `along` is a metre span.
    return parent.type === "facing" ? "" : undefined;
  }
  if ((key === "x" || key === "y" || key === "z" || key === "w") && "w" in parent) {
    // Quaternion `{ x, y, z, w }` components are dimensionless.
    return "";
  }
  if (METRE_FIELDS.has(key)) return "m";
  if (DEGREE_FIELDS.has(key)) return "degrees";
  if (PLAIN_FIELDS.has(key)) return "";
  return inheritedUnit;
}
