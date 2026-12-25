import type {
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
    const site: IAutoMovieModelPlace = affordances[index]!;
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

/**
 * Points whose convex hull is the face of a site.
 *
 * A round site takes the corners that a round part of its radius has
 * (`roundSegments`), so a site and a bar of one radius have one outline. The sides
 * between them lie at most `DRAWN_DEVIATION` within the circle. The radius beside a
 * length is that of a bar, and that of an endless joint its arm, so neither is a face.
 */
function corners(site: IAutoMovieModelPlace): readonly IAutoMovieVector3[] {
  const place = preparePoint({
    position: site.frame.translation,
    rotation: site.frame.rotation,
  });
  const outline = site.extent ?? site.outline;
  if (outline?.length) return outline.map(place);
  const { radius, width, length, depth } = site;
  if (radius && !(width ?? length ?? depth) && !site.kind)
    return circleDirections(roundSegments(radius, 360)).slice(1)
      .map(([x, z]) => place({ x: radius * x, y: 0, z: radius * z }));
  const x: number = (width ?? length ?? 0) / 2;
  const z: number = (depth ?? 0) / 2;
  const across: readonly number[] = x ? [-x, x] : [0];
  const along: readonly number[] = z ? [-z, z] : [0];
  return across.flatMap((a) => along.map((b) => place({ x: a, y: 0, z: b })));
}
