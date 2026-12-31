import type { ILoftGrid } from "./ILoftGrid";
import type { ILoftSolid } from "./ILoftSolid";
import type { ILoftSolidSketch } from "./ILoftSolidSketch";
import { arrangeLoftGrid } from "./arrangeLoftGrid";
import { boundLoftFacets } from "./boundLoftFacets";
import { divideLiftedLoftCells } from "./divideLiftedLoftCells";
import { divideLoftIntervals } from "./divideLoftIntervals";
import { prepareLoftCurves } from "./prepareLoftCurves";
import { prepareLoftSearch } from "./prepareLoftSearch";
import { prepareLoftTriangleCoeffs } from "./prepareLoftTriangleCoeffs";
import { refineLoftParts } from "./refineLoftParts";
import { sampleLoftGrid } from "./sampleLoftGrid";

/**
 * Loft closed sketches into a closed solid.
 *
 * A periodic cubic closes every sketch and a cubic runs through the sketches, which
 * leaves off and begins anew at the turns of a line.
 * At an end the curve of one side runs over the tip point into the curve of the
 * opposite side, half the length of the sketch round, so the end is round.
 * Without ends the sketches close into a ring. The sketches of a ring may share
 * points, about which it then turns.
 *
 * The samples aim at a small share of the detail by an estimate. Two proved limits stand behind
 * it. No triangle strays from the curves by more than half a detail, and no reading rises over
 * its triangle by more than half a detail. Moving every place of the triangles straight to its place on
 * the curves changes the distance of a point by no more than the farthest move, even where
 * the point changes sides. So a signed reading misses the loft by one detail at most, but for rounding.
 *
 * @param lightweight Asks for the samples and the root box alone, without the
 *   triangles and the index that distance queries need. A function sees them
 *   first. It answers true to take them as they are, "faces" to add the
 *   triangles in grid order with their projection terms, and false to have the
 *   whole index built from the same samples.
 * @param curves Curves of the sketch, for a caller that reads them as well.
 */
export function prepareLoftSolid(
  sketch: ILoftSolidSketch,
  lightweight: boolean | ((grid: ILoftSolid) => boolean | "faces") = false,
  retainSections: boolean = false,
  curves: ReturnType<typeof prepareLoftCurves> = prepareLoftCurves(sketch),
): ILoftSolid {
  const { rows } = sketch;
  const n: number = rows.length;
  const { tips, spill, sequence, point, stations, phases, lines, owned, prepareRow } = curves;
  const limit: number = sketch.detail / 2;
  let parts: ReturnType<typeof refineLoftParts> = refineLoftParts(
    divideLoftIntervals({
      detail: sketch.detail,
      rows,
      sequence,
      point,
      stations,
      along: (j) => lines[owned[j]!]!.cubic,
      round: rows.map((_, r) => prepareRow(r)),
      rowOffset: tips ? spill + 1 : 0,
    }),
    boundLoftFacets(sketch, curves),
    tips ? spill : 0,
    limit,
  );
  let samples: ILoftGrid = sampleLoftGrid(sketch, curves, parts);
  const measured = lightweight === true ? undefined : { rise: 0 };
  for (
    let more: ReturnType<typeof divideLiftedLoftCells> = divideLiftedLoftCells(samples, parts, limit, measured);
    more !== null;
    more = divideLiftedLoftCells(samples, parts, limit, measured)
  ) {
    parts = more;
    samples = sampleLoftGrid(sketch, curves, parts);
  }
  const { vs, positions, normals, charts, strips, columns, at } = samples;
  const wide: number = vs.length;

  const triangles: number[] = [];
  let volume: number = 0;
  // Only the sign of the volume is read. Measured from the first vertex, its
  // rounding does not grow with the distance of the part from the origin.
  const ox: number = positions[0]!;
  const oy: number = positions[1]!;
  const oz: number = positions[2]!;
  // Both mesh paths accumulate one term per surviving triangle in grid order.
  const span = (i0: number, i1: number, i2: number): void => {
    const a: number = 3 * i0;
    const b: number = 3 * i1;
    const c: number = 3 * i2;
    const ax: number = positions[a]!;
    const ay: number = positions[a + 1]!;
    const az: number = positions[a + 2]!;
    const bx: number = positions[b]!;
    const by: number = positions[b + 1]!;
    const bz: number = positions[b + 2]!;
    const cx: number = positions[c]!;
    const cy: number = positions[c + 1]!;
    const cz: number = positions[c + 2]!;
    if (
      (ax === bx && ay === by && az === bz) ||
      (bx === cx && by === cy && bz === cz) ||
      (cx === ax && cy === ay && cz === az)
    ) {
      return;
    }
    if (listing) triangles.push(i0, i1, i2);
    if (volumeKnown) return;
    const px: number = bx - ox;
    const py: number = by - oy;
    const pz: number = bz - oz;
    const qx: number = cx - ox;
    const qy: number = cy - oy;
    const qz: number = cz - oz;
    volume +=
      (ax - ox) * (py * qz - pz * qy) -
      (ay - oy) * (px * qz - pz * qx) +
      (az - oz) * (px * qy - py * qx);
  };
  let starts: Int32Array | undefined = lightweight
    ? undefined
    : new Int32Array(strips.length * columns.length + 1);
  let listing: boolean = !lightweight;
  let volumeKnown: boolean = false;
  const visitCells = (): void => {
    let quads: number = 0;
    for (let ci: number = 0; ci < columns.length; ++ci) {
      const c: number = columns[ci]!;
      for (let ri: number = 0; ri < strips.length; ++ri) {
        const r: number = strips[ri]!;
        const v00: number = at(r, c);
        const v01: number = at(r, c + 1);
        const v11: number = at(r + 1, c + 1);
        const v10: number = at(r + 1, c);
        span(v00, v01, v11);
        span(v00, v11, v10);
        if (starts) starts[++quads] = triangles.length / 3;
      }
    }
  };
  /** Turn the listed triangles outwards. */
  const windOutwards = (): void => {
    if (volume < 0) for (let k = 0; k < triangles.length; k += 3) {
      const tmp: number = triangles[k + 1]!;
      triangles[k + 1] = triangles[k + 2]!;
      triangles[k + 2] = tmp;
    }
  };
  visitCells();
  if (volume < 0) {
    for (let i = 0; i < normals.length; ++i) normals[i]! *= -1;
  }
  if (!starts) {
    let minX: number = Infinity;
    let minY: number = Infinity;
    let minZ: number = Infinity;
    let maxX: number = -Infinity;
    let maxY: number = -Infinity;
    let maxZ: number = -Infinity;
    for (let i: number = 0; i < positions.length; i += 3) {
      const px: number = positions[i]!;
      const py: number = positions[i + 1]!;
      const pz: number = positions[i + 2]!;
      if (px < minX) minX = px;
      if (px > maxX) maxX = px;
      if (py < minY) minY = py;
      if (py > maxY) maxY = py;
      if (pz < minZ) minZ = pz;
      if (pz > maxZ) maxZ = pz;
    }
    const grid: ILoftSolid = {
      detail: sketch.detail,
      reversed: volume < 0,
      positions,
      normals,
      charts,
      phases,
      ...(sketch.places && { places: sketch.places }),
      period: tips ? 0 : n,
      rise: 0,
      triangles: new Int32Array(0),
      nodes: new Int32Array(0),
      bounds: Float64Array.of(minX, minY, minZ, maxX, maxY, maxZ),
      dipoles: new Float64Array(0),
    };
    const answer: boolean | "faces" = typeof lightweight !== "function" || lightweight(grid);
    if (answer === true) return grid;
    // List the triangles of the same cubic samples, keeping the signed
    // volume and the already oriented corner normals.
    listing = true;
    volumeKnown = true;
    if (answer === "faces") {
      visitCells();
      windOutwards();
      const faces: Int32Array = Int32Array.from(triangles);
      return { ...grid, triangles: faces, triangleCoeffs: prepareLoftTriangleCoeffs(positions, faces) };
    }
    starts = new Int32Array(strips.length * columns.length + 1);
    visitCells();
  }
  windOutwards();
  const sections: Int32Array | undefined = retainSections
    ? new Int32Array(4 * (triangles.length / 3)).fill(-1) : undefined;
  const hierarchy: ReturnType<typeof arrangeLoftGrid> = arrangeLoftGrid({
    positions,
    rows: strips.length,
    columns: columns.length,
    source: triangles,
    starts,
    corner: (r, c) => at(strips[r] ?? strips[r - 1]! + 1, columns[c] ?? wide),
    ...(sections && {
      placeSection: (ri: number, ci: number, slot: number): void => {
        const r: number = strips[ri]!;
        const c: number = columns[ci]!;
        sections[4 * slot] = at(r, c);
        sections[4 * slot + 1] = at(r, c + 1);
        sections[4 * slot + 2] = at(r + 1, c + 1);
        sections[4 * slot + 3] = at(r + 1, c);
      },
    }),
  });
  return prepareLoftSearch({
    detail: sketch.detail,
    reversed: volume < 0,
    positions,
    normals,
    charts,
    phases,
    ...(sketch.places && { places: sketch.places }),
    period: tips ? 0 : n,
    rise: measured!.rise,
    ...hierarchy,
    ...(sections && { sections }),
  });
}
