import type {
  IAutoMovieProjectSoftClothSelfContact as Cloth,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { AutoMovieEngineFilmTolerance } from "../../constants/AutoMovieEngineFilmTolerance";
import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";
import { AutoMovieEngineVector3 as V } from "../../math/AutoMovieEngineVector3";

/**
 * Prepare swept face and edge bounds and mass-weighted contact stencils over
 * admitted indexed features.
 *
 * Bridson, Fedkiw and Anderson (2002), sections 6 and 7.1, describes the
 * refitted hierarchy and contact weights. A separating plane bounds the next
 * advance, as in FCL ae86ecde, conservative advancement (BSD-3-Clause).
 */
export function prepareIndexedClothSelfContact({
  count,
  triangles,
  edges,
  thickness,
  friction,
}: IIndexedContact): () => ProjectClothContact {
  const points: Feature[] = Array.from(
    { length: count },
    (_: unknown, index: number): Feature => [index],
  );
  const gap: number = 2 * thickness;
  const tolerance: number = AutoMovieEngineFilmTolerance.REFINEMENT;
  const prepareFaces: ReturnType<typeof prepareSweptTree> =
    prepareSweptTree(triangles, gap);
  const prepareEdges: ReturnType<typeof prepareSweptTree> =
    prepareSweptTree(edges, gap);

  function preparePass(): ProjectClothContact {
    const refitFaces: RefitSweptTree = prepareFaces();
    const refitEdges: RefitSweptTree = prepareEdges();
    return (moment: Moment): Cloth.IResult =>
      projectPass(moment, refitFaces, refitEdges);
  }

  function projectPass(
    moment: Moment,
    refitFaces: RefitSweptTree,
    refitEdges: RefitSweptTree,
  ): Cloth.IResult {
    const queryFaces: SweptQuery = refitFaces(moment);
    const queryEdges: SweptQuery = refitEdges(moment);
    const result: Cloth.IResult = { faces: 0, edges: 0, swept: 0 };

    function project(ids: Stencil, split: 1 | 2): void {
      const { position, predicted, inverseMass }: Moment = moment;
      if (ids.every((id: number): boolean => inverseMass[id] === 0)) return;
      const start: Vector[] = ids.map((id: number): Vector =>
        read(position, id),
      );
      const delta: Vector[] = ids.map((id: number, at: number): Vector =>
        V.subtract(read(predicted, id), start[at]!),
      );
      let time: number = 0;
      for (;;) {
        const a: Vector = V.addScaled(start[0]!, delta[0]!, time);
        const b: Vector = V.addScaled(start[1]!, delta[1]!, time);
        const c: Vector = V.addScaled(start[2]!, delta[2]!, time);
        const d: Vector = V.addScaled(start[3]!, delta[3]!, time);
        const weights: Stencil =
          split === 1 ? faceWeights(a, b, c, d) : edgeWeights(a, b, c, d);
        const separation: Vector = weighted([a, b, c, d], weights);
        const distance: number = V.length(separation);
        const relative: Vector = weighted(delta, weights);
        const normal: Vector =
          distance > 0
            ? V.scale(separation, 1 / distance)
            : coincidentNormal(a, b, c, d, split, relative);
        if (distance - gap > tolerance) {
          let closing: number = 0;
          for (let i: number = 0; i < split; ++i)
            for (let j: number = split; j < 4; ++j)
              closing = Math.max(
                closing,
                V.dot(normal, V.subtract(delta[j]!, delta[i]!)),
              );
          if (closing === 0) return;
          const next: number = time + (distance - gap) / closing;
          if (next > 1) return;
          if (next > time) {
            time = next;
            continue;
          }
        }
        const approach: number = V.dot(relative, normal);
        const remaining: number = 1 - time;
        const push: number = gap - distance - remaining * approach;
        if (push <= 0) return;
        const mass: number = ids.reduce(
          (sum: number, id: number, at: number): number =>
            sum + inverseMass[id]! * weights[at]! ** 2,
          0,
        );
        if (mass === 0) return;

        const slide: Vector = V.scale(
          V.addScaled(relative, normal, -approach),
          remaining,
        );
        const length: number = V.length(slide);
        const correction: Vector = V.addScaled(
          V.scale(normal, push),
          slide,
          length > 0 ? -Math.min(1, (friction * push) / length) : 0,
        );
        ids.forEach((id: number, at: number): void => {
          const scale: number = (inverseMass[id]! * weights[at]!) / mass;
          const base: number = 3 * id;
          predicted[base] += scale * correction.x;
          predicted[base + 1] += scale * correction.y;
          predicted[base + 2] += scale * correction.z;
        });
        if (split === 1) ++result.faces;
        else ++result.edges;
        if (time > 0 && time < 1) ++result.swept;
        return;
      }
    }

    for (let point: number = 0; point < count; ++point)
      queryFaces(points[point]!, 0, (slot: number): void => {
        const face: [number, number, number] = triangles[slot]!;
        if (!face.includes(point)) project([point, ...face], 1);
      });
    for (let at: number = 0; at + 1 < edges.length; ++at) {
      const edge: [number, number] = edges[at]!;
      queryEdges(edge, at + 1, (slot: number): void => {
        const other: [number, number] = edges[slot]!;
        if (!edge.includes(other[0]) && !edge.includes(other[1]))
          project([...edge, ...other], 2);
      });
    }
    return result;
  }

  return (): ProjectClothContact => {
    let project: ProjectClothContact | undefined;
    let active: boolean = false;
    return (moment: Moment): Cloth.IResult => {
      // Each run owns its buffers. A nested read needs its own live bounds.
      if (active) return preparePass()(moment);
      project ??= preparePass();
      active = true;
      try {
        return project(moment);
      } finally {
        active = false;
      }
    };
  };
}

type Feature = readonly number[];
type Moment = Pick<Cloth.IProps, "position" | "predicted" | "inverseMass">;

type ProjectClothContact = (moment: Moment) => Cloth.IResult;

type Stencil = readonly [number, number, number, number];

interface IIndexedContact {
  count: number;
  triangles: readonly [number, number, number][];
  edges: readonly [number, number][];
  thickness: number;
  friction: number;
}

type RefitSweptTree = (moment: Moment) => SweptQuery;

type SweptQuery = (
  feature: Feature,
  firstSlot: number,
  visit: (slot: number) => void,
) => void;

/**
 * Refit fixed storage at the start of each projection pass.
 *
 * FCL ae86ecde, `BVHModel::refitTree_bottomup` (BSD-3-Clause). The leaf
 * bounds snapshot the pass start, while the query box follows corrections.
 */
function prepareSweptTree(
  features: readonly Feature[],
  gap: number,
): () => RefitSweptTree {
  const leaves: number = 2 ** Math.ceil(Math.log2(features.length));
  return (): RefitSweptTree => {
    const bounds: Float64Array<ArrayBuffer> = new Float64Array(12 * leaves);
    const candidate: Float64Array<ArrayBuffer> = new Float64Array(6);
    function overlaps(node: number): boolean {
      const base: number = 6 * node;
      for (let axis: number = 0; axis < 3; ++axis)
        if (
          candidate[axis]! > bounds[base + 3 + axis]! + gap ||
          bounds[base + axis]! > candidate[3 + axis]! + gap
        )
          return false;
      return true;
    }
    // Track the ordinal only in the subtree that straddles the first slot.
    // Read each admitted subtree left-to-right with the ordinary traversal.
    function searchFrom(
      node: number,
      span: number,
      first: number,
      search: (node: number) => void,
    ): void {
      if (!overlaps(node)) return;
      const half: number = span / 2;
      const right: number = 2 * node + 1;
      if (first < half) {
        searchFrom(2 * node, half, first, search);
        search(right);
      } else if (first === half) search(right);
      else searchFrom(right, half, first - half, search);
    }

    return (moment: Moment): SweptQuery => {
      for (let slot: number = 0; slot < leaves; ++slot)
        readBounds(features[slot] ?? [], moment, bounds, 6 * (leaves + slot));
      for (let node: number = leaves - 1; node > 0; --node) {
        const base: number = 6 * node;
        for (let axis: number = 0; axis < 3; ++axis) {
          bounds[base + axis] = Math.min(
            bounds[2 * base + axis]!,
            bounds[2 * base + 6 + axis]!,
          );
          bounds[base + 3 + axis] = Math.max(
            bounds[2 * base + 3 + axis]!,
            bounds[2 * base + 9 + axis]!,
          );
        }
      }

      return (
        feature: Feature,
        firstSlot: number,
        visit: (slot: number) => void,
      ): void => {
        readBounds(feature, moment, candidate, 0);
        function search(node: number): void {
          if (!overlaps(node)) return;
          if (node >= leaves) {
            const slot: number = node - leaves;
            if (slot < features.length) visit(slot);
          } else {
            search(2 * node);
            search(2 * node + 1);
          }
        }
        if (firstSlot === 0) search(1);
        else searchFrom(1, leaves, firstSlot, search);
      };
    };
  };
}

function readBounds(
  feature: Feature,
  { position, predicted }: Moment,
  bounds: Float64Array<ArrayBufferLike>,
  base: number,
): void {
  for (let axis: number = 0; axis < 3; ++axis) {
    let low: number = Infinity;
    let high: number = -Infinity;
    for (const particle of feature) {
      const at: number = 3 * particle + axis;
      low = Math.min(low, position[at]!, predicted[at]!);
      high = Math.max(high, position[at]!, predicted[at]!);
    }
    bounds[base + axis] = low;
    bounds[base + 3 + axis] = high;
  }
}

function read(values: Float64Array<ArrayBufferLike>, id: number): Vector {
  return { x: values[3 * id]!, y: values[3 * id + 1]!, z: values[3 * id + 2]! };
}

function weighted(points: readonly Vector[], weights: Stencil): Vector {
  let sum: Vector = { x: 0, y: 0, z: 0 };
  for (let i: number = 1; i < points.length; ++i)
    sum = V.addScaled(sum, V.subtract(points[i]!, points[0]!), weights[i]!);
  return sum;
}

function coincidentNormal(
  a: Vector,
  b: Vector,
  c: Vector,
  d: Vector,
  split: 1 | 2,
  relative: Vector,
): Vector {
  const speed: number = V.length(relative);
  if (speed > 0) return V.scale(relative, -1 / speed);
  const direction: Vector =
    split === 1
      ? V.cross(V.subtract(c, b), V.subtract(d, b))
      : V.cross(V.subtract(b, a), V.subtract(d, c));
  const length: number = V.length(direction);
  return length > 0 ? V.scale(direction, 1 / length) : { x: 1, y: 0, z: 0 };
}

function fraction(a: Vector, b: Vector, p: Vector): number {
  const axis: Vector = V.subtract(b, a);
  const norm: number = V.dot(axis, axis);
  return norm > 0
    ? Math.max(0, Math.min(1, V.dot(axis, V.subtract(p, a)) / norm))
    : 0;
}

function edgeWeights(a: Vector, b: Vector, c: Vector, d: Vector): Stencil {
  const pair: ReturnType<typeof AutoMovieEngineMath.closestPointsBetweenSegments> =
    AutoMovieEngineMath.closestPointsBetweenSegments(a, b, c, d);
  const s: number = fraction(a, b, pair.pointA);
  const t: number = fraction(c, d, pair.pointB);
  return [1 - s, s, t - 1, -t];
}

function faceWeights(p: Vector, a: Vector, b: Vector, c: Vector): Stencil {
  const ab: Vector = V.subtract(b, a);
  const ac: Vector = V.subtract(c, a);
  const ap: Vector = V.subtract(p, a);
  const normal: Vector = V.cross(ab, ac);
  const norm: number = V.dot(normal, normal);
  if (norm > 0) {
    const s: number = V.dot(V.cross(ap, ac), normal) / norm;
    const t: number = V.dot(V.cross(ab, ap), normal) / norm;
    if (s >= 0 && t >= 0 && s + t <= 1) return [1, s + t - 1, -s, -t];
  }
  const corners: Vector[] = [a, b, c];
  let nearest: number = Infinity;
  let weights: [number, number, number, number] = [1, -1, 0, 0];
  for (let i: number = 0; i < 3; ++i) {
    const j: number = (i + 1) % 3;
    const t: number = fraction(corners[i]!, corners[j]!, p);
    const point: Vector = V.addScaled(
      corners[i]!,
      V.subtract(corners[j]!, corners[i]!),
      t,
    );
    const distance: number = V.length(V.subtract(p, point));
    if (distance < nearest) {
      nearest = distance;
      weights = [1, 0, 0, 0];
      weights[i + 1] = t - 1;
      weights[j + 1] = -t;
    }
  }
  return weights;
}
