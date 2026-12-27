import type { IHumanSkinCharts } from "./IHumanSkinCharts";
import type { IHumanSkinUnwrap } from "./IHumanSkinUnwrap";
import { packHumanSkinBoxes } from "./packHumanSkinBoxes";
import { segmentHumanSkinCharts } from "./segmentHumanSkinCharts";
import { validateHumanSkinChartPartition } from "./validateHumanSkinChartPartition";

/**
 * Chart a rest surface and lay the charts out on one square image.
 *
 * Triangles of a group above zero take the requested texel, and every other triangle
 * takes the finest texel that still lets the whole surface fit. Each chart is
 * projected orthogonally and scaled uniformly, so a texel is a square of known
 * rest-surface size up to the chart's bounded slant.
 *
 * A vertex shared by several charts is copied once per extra chart. Positions,
 * weights and morphs of a copy come from its source, and the triangle order is
 * kept, so posing and contact see the same surface.
 *
 * @param positions Flat rest positions, metres.
 * @param corners Triangle vertex indices, three per triangle.
 * @param physical Dense physical identity per vertex.
 * @param groups Group per triangle, zero for the coarser texel.
 * @param size Image edge, pixels. It doubles until the charts of the finer texel fit.
 * @param texel Rest-surface edge of a finer texel, metres.
 * @throws {RangeError} When no image of 65,536 pixels holds the charts of the finer texel.
 */
export function unwrapHumanSkin(
  positions: ArrayLike<number>,
  corners: ArrayLike<number>,
  physical: ArrayLike<number>,
  groups: ArrayLike<number>,
  size: number,
  texel: number,
): IHumanSkinUnwrap {
  if (size <= 0) throw new RangeError("A skin image needs a positive edge.");
  const charts: IHumanSkinCharts = segmentHumanSkinCharts(
    positions,
    corners,
    physical,
    groups,
  );
  validateHumanSkinChartPartition(corners.length / 3, charts);
  const { count, chart, frames }: IHumanSkinCharts = charts;
  const fine: Uint8Array = new Uint8Array(count);
  const low: Float64Array = new Float64Array(2 * count).fill(Infinity);
  const high: Float64Array = new Float64Array(2 * count).fill(-Infinity);

  const triCount: number = corners.length / 3;
  for (let t: number = 0, tri: number = 0; t < triCount; ++t, tri += 3) {
    const c: number = chart[t]!;
    if (groups[t]! > 0) fine[c] = 1;
    const f: number = 9 * c;
    const f0: number = frames[f]!;
    const f1: number = frames[f + 1]!;
    const f2: number = frames[f + 2]!;
    const f3: number = frames[f + 3]!;
    const f4: number = frames[f + 4]!;
    const f5: number = frames[f + 5]!;
    const c2: number = 2 * c;
    let loU: number = low[c2]!;
    let hiU: number = high[c2]!;
    let loW: number = low[c2 + 1]!;
    let hiW: number = high[c2 + 1]!;
    for (let k: number = 0; k < 3; ++k) {
      const v3: number = 3 * corners[tri + k]!;
      const px: number = positions[v3]!;
      const py: number = positions[v3 + 1]!;
      const pz: number = positions[v3 + 2]!;
      const u: number = px * f0 + py * f1 + pz * f2;
      const w: number = px * f3 + py * f4 + pz * f5;
      if (u < loU) loU = u;
      if (u > hiU) hiU = u;
      if (w < loW) loW = w;
      if (w > hiW) hiW = w;
    }
    low[c2] = loU;
    high[c2] = hiU;
    low[c2 + 1] = loW;
    high[c2 + 1] = hiW;
  }

  const density: Float64Array = new Float64Array(count);
  const widths: Float64Array = new Float64Array(count);
  const heights: Float64Array = new Float64Array(count);
  const places: Float64Array = new Float64Array(2 * count);
  const lowerWidths: Float64Array = new Float64Array(count);
  const lowerHeights: Float64Array = new Float64Array(count);
  const upperWidths: Float64Array = new Float64Array(count);
  const upperHeights: Float64Array = new Float64Array(count);
  const lowerPlaces: Float64Array = new Float64Array(2 * count);
  let edge: number = size;

  function fillBoxes(coarse: number): void {
    const fineDensity: number = 1 / texel;
    for (let c: number = 0; c < count; ++c) {
      const d: number = fine[c] === 1 ? fineDensity : coarse;
      density[c] = d;
      widths[c] = Math.ceil((high[2 * c]! - low[2 * c]!) * d) + 2 * GUTTER;
      heights[c] = Math.ceil((high[2 * c + 1]! - low[2 * c + 1]!) * d) + 2 * GUTTER;
    }
  }

  function sameBoxes(
    otherWidths: Float64Array,
    otherHeights: Float64Array,
  ): boolean {
    for (let c: number = 0; c < count; ++c)
      if (widths[c] !== otherWidths[c] || heights[c] !== otherHeights[c])
        return false;
    return true;
  }

  /** Whether the layout fits with the coarse charts at `coarse` pixels per metre. */
  function fits(coarse: number): boolean {
    fillBoxes(coarse);
    const [width, height]: [number, number] = packHumanSkinBoxes(
      widths,
      heights,
      places,
    );
    return width <= edge && height <= edge;
  }

  /** Whether the charts fit at all, laid out with the finest coarse ones that do. */
  function lay(): boolean {
    // The coarse charts never outresolve the fine ones.
    let upper: number = 1 / texel;
    if (fits(upper)) return true;
    upperWidths.set(widths);
    upperHeights.set(heights);
    let lower: number = 0;
    let hasLower: boolean = false;
    for (let step: number = 0; step < DENSITY_STEPS; ++step) {
      const middle: number = (lower + upper) / 2;
      fillBoxes(middle);
      if (hasLower && sameBoxes(lowerWidths, lowerHeights)) {
        lower = middle;
        continue;
      }
      if (sameBoxes(upperWidths, upperHeights)) {
        upper = middle;
        continue;
      }
      const [width, height]: [number, number] = packHumanSkinBoxes(
        widths,
        heights,
        places,
      );
      if (width <= edge && height <= edge) {
        lower = middle;
        hasLower = true;
        lowerWidths.set(widths);
        lowerHeights.set(heights);
        lowerPlaces.set(places);
      } else {
        upper = middle;
        upperWidths.set(widths);
        upperHeights.set(heights);
      }
    }
    if (!hasLower || !(lower > 0)) return false;
    fillBoxes(lower);
    places.set(lowerPlaces);
    return true;
  }
  while (!lay()) {
    edge *= 2;
    if (!(edge <=
      LARGEST))
      throw new RangeError(`No image holds the skin's charts at a texel of ${texel} m.`);
  }

  // Pixel of the origin of each chart's frame, across and down.
  const origins: Float64Array = new Float64Array(2 * count);
  for (let i: number = 0; i < origins.length; ++i)
    origins[i] = places[i]! + GUTTER - low[i]! * density[i >> 1]!;

  const total: number = positions.length / 3;
  const sources: number[] = new Array<number>(total);
  for (let v: number = 0; v < total; ++v) sources[v] = v;
  const uvs: number[] = new Array<number>(2 * total).fill(0);
  const home: Int32Array = new Int32Array(total).fill(-1);
  const copies: Map<number, number> = new Map();
  const indices: Uint32Array = new Uint32Array(corners.length);
  for (let t: number = 0, tri: number = 0; t < triCount; ++t, tri += 3) {
    const c: number = chart[t]!;
    const f: number = 9 * c;
    const d: number = density[c]!;
    const c2: number = 2 * c;
    const o0: number = origins[c2]!;
    const o1: number = origins[c2 + 1]!;
    for (let k: number = 0; k < 3; ++k) {
      const i: number = tri + k;
      const v: number = corners[i]!;
      let split: number | undefined;
      let writeUv: boolean = false;
      if (home[v] === c) split = v;
      else if (home[v] === -1) {
        home[v] = c;
        split = v;
        writeUv = true;
      } else split = copies.get(v * count + c);
      if (split === undefined) {
        split = sources.length;
        copies.set(v * count + c, split);
        sources.push(v);
        uvs.push(0, 0);
        writeUv = true;
      }
      indices[i] = split;
      if (writeUv) {
        const v3: number = 3 * v;
        const px: number = positions[v3]!;
        const py: number = positions[v3 + 1]!;
        const pz: number = positions[v3 + 2]!;
        uvs[2 * split] =
          (o0 +
            (px * frames[f]! +
            py * frames[f +
            1]! +
            pz * frames[f +
            2]!) * d) / edge;
        uvs[2 * split + 1] =
          (o1 +
            (px * frames[f +
            3]! +
            py * frames[f +
            4]! +
            pz * frames[f +
            5]!) * d) / edge;
      }
    }
  }
  return {
    size: edge,
    charts,
    sources: Int32Array.from(sources),
    indices,
    uvs: Float32Array.from(uvs),
    density,
  };
}

/**
 * Empty pixels on each side of a chart. Bilinear filtering reads one past the
 * edge, and the first smaller mip level reads one more.
 */
const GUTTER: number = 2;

/** Edge past which no image is tried, pixels. */
const LARGEST: number = 65536;

/** Halvings of the coarse density, which settle it to one part in a million. */
const DENSITY_STEPS: number = 20;
