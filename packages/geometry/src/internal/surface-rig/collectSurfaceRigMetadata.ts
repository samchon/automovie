import type {
  IAutoMovieSubdivisionCrease,
  IAutoMovieSurfaceNetwork,
} from "@automovie/interface";

import { atan2Binary64 } from "../binary64/binary64Operations/atan2Binary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { IAutoMovieSurfaceLayout } from "../../geometry/surface/IAutoMovieSurfaceLayout";
import { powBinary64 } from "../binary64/binary64Operations";
import { prepareSketchSection } from "../mesh-sweep/prepareSketchSection";
import { positiveModulo } from "../scalar-arithmetic/scalarArithmetic/positiveModulo";
import { SURFACE_NETWORK_KEY_DIGITS } from "./SURFACE_NETWORK_KEY_DIGITS";

/**
 * Gather crease sharpness and semantic tags from a laid-out surface network.
 *
 * Sketch knot sharpness becomes longitudinal sweep edges at the knot's column;
 * curve sharpness becomes edges along a Coons side or bridge loop arc; ring
 * sharpness becomes cage edges round the ring, following Pixar OpenSubdiv
 * `Sdc::Crease` (`opensubdiv/sdc/crease.h`, commit `3fdf57f527`) values of 0
 * to 10 or `Infinity`; other values are refused when encountered on a curve,
 * ring or sketch knot. Duplicate edge assignments keep the greatest positive
 * sharpness. Patch
 * tags collect their cage face indices and ring tags collect their ordered cage
 * vertex loops.
 *
 * @reference [OpenSubdiv](https://github.com/PixarAnimationStudios/OpenSubdiv): the
 * range of a crease
 */
export function collectSurfaceRigMetadata(props: {
  readonly network: IAutoMovieSurfaceNetwork;
  readonly layout: IAutoMovieSurfaceLayout;
  readonly faces: readonly (readonly number[])[];
  readonly rings: Readonly<Record<string, number[]>>;
  readonly count: (
    counts: IAutoMovieSurfaceNetwork.ICounts,
    what: string,
  ) => number;
}): ISurfaceRigMetadata {
  const { network, layout, faces, rings, count } = props;
  const edges: Map<string, { from: number; to: number; sharpness: number }> =
    new Map();
  const scale: number = powBinary64(10, SURFACE_NETWORK_KEY_DIGITS);
  function key(a: number, b: number): string {
    return `${Math.min(a, b)},${Math.max(a, b)}`;
  }
  function addCrease(a: number, b: number, sharpness: number): void {
    if (
      sharpness !== Infinity &&
      (!Number.isFinite(sharpness) || sharpness < 0 || sharpness > 10)
    )
      throw new Error(
        `surface crease sharpness must lie from 0 to 10 or Infinity, not ${sharpness}`,
      );
    if (a === b || sharpness === 0) return;
    const id: string = key(a, b);
    const previous = edges.get(id);
    if (previous === undefined || sharpness > previous.sharpness)
      edges.set(id, { from: a, to: b, sharpness });
  }
  function quantize(v: number): number {
    return Math.round(positiveModulo(v, 1) * scale);
  }
  function gridOf(
    patch: IAutoMovieSurfaceNetwork.IPatch,
    columnCount: number,
    rowCount: number,
    wrap: boolean,
  ): number[][] {
    const info = layout.grids[
      network.patches.findIndex(
        (candidate: IAutoMovieSurfaceNetwork.IPatch): boolean =>
          candidate === patch,
      )
    ];
    if (info === undefined || !info.grid)
      throw new Error(`surface patch ${patch.name} has no grid layout`);
    const used: number = wrap ? columnCount : columnCount + 1;
    const grid: number[][] = Array.from(
      { length: rowCount + 1 },
      (): number[] => new Array<number>(used).fill(-1),
    );
    for (let j: number = 0; j < rowCount; ++j)
      for (let i: number = 0; i < columnCount; ++i) {
        const face: readonly number[] = faces[info.faces[j * columnCount +
          i]!]!;
        const next: number = (i + 1) % used;
        grid[j]![i] = face[0]!;
        grid[j]![next] = face[1]!;
        grid[j + 1]![next] = face[2]!;
        grid[j + 1]![i] = face[3]!;
      }
    return grid;
  }
  function segmentsOf(
    edge: IAutoMovieSurfaceNetwork.IEdge,
    what: string,
  ): number {
    if (edge.type === "sweep") {
      const n: number = count(edge.segments, "a crease");
      if (!Number.isInteger(n) || n < 1)
        throw new Error(`${what} needs a positive integer segment count`);
      return n;
    }
    const curve: IAutoMovieSurfaceNetwork.ICurve | undefined =
      network.curves?.[edge.curve];
    if (curve === undefined)
      throw new Error(`${what} names unknown curve ${edge.curve}`);
    const n: number = count(curve.segments, "a crease");
    if (!Number.isInteger(n) || n < 1)
      throw new Error(`${what} needs a positive integer segment count`);
    return n;
  }

  const semanticLoops: Record<string, number[]> = {};
  const patchTags: Record<string, number[]> = {};
  const offsetOf: Map<IAutoMovieSurfaceNetwork.IPatch, number> = new Map(
    network.patches.map(
      (patch: IAutoMovieSurfaceNetwork.IPatch, p: number): [
        IAutoMovieSurfaceNetwork.IPatch,
        number,
      ] => [patch, p],
    ),
  );
  for (const patch of network.patches) {
    const p: number = offsetOf.get(patch)!;
    const info = layout.grids[p]!;
    if (patch.semanticTag !== undefined) {
      const list: number[] = (patchTags[patch.semanticTag] ??= []);
      list.push(...info.faces);
    }
    if (patch.type === "transition") continue;
    if (patch.type === "sweep") {
      const columnCount: number = count(patch.columns, `patch ${patch.name}`);
      const rowCount: number = count(patch.rows, `patch ${patch.name}`);
      const grid: number[][] = gridOf(patch, columnCount, rowCount, false);
      const sweep: IAutoMovieSurfaceNetwork["sweeps"][string] | undefined =
        network.sweeps[patch.sweep];
      if (sweep === undefined) continue;
      const columnByKey: Map<number, number> = new Map();
      for (let i: number = 0; i <= columnCount; ++i) {
        const v: number =
          i === columnCount
            ? patch.v.end
            : patch.v.start + ((patch.v.end - patch.v.start) * i) / columnCount;
        const id: number = quantize(v);
        if (!columnByKey.has(id)) columnByKey.set(id, i);
      }
      const knots: Map<number, number> = new Map();
      for (const station of sweep.stations) {
        const section = station.section;
        if (section.type !== "sketch") continue;
        const prepared = prepareSketchSection(section);
        if (sweep.correspondence === "parameter") {
          for (const knot of prepared.knots())
            if (knot.sharpness > 0) {
              const id: number = quantize(knot.v);
              knots.set(id, Math.max(knots.get(id) ?? 0, knot.sharpness));
            }
        } else {
          for (const segment of section.segments) {
            const sharpness: number = segment.startSharpness ?? 0;
            if (sharpness <= 0) continue;
            const start = segment.p0;
            if (hypotBinary64(start.x, start.y) === 0)
              throw new Error(
                `sketch sweep ${patch.sweep} has a sharp knot at its section origin`,
              );
            const id: number = quantize(
              atan2Binary64(start.y, start.x) / (2 * Math.PI),
            );
            knots.set(id, Math.max(knots.get(id) ?? 0, sharpness));
          }
        }
      }
      for (const [id, sharpness] of knots) {
        const column: number | undefined = columnByKey.get(id);
        if (column === undefined) continue;
        for (let row: number = 0; row < rowCount; ++row)
          addCrease(grid[row]![column]!, grid[row + 1]![column]!, sharpness);
      }
    } else if (patch.type === "coons") {
      const columns: number = info.columns;
      const rows: number = info.rows;
      const grid: number[][] = gridOf(patch, columns, rows, false);
      const sides: readonly IAutoMovieSurfaceNetwork.IEdge[] = patch.sides;
      sides.forEach(
        (edge: IAutoMovieSurfaceNetwork.IEdge, side: number): void => {
          if (edge.type !== "curve") return;
          const sharpness: number | undefined =
            network.curves?.[edge.curve]?.sharpness;
          if (sharpness === undefined) return;
          if (side === 0)
            for (let i: number = 0; i < columns; ++i)
              addCrease(grid[0]![i]!, grid[0]![i + 1]!, sharpness);
          else if (side === 1)
            for (let j: number = 0; j < rows; ++j)
              addCrease(grid[j]![columns]!, grid[j + 1]![columns]!, sharpness);
          else if (side === 2)
            for (let i: number = 0; i < columns; ++i)
              addCrease(grid[rows]![i]!, grid[rows]![i + 1]!, sharpness);
          else
            for (let j: number = 0; j < rows; ++j)
              addCrease(grid[j]![0]!, grid[j + 1]![0]!, sharpness);
        },
      );
    } else {
      const columns: number = patch.from.edges.reduce(
        (sum: number, edge: IAutoMovieSurfaceNetwork.IEdge): number =>
          sum + segmentsOf(edge, `patch ${patch.name}`),
        0,
      );
      const rows: number = count(patch.rows, `patch ${patch.name}`);
      const grid: number[][] = gridOf(patch, columns, rows, true);
      function markLoop(
        loop: IAutoMovieSurfaceNetwork.ILoop,
        row: number,
      ): void {
        let offset: number = 0;
        for (const edge of loop.edges) {
          const count: number = segmentsOf(edge, `patch ${patch.name}`);
          if (edge.type === "curve") {
            const sharpness: number | undefined =
              network.curves?.[edge.curve]?.sharpness;
            if (sharpness !== undefined)
              for (let k: number = 0; k < count; ++k)
                addCrease(
                  grid[row]![(offset + k) % columns]!,
                  grid[row]![(offset + k + 1) % columns]!,
                  sharpness,
                );
          }
          offset += count;
        }
        if (offset !== columns)
          throw new Error(`patch ${patch.name} loop differs from its grid count`);
      }
      markLoop(patch.from, 0);
      markLoop(patch.to, rows);
    }
  }
  for (const ring of network.rings ?? []) {
    const members: number[] | undefined = rings[ring.name];
    if (members === undefined)
      throw new Error(`ring ${ring.name} has no laid-out members`);
    if (ring.semanticTag !== undefined) {
      if (ring.semanticTag in semanticLoops)
        throw new Error(`semantic loop tag ${ring.semanticTag} repeats`);
      semanticLoops[ring.semanticTag] = [...members];
    }
    if (ring.sharpness !== undefined)
      for (let k: number = 0; k < members.length; ++k)
        addCrease(
          members[k]!,
          members[(k + 1) % members.length]!,
          ring.sharpness,
        );
  }
  const creases: IAutoMovieSubdivisionCrease[] = [...edges.values()]
    .sort(
      (
        a: { from: number; to: number },
        b: { from: number; to: number },
      ): number =>
        Math.min(a.from, a.to) - Math.min(b.from, b.to) ||
        Math.max(a.from, a.to) - Math.max(b.from, b.to),
    )
    .map(
      (edge: {
        from: number;
        to: number;
        sharpness: number;
      }): IAutoMovieSubdivisionCrease => ({
        from: edge.from,
        to: edge.to,
        sharpness: edge.sharpness,
      }),
    );
  return { creases, semanticLoops, patchTags };
}

/** Metadata carried from a network into its cage and subdivision table. */
interface ISurfaceRigMetadata {
  /** Cage-edge creases gathered from sketch knots, curves and rings. */
  readonly creases: IAutoMovieSubdivisionCrease[];

  /** Semantic ring loops by tag, in cage vertex order. */
  readonly semanticLoops: Record<string, number[]>;

  /** Semantic patch region face indices by tag. */
  readonly patchTags: Record<string, number[]>;
}
