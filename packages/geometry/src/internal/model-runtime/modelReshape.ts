import type {
  IAutoMovieCompiledModel,
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
  IAutoMovieModelPart,
  IAutoMovieModelPlace,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { overflowsBinary64 } from "../binary64/overflowsBinary64";
import { inverseScaleDirection } from "../mesh-building/inverseScaleDirection";
import { resolveMeshPhysicalVertices } from "../mesh-topology/physicalMeshPartition";
import { compose } from "../rigid-transforms/transform/compose";
import { identity } from "../rigid-transforms/transform/identity";
import { rotateVector } from "../rotation/quaternion";
import { add, normalize } from "../vectors/vector3";
import { invertFrame } from "./invertFrame";
import { prepareMorphSite } from "./prepareMorphSite";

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
  const sites = later.map((shape, k) =>
    shape.affordances.map((site, i) =>
      prepareMorphSite(shapes[k]!.affordances[i]!, site, MEASURES),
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
      const affordances = sites[leg]!.map((read) => read(share));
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
    const base = part.transform ?? identity();
    const own = invertFrame(base);
    const source = correspondence(mesh);
    const reflected = handedness(base.scale);
    const targets = stages.map((stage, k): IAutoMovieMeshMorphTarget => {
      const next = stage.geometry.type === "mesh" ? stage.geometry.mesh : null;
      if (!next || next.positions.length !== mesh.positions.length || !next.normals !== !mesh.normals ||
        next.indices?.length !== mesh.indices?.length || next.indices?.some((
          index,
          i,
        ) => index !== mesh.indices![i]))
        throw new RangeError(`Part ${part.id} has other vertices in ${shapes[k + 1]!.id}`);
      if (next.normals && next.normals.length !== mesh.normals!.length)
        throw new RangeError(`Part ${part.id} has other normals in ${shapes[k + 1]!.id}`);
      const correspondenceAtStage = correspondence(next);
      if (source || correspondenceAtStage)
        for (let i = 0; i < mesh.positions.length / 3; ++i)
          if (source?.[i] !== correspondenceAtStage?.[i])
            throw new RangeError(`Part ${part.id} has other physical vertices in ${shapes[k + 1]!.id}`);
      const target = stage.transform ?? identity();
      if (handedness(target.scale) !== reflected)
        throw new RangeError(`Part ${part.id} changes winding in ${shapes[k + 1]!.id}`);
      const local = compose(own, target);
      return {
        name: `reshape:${k + 1}`,
        positions: deltas(next.positions, mesh.positions, local, base.scale, true),
        normals: next.normals && mesh.normals ? deltas(next.normals, mesh.normals, local, base.scale, false) : null,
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

/** A source table can be reordered without changing its domain and point identities. */
function correspondence(mesh: IAutoMovieMesh): (string | undefined)[] | undefined {
  if (!mesh.physicalVertices) return undefined;
  const { vertices, labels } = resolveMeshPhysicalVertices(mesh);
  return Array.from(vertices, (index, row) =>
    mesh.physicalVertices!.vertices[row] === null ? undefined : labels[index]);
}

function handedness({ x, y, z }: IAutoMovieVector3): number {
  if (!x || !y || !z) throw new RangeError("A morph frame must have nonzero scale");
  return Math.sign(x) * Math.sign(y) * Math.sign(z);
}

/** Transport positions by the relative linear map and normals by its inverse transpose. */
function deltas(
  to: ArrayLike<number>,
  from: ArrayLike<number>,
  frame: IAutoMovieTransform,
  base: IAutoMovieVector3,
  move: boolean,
): number[] {
  const result = new Array<number>(to.length);
  const target = frame.scale;
  const rigid = base.x === 1 && base.y === 1 && base.z === 1 &&
    target.x === 1 && target.y === 1 && target.z === 1;
  for (let i = 0; i < to.length; i += 3) {
    const source = { x: to[i]!, y: to[i + 1]!, z: to[i + 2]! };
    let p: IAutoMovieVector3;
    if (move) {
      const translated = add(rotateVector(frame.rotation, {
        x: source.x * target.x, y: source.y * target.y, z: source.z * target.z,
      }), frame.translation);
      p = { x: translated.x / base.x, y: translated.y / base.y, z: translated.z / base.z };
    } else if (rigid || (source.x === 0 && source.y === 0 && source.z === 0)) {
      p = rotateVector(frame.rotation, source);
    } else {
      const local = rotateVector(frame.rotation, inverseScaleDirection(source, target));
      p = normalize({ x: local.x * base.x, y: local.y * base.y, z: local.z * base.z });
    }
    result[i] = p.x - from[i]!;
    result[i + 1] = p.y - from[i + 1]!;
    result[i + 2] = p.z - from[i + 2]!;
    // The difference of two finite endpoints can overflow.
    if (overflowsBinary64(result[i]!) || overflowsBinary64(result[i + 1]!) ||
        overflowsBinary64(result[i + 2]!))
      throw new RangeError("A morph target displacement exceeds binary64");
  }
  return result;
}
