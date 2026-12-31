import {
  AutoMovieGeometryMath,
  AutoMovieGeometrySolidVector,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionRealization,
} from "@automovie/interface";

/**
 * Build a dense synthetic skin of lofted tubes shaped like a realized Human
 * mesh: one tube per surface owner along the synthetic skeleton of
 * {@link createHumanTubeConstruction}, rings about every 10 mm, one shared ring
 * where a chain goes on from its owner's end, exact `.mirror` reflections, and
 * flat `[owner, station mm, phase rad]` coordinates.
 *
 * Edges stay below the 25 mm floor at which weight smoothing runs, so every
 * preparation stage does work on it.
 *
 * @param scale Size of the person. The rings grow with it.
 */
export function createHumanSkinTubeMesh(scale: number = 1): Pick<
  IAutoMovieConstructionRealization.IMesh,
  "positions" | "indices" | "coordinates" | "owners"
> {
  const owners: string[] = [];
  const positions: number[] = [];
  const coordinates: number[] = [];
  const indices: number[] = [];

  function ownerOf(name: string): number {
    const at: number = owners.indexOf(name);
    if (at !== -1) return at;
    owners.push(name);
    return owners.length - 1;
  }

  function ring(
    centre: AutoMovieVector3Tuple,
    axis: AutoMovieVector3Tuple,
    radius: number,
    segments: number,
  ): AutoMovieVector3Tuple[] {
    const helper: AutoMovieVector3Tuple =
      Math.abs(axis[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    const u: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.cross(axis, helper))!;
    const w: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.cross(axis, u);
    const out: AutoMovieVector3Tuple[] = [];
    for (let k: number = 0; k < segments; ++k) {
      const phase: number = (2 * Math.PI * k) / segments;
      const c: number = AutoMovieGeometryMath.cos(phase) * radius;
      const s: number = AutoMovieGeometryMath.sin(phase) * radius;
      out.push([
        centre[0] + c * u[0] + s * w[0],
        centre[1] + c * u[1] + s * w[1],
        centre[2] + c * u[2] + s * w[2],
      ]);
    }
    return out;
  }

  /**
   * Loft one owner's tube from `start` to `end`. It goes on from the ring whose
   * first vertex is `first`, which stays its owner's. Returns the first vertex of
   * the last ring.
   */
  function tube(
    owner: string,
    start: AutoMovieVector3Tuple,
    end: AutoMovieVector3Tuple,
    radius: (t: number) => number,
    segments: number,
    first: number | null,
    mirror: boolean,
  ): number {
    const axis: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(end, start))!;
    const length: number = AutoMovieGeometrySolidVector.distance(start, end);
    const rings: number = Math.max(2, Math.ceil(length / 0.01) + 1);
    const o: number = ownerOf(owner);
    const own: number = first === null ? 0 : 1;
    const base: number = positions.length / 3 - own * segments;
    const vertex = (r: number, k: number): number =>
      (r < own ? first! : base + r * segments) + k % segments;
    for (let r: number = own; r < rings; ++r) {
      const t: number = r / (rings - 1);
      ring(
        [
          start[0] + t * (end[0] - start[0]),
          start[1] + t * (end[1] - start[1]),
          start[2] + t * (end[2] - start[2]),
        ],
        axis,
        radius(t),
        segments,
      ).forEach(([x, y, z]: AutoMovieVector3Tuple, k: number): void => {
        positions.push(scale * x, scale * y, scale * (mirror ? -z : z));
        coordinates.push(o, 1000 * scale * t * length, (2 * Math.PI * k) / segments);
      });
    }
    for (let r: number = 0; r + 1 < rings; ++r)
      for (let k: number = 0; k < segments; ++k) {
        const a: number = vertex(r, k);
        const b: number = vertex(r, k + 1);
        const c: number = vertex(r + 1, k);
        const d: number = vertex(r + 1, k + 1);
        if (mirror) indices.push(a, c, b, b, c, d);
        else indices.push(a, b, c, b, d, c);
      }
    return vertex(rings - 1, 0);
  }

  // Narrow the trunk smoothly through the neck (y ≈ 1.455 m, r ≈ 64 mm) so the
  // cervical segment owns its own bone-heat skin band between chest and head.
  tube(
    "trunk",
    [0, 0.86, 0],
    [0, 1.64, 0],
    (t: number): number => {
      const y: number = 0.86 + t * (1.64 - 0.86);
      const u: number = (y - 1.455) / 0.045;
      return (
        0.11 +
        0.03 * AutoMovieGeometryMath.sin(Math.PI * t) -
        0.065 * AutoMovieGeometryMath.exp(-u * u)
      );
    },
    40,
    null,
    false,
  );
  for (const mirror of [false, true]) {
    const suffix: string = mirror ? ".mirror" : "";
    const armRoot: number = tube(`root.arm${suffix}`, [0, 1.36, 0.1], [0, 1.34, 0.15], (): number => 0.045, 18, null, mirror);
    const wrist: number = tube(`arm${suffix}`, [0, 1.34, 0.15], [0.12, 0.96, 0.41], (t: number): number => 0.045 - 0.02 * t, 18, armRoot, mirror);
    const palm: number = tube(`hand${suffix}`, [0.12, 0.96, 0.41], [0.17, 0.92, 0.44], (): number => 0.025, 18, wrist, mirror);
    tube(`finger.index${suffix}`, [0.17, 0.92, 0.44], [0.23, 0.87, 0.45], (): number => 0.025, 18, palm, mirror);
    const legRoot: number = tube(`band.leg${suffix}`, [0.02, 0.93, 0.07], [0.05, 0.88, 0.1], (): number => 0.07, 24, null, mirror);
    const ankle: number = tube(`leg${suffix}`, [0.05, 0.88, 0.1], [0.04, 0.075, 0.125], (t: number): number => 0.07 - 0.035 * t, 24, legRoot, mirror);
    tube(`foot${suffix}`, [0.04, 0.075, 0.125], [0.18, 0.02, 0.13], (): number => 0.035, 24, ankle, mirror);
    tube(`auricle${suffix}`, [0, 1.55, 0.13], [0, 1.6, 0.14], (): number => 0.012, 12, null, mirror);
  }
  return { positions, indices, coordinates, owners };
}
