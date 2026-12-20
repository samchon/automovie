import { AutoMovieGeometryPhysics } from "@automovie/geometry";
import type {
  IAutoMovieGarmentTopology,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePhysicalShape,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * What an observer measures on a sewn garment in one displayed frame, given the
 * flat pieces it was cut from. Positions are `XYZ` metres per physical particle.
 */
export namespace measureWornCloth {
  /** The sewn surface with its flat pieces. */
  export type Topology = Pick<
    IAutoMovieGarmentTopology,
    "flat" | "panels" | "particles" | "indices" | "rims"
  >;

  /** Largest extension per metre of flat cloth, in any direction of any face. */
  export function extension(topology: Topology, positions: ArrayLike<number>): number {
    let largest: number = -1;
    for (const { across, along, x, y, u, v } of faces(topology, positions)) {
      const area: number = x * v - y * u;
      const dx: IAutoMovieVector3 = combine(across, v / area, along, -y / area);
      const dy: IAutoMovieVector3 = combine(along, x / area, across, -u / area);
      const xx: number = dot(dx, dx);
      const yy: number = dot(dy, dy);
      largest = Math.max(
        largest,
        Math.sqrt((xx + yy + Math.hypot(xx - yy, 2 * dot(dx, dy))) / 2) - 1,
      );
    }
    return largest;
  }

  /**
   * Prepare the least signed distance from the cloth's threads to a body, in
   * metres, negative inside it. Infinite where no thread comes near a collider.
   */
  export function prepareClearance(
    topology: Topology,
  ): (
    positions: ArrayLike<number>,
    body: readonly Pick<IAutoMovieMotionHumanColliders.IPlaced, "pose" | "shapes">[],
  ) => number {
    const edges: Map<string, readonly [number, number]> = new Map();
    const { indices, particles } = topology;
    for (let i: number = 0; i < indices.length; ++i) {
      const a: number = particles[indices[i]!]!;
      const b: number = particles[indices[i % 3 === 2 ? i - 2 : i + 1]!]!;
      edges.set(`${Math.min(a, b)}:${Math.max(a, b)}`, [a, b]);
    }
    const readers: Map<IAutoMoviePhysicalShape, ReturnType<typeof prepareShape>> = new Map();
    return (positions, body) => {
      const threads = [...edges.values()].map(([a, b]) =>
        [point(positions, a), point(positions, b)] as const);
      let least: number = Infinity;
      for (const { pose, shapes } of body)
        for (const shape of shapes) {
          const reader = readers.get(shape) ?? prepareShape(shape);
          readers.set(shape, reader);
          const { min, max } = reader.bounds(pose);
          const distance = reader.distance(pose);
          for (const [a, b] of threads)
            if (AXES.every((k) => Math.max(a[k], b[k]) >= min[k] && Math.min(a[k], b[k]) <= max[k]))
              least = Math.min(least, distance(a, b));
        }
      return least;
    };
  }

  /**
   * How far an opening hangs below another, as a share of the cloth cut between
   * them.
   */
  export function drop(
    topology: Topology,
    positions: ArrayLike<number>,
    from: string,
    to: string,
  ): number {
    const height = (opening: string): readonly [number, number] => {
      const rim: ReadonlySet<number> = openingParticles(topology, opening);
      const rows: number[] = topology.particles.flatMap((particle, row) => rim.has(particle) ? [row] : []);
      return [
        mean(rows.map((row) => positions[3 * topology.particles[row]! + 1]!)),
        mean(rows.map((row) => topology.flat[row]!.y)),
      ];
    };
    const [top, flatTop] = height(from);
    const [bottom, flatBottom] = height(to);
    return (top - bottom) / (flatTop - flatBottom);
  }

  /** How far the cloth rises above an opening's highest point, metres; negative below it. */
  export function rise(topology: Topology, positions: ArrayLike<number>, opening: string): number {
    const rim: ReadonlySet<number> = openingParticles(topology, opening);
    let top: number = -Infinity;
    let cloth: number = -Infinity;
    for (let particle: number = 0; 3 * particle < positions.length; ++particle) {
      const y: number = positions[3 * particle + 1]!;
      if (rim.has(particle)) top = Math.max(top, y);
      else cloth = Math.max(cloth, y);
    }
    return cloth - top;
  }

  /** Select the rows of one piece that lie within `reach` metres of a height. */
  export function patch(
    topology: Topology,
    positions: ArrayLike<number>,
    panel: string,
    height: number,
    reach: number,
  ): ReadonlySet<number> {
    return new Set(topology.particles.flatMap((particle, row) =>
      topology.panels[row] === panel && Math.abs(positions[3 * particle + 1]! - height) <= reach
        ? [row]
        : []));
  }

  /**
   * Compare a patch with its flat piece: the straight span from its upper to its
   * lower quarter, and its area. A patch that keeps its area over a shortened
   * span is folded, and one that loses both is shrunk.
   */
  export function fold(
    topology: Topology,
    positions: ArrayLike<number>,
    rows: ReadonlySet<number>,
  ): IFold {
    const heights: number[] = [...rows].map((row) => topology.flat[row]!.y);
    const low: number = Math.min(...heights);
    const high: number = Math.max(...heights);
    const end = (keep: (y: number) => boolean) => {
      const kept: number[] = [...rows].filter((row) => keep(topology.flat[row]!.y));
      const points: IAutoMovieVector3[] = kept.map((row) => point(positions, topology.particles[row]!));
      return {
        flat: mean(kept.map((row) => topology.flat[row]!.y)),
        x: mean(points.map(({ x }) => x)),
        y: mean(points.map(({ y }) => y)),
        z: mean(points.map(({ z }) => z)),
      };
    };
    const upper = end((y) => y >= high - (high - low) / 4);
    const lower = end((y) => y <= low + (high - low) / 4);
    let area: number = 0;
    let flat: number = 0;
    for (const { rows: corners, across, along, x, y, u, v } of faces(topology, positions)) {
      if (!corners.every((row) => rows.has(row))) continue;
      area += Math.hypot(
        across.y * along.z - across.z * along.y,
        across.z * along.x - across.x * along.z,
        across.x * along.y - across.y * along.x,
      );
      flat += x * v - y * u;
    }
    return {
      span: Math.hypot(upper.x - lower.x, upper.y - lower.y, upper.z - lower.z) / (upper.flat - lower.flat),
      area: area / flat,
    };
  }

  /** Ratios of a worn patch to its flat piece. */
  export interface IFold {
    span: number;
    area: number;
  }
}

const AXES = ["x", "y", "z"] as const;

/** One face's two edges from its first corner, worn and flat. */
interface IFace {
  rows: readonly [number, number, number];
  across: IAutoMovieVector3;
  along: IAutoMovieVector3;
  x: number;
  y: number;
  u: number;
  v: number;
}

function* faces(
  { indices, flat, particles }: measureWornCloth.Topology,
  positions: ArrayLike<number>,
): Generator<IFace> {
  for (let i: number = 0; i < indices.length; i += 3) {
    const rows = [indices[i]!, indices[i + 1]!, indices[i + 2]!] as const;
    const [a, b, c] = [flat[rows[0]]!, flat[rows[1]]!, flat[rows[2]]!];
    const origin: IAutoMovieVector3 = point(positions, particles[rows[0]]!);
    yield {
      rows,
      across: combine(point(positions, particles[rows[1]]!), 1, origin, -1),
      along: combine(point(positions, particles[rows[2]]!), 1, origin, -1),
      x: b.x - a.x, y: b.y - a.y, u: c.x - a.x, v: c.y - a.y,
    };
  }
}

/** The particles along a named opening. */
function openingParticles(
  { rims }: measureWornCloth.Topology,
  opening: string,
): ReadonlySet<number> {
  const found: Set<number> = new Set();
  for (const { particles, names } of rims)
    for (const [i, name] of names.entries())
      if (name === opening)
        found.add(particles[i]!).add(particles[(i + 1) % particles.length]!);
  return found;
}

function prepareShape(shape: IAutoMoviePhysicalShape) {
  return {
    bounds: AutoMovieGeometryPhysics.preparePhysicalShapeBounds(shape),
    distance: AutoMovieGeometryPhysics.preparePhysicalShapeSegmentDistance(shape),
  };
}

function point(positions: ArrayLike<number>, particle: number): IAutoMovieVector3 {
  return {
    x: positions[3 * particle]!,
    y: positions[3 * particle + 1]!,
    z: positions[3 * particle + 2]!,
  };
}

function combine(
  a: IAutoMovieVector3, s: number, b: IAutoMovieVector3, t: number,
): IAutoMovieVector3 {
  return { x: a.x * s + b.x * t, y: a.y * s + b.y * t, z: a.z * s + b.z * t };
}

function dot(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

function mean(values: readonly number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}
