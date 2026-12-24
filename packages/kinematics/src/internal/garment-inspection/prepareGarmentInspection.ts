import { AutoMovieGeometryPhysics } from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMoviePhysicalShape,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { IGarmentInspectionReader } from "./IGarmentInspectionReader";
import type { IGarmentInspectionTopology } from "./IGarmentInspectionTopology";

interface IPreparedFace {
  readonly rows: readonly [number, number, number];
  readonly particles: readonly [number, number, number];
  readonly x: number;
  readonly y: number;
  readonly u: number;
  readonly v: number;
  readonly area: number;
}

interface IPreparedRim {
  readonly particles: ReadonlySet<number>;
  readonly rows: readonly number[];
  readonly flatMeanY: number;
}

interface IShapeReader {
  readonly bounds: ReturnType<typeof AutoMovieGeometryPhysics.preparePhysicalShapeBounds>;
  readonly distance: ReturnType<typeof AutoMovieGeometryPhysics.preparePhysicalShapeSegmentDistance>;
}

const AXES = ["x", "y", "z"] as const;

/**
 * Validate sewn garment topology once and precompute unique thread edges,
 * flat-pattern inverse bases, opening rim particle sets, and physical shape
 * distance readers for repeated worn-frame inspection.
 */
export function prepareGarmentInspection(
  topology: IGarmentInspectionTopology,
): IAutoMovieResult<IGarmentInspectionReader, IAutoMovieCompilerFinding, null> {
  const { flat, panels, particles, indices, rims } = topology;
  if (
    !indices.length ||
    indices.length % 3 !== 0 ||
    particles.length !== flat.length ||
    particles.length !== panels.length
  ) {
    return motionFailure(
      "motion.garmentInspection",
      "parameter",
      indices.length,
      "a complete triangle mesh matching flat pattern rows and panels",
      "The garment topology has mismatched panel, particle, flat or triangle arrays.",
      ["topology"],
    );
  }

  for (let i = 0; i < indices.length; ++i) {
    const row = indices[i]!;
    if (!Number.isInteger(row) || row < 0 || row >= particles.length) {
      return motionFailure(
        "motion.garmentInspection",
        "range",
        row,
        "a valid triangle row index",
        "A garment triangle references a row outside the flat pattern.",
        ["topology", "indices", i],
      );
    }
  }

  const faces: IPreparedFace[] = [];
  const edgeMap = new Map<string, readonly [number, number]>();
  for (let i = 0; i < indices.length; i += 3) {
    const r0 = indices[i]!;
    const r1 = indices[i + 1]!;
    const r2 = indices[i + 2]!;
    const p0 = particles[r0]!;
    const p1 = particles[r1]!;
    const p2 = particles[r2]!;
    const a = flat[r0]!;
    const b = flat[r1]!;
    const c = flat[r2]!;
    const x = b.x - a.x;
    const y = b.y - a.y;
    const u = c.x - a.x;
    const v = c.y - a.y;
    const area = x * v - y * u;
    faces.push({
      rows: [r0, r1, r2],
      particles: [p0, p1, p2],
      x,
      y,
      u,
      v,
      area,
    });
    for (const [ea, eb] of [
      [p0, p1],
      [p1, p2],
      [p2, p0],
    ] as const) {
      const lo = ea < eb ? ea : eb;
      const hi = ea < eb ? eb : ea;
      edgeMap.set(`${lo}:${hi}`, [lo, hi]);
    }
  }
  const edges: readonly (readonly [number, number])[] = [...edgeMap.values()];

  const rimParticlesByName = new Map<string, Set<number>>();
  for (const rim of rims) {
    for (let i = 0; i < rim.names.length; ++i) {
      const name = rim.names[i]!;
      let set = rimParticlesByName.get(name);
      if (!set) {
        set = new Set();
        rimParticlesByName.set(name, set);
      }
      set.add(rim.particles[i]!);
      set.add(rim.particles[(i + 1) % rim.particles.length]!);
    }
  }

  const preparedRims = new Map<string, IPreparedRim>();
  for (const [name, rimParticles] of rimParticlesByName) {
    const rows: number[] = [];
    let flatSum = 0;
    for (let row = 0; row < particles.length; ++row) {
      if (rimParticles.has(particles[row]!)) {
        rows.push(row);
        flatSum += flat[row]!.y;
      }
    }
    preparedRims.set(name, {
      particles: rimParticles,
      rows,
      flatMeanY: rows.length > 0 ? flatSum / rows.length : NaN,
    });
  }

  const shapeReaders = new Map<IAutoMoviePhysicalShape, IShapeReader>();

  function getRim(opening: string): IPreparedRim {
    return preparedRims.get(opening) ??
      { particles: new Set(), rows: [], flatMeanY: NaN };
  }

  const reader: IGarmentInspectionReader = {
    topology,

    extension(positions) {
      let largest = -1;
      for (let i = 0; i < faces.length; ++i) {
        const face = faces[i]!;
        const [p0, p1, p2] = face.particles;
        const origin = point(positions, p0);
        const across = combine(point(positions, p1), 1, origin, -1);
        const along = combine(point(positions, p2), 1, origin, -1);
        const dx = combine(across, face.v / face.area, along, -face.y / face.area);
        const dy = combine(along, face.x / face.area, across, -face.u / face.area);
        const xx = dot(dx, dx);
        const yy = dot(dy, dy);
        largest = Math.max(
          largest,
          Math.sqrt((xx + yy + Math.hypot(xx - yy, 2 * dot(dx, dy))) / 2) - 1,
        );
      }
      return largest;
    },

    clearance(positions, body) {
      const threads = edges.map(([a, b]) => [point(positions, a), point(positions, b)] as const);
      let least = Infinity;
      for (const { pose, shapes } of body) {
        for (const shape of shapes) {
          let shapeReader = shapeReaders.get(shape);
          if (!shapeReader) {
            shapeReader = prepareShape(shape);
            shapeReaders.set(shape, shapeReader);
          }
          const { min, max } = shapeReader.bounds(pose);
          const distance = shapeReader.distance(pose);
          for (let i = 0; i < threads.length; ++i) {
            const [a, b] = threads[i]!;
            if (
              AXES.every((k) => Math.max(a[k], b[k]) >= min[k] && Math.min(a[k], b[k]) <= max[k])
            ) {
              least = Math.min(least, distance(a, b));
            }
          }
        }
      }
      return least;
    },

    drop(positions, from, to) {
      const topRim = getRim(from);
      const bottomRim = getRim(to);
      const top = mean(topRim.rows.map((row) => positions[3 * particles[row]! + 1]!));
      const bottom = mean(bottomRim.rows.map((row) => positions[3 * particles[row]! + 1]!));
      return (top - bottom) / (topRim.flatMeanY - bottomRim.flatMeanY);
    },

    rise(positions, opening) {
      const rim = getRim(opening).particles;
      let top = -Infinity;
      let cloth = -Infinity;
      for (let particle = 0; 3 * particle < positions.length; ++particle) {
        const y = positions[3 * particle + 1]!;
        if (rim.has(particle)) top = Math.max(top, y);
        else cloth = Math.max(cloth, y);
      }
      return cloth - top;
    },

    fold(positions, band) {
      const rows = new Set<number>();
      for (let row = 0; row < particles.length; ++row) {
        if (
          panels[row] === band.panel &&
          Math.abs(positions[3 * particles[row]! + 1]! - band.height) <= band.reach
        ) {
          rows.add(row);
        }
      }
      let low = Infinity;
      let high = -Infinity;
      for (const row of rows) {
        const y = flat[row]!.y;
        if (y < low) low = y;
        if (y > high) high = y;
      }
      const quarter = (high - low) / 4;
      const summarize = (keep: (y: number) => boolean) => {
        let count = 0;
        let flatSum = 0;
        let xSum = 0;
        let ySum = 0;
        let zSum = 0;
        for (const row of rows) {
          const fy = flat[row]!.y;
          if (!keep(fy)) continue;
          const pt = point(positions, particles[row]!);
          ++count;
          flatSum += fy;
          xSum += pt.x;
          ySum += pt.y;
          zSum += pt.z;
        }
        return {
          flat: flatSum / count,
          x: xSum / count,
          y: ySum / count,
          z: zSum / count,
        };
      };
      const upper = summarize((y) => y >= high - quarter);
      const lower = summarize((y) => y <= low + quarter);
      let area = 0;
      let flatArea = 0;
      for (let i = 0; i < faces.length; ++i) {
        const face = faces[i]!;
        const [r0, r1, r2] = face.rows;
        if (!rows.has(r0) || !rows.has(r1) || !rows.has(r2)) continue;
        const [p0, p1, p2] = face.particles;
        const origin = point(positions, p0);
        const across = combine(point(positions, p1), 1, origin, -1);
        const along = combine(point(positions, p2), 1, origin, -1);
        area += Math.hypot(
          across.y * along.z - across.z * along.y,
          across.z * along.x - across.x * along.z,
          across.x * along.y - across.y * along.x,
        );
        flatArea += face.area;
      }
      return {
        span: Math.hypot(upper.x - lower.x, upper.y - lower.y, upper.z - lower.z) / (upper.flat - lower.flat),
        area: area / flatArea,
      };
    },
  };

  return { success: true, value: reader };
}

function point(
  positions: ArrayLike<number>,
  particle: number,
): IAutoMovieVector3 {
  const offset = 3 * particle;
  return {
    x: positions[offset]!,
    y: positions[offset + 1]!,
    z: positions[offset + 2]!,
  };
}

function combine(
  a: IAutoMovieVector3,
  s: number,
  b: IAutoMovieVector3,
  t: number,
): IAutoMovieVector3 {
  return { x: a.x * s + b.x * t, y: a.y * s + b.y * t, z: a.z * s + b.z * t };
}

function dot(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

function mean(values: readonly number[]): number {
  let sum = 0;
  for (let i = 0; i < values.length; ++i) sum += values[i]!;
  return sum / values.length;
}

function prepareShape(shape: IAutoMoviePhysicalShape): IShapeReader {
  return {
    bounds: AutoMovieGeometryPhysics.preparePhysicalShapeBounds(shape),
    distance: AutoMovieGeometryPhysics.preparePhysicalShapeSegmentDistance(
      shape,
    ),
  };
}
