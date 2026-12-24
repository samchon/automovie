import type {
  IAutoMovieAffordance,
  IAutoMovieModelRelation,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IModelRecord } from "../model-runtime/IModelRecord";
import { modelSolidCore } from "../model-runtime/modelSolidCore";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { axis } from "../rigid-transforms/transform/axis";
import { prepareSeparationFace } from "../shape-separation/prepareSeparationFace";
import type { IRelationBody } from "./IRelationBody";
import type { IRelationThing } from "./IRelationThing";
import { partSolids } from "./partSolids";
import { relationEnd } from "./relationEnd";
import { solidCore } from "./solidCore";

/** Find the solids of a named part, its end, or the face of a named site, at rest. */
export function relationThing(
  record: IModelRecord,
  thing: IAutoMovieModelRelation.Thing,
): IRelationThing {
  const { parts, affordances } = record.model;
  if (typeof thing === "object" && "part" in thing)
    return relationEnd(relationThing(record, thing.part), thing.end);
  if (typeof thing === "object") {
    const index: number = affordances.findIndex(
      (item) => item.id === thing.site,
    );
    if (index < 0)
      throw new RangeError(`A relation names a missing site ${thing.site}`);
    const site: IAutoMovieAffordance = affordances[index]!;
    const points: readonly IAutoMovieVector3[] = corners(site);
    return {
      name: thing.site,
      bodies: [
        {
          carrier: { type: "site", index, rest: site },
          joints: chain(
            record.joints.some((joint) => joint.id === site.id)
              ? site.id
              : site.rides,
          ),
          points,
          radius: 0,
          core: () => prepareSeparationFace(points, axis(site.frame, "y"), 0),
        },
      ],
    };
  }
  if (record.model.spans.some((line) => line.id === thing))
    throw new RangeError(`A relation names the line ${thing}, which has no solid`);
  const ids: Set<string> = new Set(
    record.features.filter(({ source }) => source.path[0] === thing).map(
      (row) => row.partId,
    ),
  );
  const bodies: IRelationBody[] = [];
  for (const [index, part] of parts.entries()) {
    if (!ids.has(part.id)) continue;
    const joints: readonly string[] = chain(record.links[part.id]);
    for (const shape of partSolids(part, record.solids)) {
      const { points, radius } = modelSolidCore(shape);
      bodies.push({ carrier: { type: "part", index, rest: part }, joints, points, radius, core: () => solidCore(shape) });
    }
  }
  if (!bodies.length)
    throw new RangeError(`A relation names a missing part ${thing}`);
  return { name: thing, bodies };

  function chain(joint: string | undefined): readonly string[] {
    const steps: string[] = [];
    for (let id: string | null = joint ?? null; id !== null;) {
      steps.unshift(id);
      id = record.joints.find((item) => item.id === id)?.parent ?? null;
    }
    return steps;
  }
}

function corners(site: IAutoMovieAffordance): readonly IAutoMovieVector3[] {
  const place = preparePoint({
    position: site.frame.translation,
    rotation: site.frame.rotation,
  });
  const outline = site.extent ?? site.outline;
  if (outline?.length) return outline.map(place);
  const x: number = (site.width ?? site.length ?? 0) / 2;
  const z: number = (site.depth ?? 0) / 2;
  const across: readonly number[] = x ? [-x, x] : [0];
  const along: readonly number[] = z ? [-z, z] : [0];
  return across.flatMap((a) => along.map((b) => place({ x: a, y: 0, z: b })));
}
