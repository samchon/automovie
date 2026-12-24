import type {
  IAutoMovieModelShapeStone,
  IAutoMovieRandom,
  IAutoMovieVector3,
} from "@automovie/interface";

import { cosBinary64, sinBinary64 } from "../binary64/binary64Operations";
import { buildPhysicalHullFaces } from "../convex-hull/physical-hull/buildPhysicalHullFaces";
import { createRandom } from "../counter-random/createRandom";
import { deriveSeed } from "../counter-random/deriveSeed";
import type { IModelForm } from "./IModelForm";
import { convexForm } from "./convexForm";

/**
 * Share of a stone's height that is cut off below for its base, which is where the
 * lower ring of an icosahedron on its pole lies.
 */
const BASE_SHARE: number = (1 - 1 / Math.sqrt(5)) / 2;

/**
 * Build the hull of the drawn corners, on its base and at its stated extents. A stone
 * that states an unusable height, breadth, corner count or seed is built without that
 * statement, and `tell` names the field.
 */
export function stoneForm(
  { seed, diameter, ...stated }: IAutoMovieModelShapeStone, tell: (
    field: string,
    reason: string,
  ) => void,
): IModelForm {
  if (!(diameter >
    0))
    throw new RangeError("A stone needs a positive diameter");
  const height: number | undefined = extent("height");
  const breadth: number | undefined = extent("breadth");
  let corners: number | undefined = stated.corners;
  if (corners !== undefined && !(Number.isSafeInteger(corners) &&
    corners >= 4)) {
    tell("corners", "A stone needs a whole number of at least four corners");
    corners = Math.max(4, Math.round(corners));
  }
  const named: boolean = /^[0-9a-fA-F]{16}$/.test(seed);
  if (!named) tell("seed", "A stone needs a sixteen-digit hexadecimal seed");
  const random: IAutoMovieRandom = createRandom(
    named ? seed : deriveSeed(seed),
  );
  const points: IAutoMovieVector3[] = corners === undefined
    ? rings(random)
    : cut(scatter(random, corners));
  let square: number = 0;
  let dx: number = 0;
  let dz: number = 0;
  for (const [i, a] of points.entries()) {
    for (let j: number = 0; j < i; ++j) {
      const x: number = a.x - points[j]!.x;
      const z: number = a.z - points[j]!.z;
      const d: number = x * x + z * z;
      if (d > square) {
        square = d;
        dx = x;
        dz = z;
      }
    }
  }
  if (!(square >
    0))
    throw new RangeError("The corners of the stone lie in one upright line");
  // Turn the greatest level extent onto X, in units of itself. No corner reaches
  // beyond its two ends, since it would lie farther from one of them.
  const turned: IAutoMovieVector3[] = points.map(({ x, y, z }) =>
    ({ x: (x * dx + z * dz) / square, y, z: (z * dx - x * dz) / square }));
  const across = span(turned.map(({ x }) => x));
  const along = span(turned.map(({ z }) => z));
  const top: number = span(turned.map(({ y }) => y)).high;
  const rise: number = height === undefined
    ? diameter / Math.sqrt(square)
    : height / top;
  const wide: number = breadth === undefined
    ? diameter
    : breadth / (along.high - along.low);
  return convexForm(
    turned.map(({ x, y, z }) => ({
      x: (x - (across.low + across.high) / 2) * diameter,
      y: y * rise,
      z: (z - (along.low + along.high) / 2) * wide,
    })),
  );

  function extent(name: "height" | "breadth"): number | undefined {
    const value: number | undefined = stated[name];
    if (value === undefined || value > 0) return value;
    tell(name, `The ${name} of a stone is positive`);
    return undefined;
  }
}

/**
 * The corners of an icosahedron on its pole without the lowest one, standing on their
 * lower ring, with one seeded azimuth in each sector of the two pentagons.
 *
 * Three.js 7817146e973c src/geometries/IcosahedronGeometry.js:26-41 and
 * test/unit/src/geometries/IcosahedronGeometry.tests.js:19-21,57-59.
 */
function rings(random: IAutoMovieRandom): IAutoMovieVector3[] {
  // Both rings have the radius 2/√5 and lie that far apart. Each corner stays in its
  // own half step.
  const step: number = Math.PI / 5;
  const radius: number = 2 / Math.sqrt(5);
  const points: IAutoMovieVector3[] = [];
  for (let i: number = 0; i < 10; ++i) {
    const angle: number = step * (i + random.float(i));
    points.push({
      x: radius * cosBinary64(angle),
      y: (i % 2) * radius,
      z: radius * sinBinary64(angle),
    });
  }
  return [...points, { x: 0, y: 1 + radius / 2, z: 0 }];
}

/**
 * Corners spread evenly over the unit sphere, each shifted by the seed. The sphere
 * offers each of them the area 4π / n, whose square root is their mean distance.
 * Shifted by at most a quarter of it, no two change places.
 *
 * @reference Á. González, "Measurement of Areas on a Sphere Using Fibonacci and
 *   Latitude-Longitude Lattices", Mathematical Geosciences 42 (2010), 49-64: the
 *   lattice of the golden angle, with each point in the middle of its zone.
 */
function scatter(random: IAutoMovieRandom, count: number): IAutoMovieVector3[] {
  const golden: number = Math.PI * (3 - Math.sqrt(5));
  // The corner of a cube of this half edge lies a quarter of the distance away.
  const shift: number = Math.sqrt(4 * Math.PI / count) / 4 / Math.sqrt(3);
  const points: IAutoMovieVector3[] = [];
  for (let i: number = 0; i < count; ++i) {
    const y: number = 1 - (2 * i + 1) / count;
    const radius: number = Math.sqrt(1 - y * y);
    const move = (axis: number): number => shift *
      (2 * random.float(3 * i + axis) -
      1);
    const point: IAutoMovieVector3 = {
      x: radius * cosBinary64(i * golden) + move(0),
      y: y + move(1),
      z: radius * sinBinary64(i * golden) + move(2),
    };
    const size: number = Math.sqrt(
      point.x * point.x + point.y * point.y + point.z * point.z,
    );
    points.push({ x: point.x / size, y: point.y / size, z: point.z / size });
  }
  return points;
}

/** Cut the lowest part of a hull off and stand the rest on the cut. */
function cut(points: readonly IAutoMovieVector3[]): IAutoMovieVector3[] {
  const { vertices, faces } = buildPhysicalHullFaces(points);
  const { low, high } = span(vertices.map(({ y }) => y));
  const base: number = low + BASE_SHARE * (high - low);
  const kept: IAutoMovieVector3[] = vertices.filter(({ y }) => y > base).map(
    ({ x, y, z }) => ({ x, y: y - base, z }),
  );
  // Two faces run along each edge, in opposite directions, so it is cut once.
  for (const { loop } of faces) for (const [i, a] of loop.entries()) {
    const b: IAutoMovieVector3 = loop[(i + 1) % loop.length]!;
    if (a.y > base || b.y <= base) continue;
    const share: number = (base - a.y) / (b.y - a.y);
    kept.push({
      x: a.x + share * (b.x - a.x),
      y: 0,
      z: a.z + share * (b.z - a.z),
    });
  }
  return kept;
}

function span(
  values: readonly number[],
): { readonly low: number; readonly high: number } {
  let low: number = Infinity;
  let high: number = -Infinity;
  for (const value of values) {
    low = Math.min(low, value);
    high = Math.max(high, value);
  }
  return { low, high };
}
