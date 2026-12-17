import type {
  IAutoMovieModelShapeSkin,
  IAutoMovieVector3,
} from "@automovie/interface";

import { normalsOf } from "../../mesh-building/normalsOf";
import { add } from "../../vectors/vector3/add";
import { addScaled } from "../../vectors/vector3/addScaled";
import { cross } from "../../vectors/vector3/cross";
import { distance } from "../../vectors/vector3/distance";
import { dot } from "../../vectors/vector3/dot";
import { length } from "../../vectors/vector3/length";
import { normalize } from "../../vectors/vector3/normalize";
import { subtract } from "../../vectors/vector3/subtract";
import { measureModelDome } from "../shapes/measureModelDome";
import type { IModelSkinMesh } from "./IModelSkinMesh";
import type { IModelSkinSection } from "./IModelSkinSection";

/**
 * Write one closed tube through oval sections, with outward triangles and
 * area-weighted normals.
 *
 * - A section lies square to its one run at an end and on the bisecting plane
 *   between two, as `sweep_polygon` of trimesh `b185452cfb`
 *   (`trimesh/creation.py`) lays its planes.
 * - There it is stretched across the bend, so that each run keeps its width, by
 *   the mitre of Clipper2 `4be4655694` (`clipper.offset.cpp`, `DoMiter`).
 * - `across` follows the model's X, crossed with the tube as `calc_edge_mat` of
 *   Blender `d34ae78609` (`MOD_skin.cc`) crosses its up axis. Only a tube
 *   exactly along X takes Z.
 * - A dome is the half-ellipsoid that `CapsuleGeometry` of three.js
 *   (`7817146e97`) samples at equal angles, with a depth of its own.
 * - A flat end has a rim of its own, so it shades sharp.
 *
 * @throws {Error} If a section or the sampling is invalid, two sections share a
 *   place or the tube bends farther than a mitre reaches.
 */
export function tubeModelSkin(
  mesh: IModelSkinMesh,
  tube: IAutoMovieModelShapeSkin.ITube,
  sections: readonly IModelSkinSection[],
): void {
  const { sides, latitudes = LATITUDES } = tube;
  const run: number = sections
    .slice(1)
    .reduce(
      (sum: number, { centre }, i: number): number =>
        sum + distance(sections[i]!.centre, centre),
      0,
    );
  const start: number = measureModelDome(tube.start, run);
  const end: number = measureModelDome(tube.end, run);
  if (!(Number.isInteger(sides) && sides >= 4 && sides % 4 === 0))
    throw new Error(`a skin has a multiple of four sides, not ${sides}`);
  if (!(Number.isInteger(latitudes) && latitudes >= 1))
    throw new Error(`a dome has whole steps, not ${latitudes}`);
  if (sections.length < 2)
    throw new Error("a skin tube runs through at least two sections");
  sections.forEach(admit);
  const last: number = sections.length - 1;
  const frames: readonly IFrame[] = sections.map((_, i: number) => frame(i));

  const base: number = mesh.positions.length / 3;
  const positions: number[] = [];
  const indices: number[] = [];
  const rings: number[][] = [];
  if (start > 0)
    for (let k: number = latitudes - 1; k >= 1; --k)
      rings.push(ring(0, k, -start));
  for (let i: number = 0; i <= last; ++i) rings.push(ring(i, 0, 0));
  if (end > 0)
    for (let k: number = 1; k < latitudes; ++k) rings.push(ring(last, k, end));
  for (let s: number = 0; s + 1 < rings.length; ++s)
    for (let j: number = 0; j < sides; ++j) {
      const [a, b] = [rings[s]!, rings[s + 1]!];
      const next: number = (j + 1) % sides;
      indices.push(a[j]!, a[next]!, b[j]!, a[next]!, b[next]!, b[j]!);
    }
  close(0, -start, rings[0]!);
  close(last, end, rings[rings.length - 1]!);

  for (const value of positions) mesh.positions.push(value);
  for (const value of normalsOf(positions, indices, []))
    mesh.normals.push(value);
  for (const index of indices) mesh.indices.push(base + index);

  /** Join an end's rim to the pole, `depth` beyond its section. */
  function close(i: number, depth: number, rim: readonly number[]): void {
    const edge: readonly number[] = depth === 0 ? ring(i, 0, 0) : rim;
    const pole: number = vertex(
      i,
      addScaled(sections[i]!.centre, frames[i]!.tangent, depth),
    );
    for (let j: number = 0; j < sides; ++j) {
      const next: number = (j + 1) % sides;
      if (i === 0) indices.push(pole, edge[next]!, edge[j]!);
      else indices.push(edge[j]!, edge[next]!, pole);
    }
  }

  /** A ring on a section, or on latitude `k` of a dome of signed `depth`. */
  function ring(i: number, k: number, depth: number): number[] {
    const { centre, across, along }: IModelSkinSection = sections[i]!;
    const at: IFrame = frames[i]!;
    const latitude: number = (k * Math.PI) / (2 * latitudes);
    const shrink: number = Math.cos(latitude);
    const middle: IAutoMovieVector3 = addScaled(
      centre,
      at.tangent,
      depth * Math.sin(latitude),
    );
    return Array.from({ length: sides }, (_: unknown, j: number): number => {
      const angle: number = (2 * Math.PI * j) / sides;
      const offset: IAutoMovieVector3 = addScaled(
        addScaled(ORIGIN, at.across, across * shrink * Math.cos(angle)),
        at.along,
        along * shrink * Math.sin(angle),
      );
      return vertex(
        i,
        addScaled(
          add(middle, offset),
          at.bend,
          at.stretch * dot(offset, at.bend),
        ),
      );
    });
  }

  function vertex(i: number, { x, y, z }: IAutoMovieVector3): number {
    positions.push(x, y, z);
    mesh.influences.push(sections[i]!.influences);
    return positions.length / 3 - 1;
  }

  function frame(i: number): IFrame {
    const { centre, normal }: IModelSkinSection = sections[i]!;
    const runs: IAutoMovieVector3[] = [];
    for (const [from, to] of [
      [sections[i - 1]?.centre, centre],
      [centre, sections[i + 1]?.centre],
    ]) {
      if (from === undefined || to === undefined) continue;
      const run: IAutoMovieVector3 = subtract(to, from);
      if (!(length(run) > 0))
        throw new Error("two neighbouring sections of a skin share a place");
      runs.push(normalize(run));
    }
    const [incoming, outgoing = incoming] = runs as [
      IAutoMovieVector3,
      IAutoMovieVector3?,
    ];
    if (normal !== undefined && !(length(normal) > 0))
      throw new Error("a section's normal needs a direction");
    const turn: number = dot(incoming, outgoing!);
    if (normal === undefined && !(turn > 2 / MITER_LIMIT ** 2 - 1))
      throw new Error(
        `a skin tube turns by ${(Math.acos(Math.max(-1, turn)) * 180) / Math.PI} degrees at one section, farther than a mitre reaches`,
      );
    const tangent: IAutoMovieVector3 = normalize(
      normal ?? add(incoming, outgoing!),
    );
    const side: IAutoMovieVector3 = cross(tangent, X);
    const along: IAutoMovieVector3 = normalize(
      length(side) > 0 ? side : cross(tangent, Z),
    );
    return {
      tangent,
      across: cross(along, tangent),
      along,
      bend: normalize(subtract(outgoing!, incoming)),
      // The corner lies at the offset over the cosine of half the turn.
      stretch: normal === undefined ? 1 / dot(incoming, tangent) - 1 : 0,
    };
  }
}

/** A section's axes. */
interface IFrame {
  /** Along the tube. */
  readonly tangent: IAutoMovieVector3;

  /** Along the semi-axis `across`. */
  readonly across: IAutoMovieVector3;

  /** Along the semi-axis `along`. */
  readonly along: IAutoMovieVector3;

  /** Across the bend, in its plane; zero on a straight run. */
  readonly bend: IAutoMovieVector3;

  /** How much farther out a point lies along `bend`, as a share. */
  readonly stretch: number;
}

/** Refuse a section without an area or with weights that do not sum to one. */
function admit({ across, along, influences }: IModelSkinSection): void {
  if (!(across > 0 && along > 0 && Number.isFinite(across + along)))
    throw new Error(`a section of its skin is ${across} m by ${along} m`);
  const sum: number = influences.reduce(
    (total: number, { weight }): number => total + weight,
    0,
  );
  if (
    influences.length > 4 ||
    influences.some(({ weight }): boolean => !(weight >= 0)) ||
    !(Math.abs(sum - 1) <= WEIGHT_TOLERANCE)
  )
    throw new Error(
      `a section follows ${influences.length} parts with weights that sum to ${sum}, not at most four that sum to one`,
    );
}

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const X: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const Z: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

/** `capSegments` of three.js `CapsuleGeometry` when none is given. */
const LATITUDES: number = 4;

/** `miter_limit` of Clipper2's `ClipperOffset` when none is given. */
const MITER_LIMIT: number = 2;

/** What `IAutoMovieMeshPartSkin.weights` allows. */
const WEIGHT_TOLERANCE: number = 1e-6;
