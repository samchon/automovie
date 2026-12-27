import type {
  IAutoMovieModelPart,
  IAutoMovieModelPlace,
  IAutoMovieModelRelation,
  IAutoMovieVector3,
} from "@automovie/interface";

import { roundSegments } from "../model-form/roundSegments";
import type { IModelRecord } from "../model-runtime/IModelRecord";
import { modelSolidCore } from "../model-runtime/modelSolidCore";
import { circleDirections } from "../primitive-meshing/circleDirections";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { axis } from "../rigid-transforms/transform/axis";
import { prepareSeparationCore } from "../shape-separation/prepareSeparationCore";
import { prepareSeparationFace } from "../shape-separation/prepareSeparationFace";
import type { IRelationBody } from "./IRelationBody";
import type { IRelationThing } from "./IRelationThing";
import { partSolids } from "./partSolids";
import { relationEnd } from "./relationEnd";

/**
 * Prepare an indexed resolver for a model's parts, ends and sites at rest.
 *
 * Indexes `features`, `parts`, `affordances`, `spans` and `joints` once per
 * call so resolving `N` named relation targets is O(N) instead of O(N^2).
 */
export function prepareRelationThings(
  record: IModelRecord,
): (thing: IAutoMovieModelRelation.Thing) => IRelationThing {
  const { parts, affordances, spans } = record.model;
  const affordanceIndex: Map<string, number> = new Map();
  for (let i: number = 0; i < affordances.length; ++i) {
    const id: string = affordances[i]!.id;
    if (!affordanceIndex.has(id)) affordanceIndex.set(id, i);
  }
  const spanIds: Set<string> = new Set(spans.map((line) => line.id));
  const jointParent: Map<string, string | null> = new Map();
  for (const joint of record.joints) jointParent.set(joint.id, joint.parent);
  const partEntriesByName: Map<
    string,
    { readonly part: IAutoMovieModelPart; readonly index: number }[]
  > = new Map();
  const partById: Map<
    string,
    { readonly part: IAutoMovieModelPart; readonly index: number }
  > = new Map();
  for (let i: number = 0; i < parts.length; ++i)
    partById.set(parts[i]!.id, { part: parts[i]!, index: i });
  const seenPartIdsByName: Map<string, Set<string>> = new Map();
  for (const { source, partId } of record.features) {
    const name: string = source.path[0]!;
    let seen: Set<string> | undefined = seenPartIdsByName.get(name);
    if (!seen) {
      seen = new Set();
      seenPartIdsByName.set(name, seen);
    }
    if (seen.has(partId)) continue;
    seen.add(partId);
    const entry = partById.get(partId);
    if (!entry) continue;
    let list = partEntriesByName.get(name);
    if (!list) {
      list = [];
      partEntriesByName.set(name, list);
    }
    list.push(entry);
  }
  // Preserve `parts` array order for multi-part named features.
  for (const list of partEntriesByName.values())
    if (list.length > 1) list.sort((a, b) => a.index - b.index);

  const chainCache: Map<string, readonly string[]> = new Map();
  const resolvedParts: Map<string, IRelationThing> = new Map();

  function chain(joint: string | undefined): readonly string[] {
    if (joint === undefined) return [];
    const cached: readonly string[] | undefined = chainCache.get(joint);
    if (cached) return cached;
    const steps: string[] = [];
    for (let id: string | null = joint; id !== null; ) {
      steps.unshift(id);
      id = jointParent.get(id) ?? null;
    }
    chainCache.set(joint, steps);
    return steps;
  }

  function resolve(thing: IAutoMovieModelRelation.Thing): IRelationThing {
    if (typeof thing === "object" && "part" in thing)
      return relationEnd(resolve(thing.part), thing.end);
    if (typeof thing === "object") {
      const index: number | undefined = affordanceIndex.get(thing.site);
      if (index === undefined)
        throw new RangeError(`A relation names a missing site ${thing.site}`);
      const site: IAutoMovieModelPlace = affordances[index]!;
      const points: readonly IAutoMovieVector3[] = corners(site);
      return {
        name: thing.site,
        bodies: [
          {
            carrier: { type: "site", index, rest: site },
            joints: chain(jointParent.has(site.id) ? site.id : site.rides),
            points,
            radius: 0,
            core: () => prepareSeparationFace(points, axis(site.frame, "y"), 0),
          },
        ],
      };
    }
    const cached: IRelationThing | undefined = resolvedParts.get(thing);
    if (cached) return cached;
    if (spanIds.has(thing))
      throw new RangeError(`A relation names the line ${thing}, which has no solid`);
    const entries = partEntriesByName.get(thing);
    const bodies: IRelationBody[] = [];
    if (entries) {
      for (const { part, index } of entries) {
        const joints: readonly string[] = chain(record.links[part.id]);
        for (const shape of partSolids(part, record.solids)) {
          const { points, radius } = modelSolidCore(shape);
          bodies.push({
            carrier: { type: "part", index, rest: part },
            joints,
            points,
            radius,
            core: () => prepareSeparationCore(shape),
          });
        }
      }
    }
    if (!bodies.length)
      throw new RangeError(`A relation names a missing part ${thing}`);
    const built: IRelationThing = { name: thing, bodies };
    resolvedParts.set(thing, built);
    return built;
  }

  return resolve;
}

/** Points whose convex hull is the face of a site. */
function corners(site: IAutoMovieModelPlace): readonly IAutoMovieVector3[] {
  const place = preparePoint({
    position: site.frame.translation,
    rotation: site.frame.rotation,
  });
  const outline = site.extent ?? site.outline;
  if (outline?.length) return outline.map(place);
  const { radius, width, length, depth } = site;
  if (radius && !(width ?? length ?? depth) && !site.kind)
    return circleDirections(roundSegments(radius, 360))
      .slice(1)
      .map(([x, z]) => place({ x: radius * x, y: 0, z: radius * z }));
  const x: number = (width ?? length ?? 0) / 2;
  const z: number = (depth ?? 0) / 2;
  const across: readonly number[] = x ? [-x, x] : [0];
  const along: readonly number[] = z ? [-z, z] : [0];
  return across.flatMap((a) => along.map((b) => place({ x: a, y: 0, z: b })));
}
