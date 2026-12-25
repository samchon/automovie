import type {
  IAutoMovieCompiledModel,
  IAutoMovieMeshMorphTarget,
  IAutoMovieModelPart,
  IAutoMovieModelPlace,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { compose } from "../rigid-transforms/transform/compose";
import { identity } from "../rigid-transforms/transform/identity";
import { of } from "../rigid-transforms/transform/of";
import { prepareSlerp, rotateVector } from "../rotation/quaternion";
import { add } from "../vectors/vector3";
import { invertFrame } from "./invertFrame";

/** The measures of a site that change with the thing's dimensions. */
const MEASURES = [
  "aperture",
  "depth",
  "length",
  "width",
  "height",
  "radius",
] as const;

/**
 * Lay the later shapes of one thing on the parts of its first, as glTF 2.0 morph targets with relative deltas.
 *
 * `at` takes a place along the shapes: 0 is the first, 1 the second, 1.5 midway from the second to the third. The
 * weights are in the order of the added targets, which come after any target the first shape's mesh already has.
 *
 * @reference [glTF 2.0 Specification](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html): morph targets
 */
export function modelReshape(shapes: readonly IAutoMovieCompiledModel[]): {
  parts: IAutoMovieModelPart[];
  at(place: number): { weights: number[]; affordances: IAutoMovieModelPlace[] };
} {
  const [first, ...later] = shapes;
  if (!first || !later.length)
    throw new RangeError("A reshaped model needs a later shape");
  for (const shape of later) {
    const mass = first.properties?.mass ?? 0;
    // Each mass is a sum over the parts, rounded once per part.
    if (
      Math.abs((shape.properties?.mass ?? 0) - mass) >
      8 * Number.EPSILON * mass * first.parts.length
    )
      throw new RangeError(`${shape.id} weighs other than ${first.id}`);
    if (
      !same(shape.parts, first.parts) ||
      !same(shape.affordances, first.affordances)
    )
      throw new RangeError(`${shape.id} has other parts or sites than ${first.id}`);
  }
  const parts = first.parts.map((part, i) =>
    morph(
      part,
      later.map((shape) => shape.parts[i]!),
    ),
  );
  const turns = shapes.slice(1).map((shape, k) =>
    shape.affordances.map((site, i) =>
      prepareSlerp(
        shapes[k]!.affordances[i]!.frame.rotation,
        site.frame.rotation,
      ),
    ),
  );
  return {
    parts,
    at(place) {
      if (place < 0 || place > later.length)
        throw new RangeError("No shape at this place");
      const leg = Math.min(Math.floor(place), later.length - 1);
      const share = place - leg;
      const weights = later.map((_, k) =>
        k === leg ? share : k === leg - 1 ? 1 - share : 0,
      );
      const affordances = shapes[leg]!.affordances.map(
        (site, i): IAutoMovieModelPlace => {
          const next = shapes[leg + 1]!.affordances[i]!;
          const mix = (a: number, b: number): number => a * (1 - share) + b * share;
          const { translation: a } = site.frame;
          const { translation: b } = next.frame;
          const result: IAutoMovieModelPlace = {
            ...site,
            frame: of(
              { x: mix(a.x, b.x), y: mix(a.y, b.y), z: mix(a.z, b.z) },
              turns[leg]![i]!(share),
            ),
          };
          for (const key of MEASURES) {
            const from = site[key];
            const to = next[key];
            if (from !== undefined && to !== undefined)
              result[key] = mix(from, to);
          }
          return result;
        },
      );
      return { weights, affordances };
    },
  };

  function same(
    a: readonly { id: string }[],
    b: readonly { id: string }[],
  ): boolean {
    return a.length === b.length && a.every(({ id }, i) => id === b[i]!.id);
  }

  function morph(
    part: IAutoMovieModelPart,
    stages: readonly IAutoMovieModelPart[],
  ): IAutoMovieModelPart {
    const { geometry } = part;
    if (geometry.type !== "mesh") {
      if (stages.every((stage) => JSON.stringify([stage.geometry, stage.transform]) ===
        JSON.stringify([geometry, part.transform]))) return part;
      throw new RangeError(
        `Reshaped part ${part.id} needs a shape made of vertices, such as a tube or a loft`,
      );
    }
    const { mesh } = geometry;
    const own = invertFrame(part.transform ?? identity());
    const targets = stages.map((stage, k): IAutoMovieMeshMorphTarget => {
      const next = stage.geometry.type === "mesh" ? stage.geometry.mesh : null;
      if (!next || next.positions.length !== mesh.positions.length || !next.normals !== !mesh.normals ||
        next.indices?.length !== mesh.indices?.length || next.indices?.some((
          index,
          i,
        ) => index !== mesh.indices![i]))
        throw new RangeError(`Part ${part.id} has other vertices in ${shapes[k + 1]!.id}`);
      const local = compose(own, stage.transform ?? identity());
      return {
        name: `reshape:${k + 1}`,
        positions: deltas(next.positions, mesh.positions, local, true),
        normals: next.normals && mesh.normals ? deltas(next.normals, mesh.normals, local, false) : null,
      };
    });
    return {
      ...part,
      geometry: {
        ...geometry,
        mesh: { ...mesh, targets: [...mesh.targets ?? [], ...targets] },
      },
    };
  }
}

/** The way from each vertex of the first shape to the same vertex of a later one, in the first one's frame. */
function deltas(
  to: ArrayLike<number>,
  from: ArrayLike<number>,
  frame: IAutoMovieTransform,
  move: boolean,
): number[] {
  const result: number[] = [];
  for (let i: number = 0; i < to.length; i += 3) {
    let p: IAutoMovieVector3 = rotateVector(frame.rotation, {
      x: to[i]!,
      y: to[i + 1]!,
      z: to[i + 2]!,
    });
    if (move) p = add(p, frame.translation);
    result.push(p.x - from[i]!, p.y - from[i + 1]!, p.z - from[i + 2]!);
  }
  return result;
}
