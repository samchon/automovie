import type { IHumanSkinCharts } from "./IHumanSkinCharts";
import type { IHumanSkinUnwrap } from "./IHumanSkinUnwrap";
import { packHumanSkinBoxes } from "./packHumanSkinBoxes";
import { segmentHumanSkinCharts } from "./segmentHumanSkinCharts";
import { validateHumanSkinChartPartition } from "./validateHumanSkinChartPartition";

/**
 * Chart a rest surface and lay the charts out on one square image.
 *
 * Triangles of group one take the requested texel, and every other triangle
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
 * @param groups Group per triangle, one for the finer texel.
 * @param size Image edge, pixels.
 * @param texel Rest-surface edge of a group-one texel, metres.
 * @throws {RangeError} When the image cannot hold the group-one charts.
 */
export function unwrapHumanSkin(
  positions: ArrayLike<number>,
  corners: ArrayLike<number>,
  physical: ArrayLike<number>,
  groups: ArrayLike<number>,
  size: number,
  texel: number,
): IHumanSkinUnwrap {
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

  for (let i: number = 0; i < corners.length; ++i) {
    const t: number = (i / 3) | 0;
    const c: number = chart[t]!;
    if (groups[t] === 1) fine[c] = 1;
    const v3: number = 3 * corners[i]!;
    const px: number = positions[v3]!;
    const py: number = positions[v3 + 1]!;
    const pz: number = positions[v3 + 2]!;
    const f: number = 9 * c;
    const u: number = px * frames[f]! + py * frames[f + 1]! + pz * frames[f + 2]!;
    const w: number = px * frames[f + 3]! + py * frames[f + 4]! + pz * frames[f + 5]!;
    const c2: number = 2 * c;
    if (u < low[c2]!) low[c2] = u;
    if (u > high[c2]!) high[c2] = u;
    if (w < low[c2 + 1]!) low[c2 + 1] = w;
    if (w > high[c2 + 1]!) high[c2 + 1] = w;
  }

  const density: Float64Array = new Float64Array(count);
  const widths: Float64Array = new Float64Array(count);
  const heights: Float64Array = new Float64Array(count);
  const places: Float64Array = new Float64Array(2 * count);

  /** Whether the layout fits with the coarse charts at `coarse` pixels per metre. */
  function fits(coarse: number): boolean {
    for (let c: number = 0; c < count; ++c) {
      density[c] = fine[c] === 1 ? 1 / texel : coarse;
      widths[c] =
        Math.ceil((high[2 * c]! - low[2 * c]!) * density[c]!) + 2 * GUTTER;
      heights[c] =
        Math.ceil((high[2 * c + 1]! - low[2 * c + 1]!) * density[c]!) + 2 * GUTTER;
    }
    const [width, height]: [number, number] = packHumanSkinBoxes(
      widths,
      heights,
      places,
    );
    return width <= size && height <= size;
  }

  // The coarse charts never outresolve the fine ones.
  let upper: number = 1 / texel;
  if (!fits(upper)) {
    let lower: number = 0;
    for (let step: number = 0; step < DENSITY_STEPS; ++step) {
      const middle: number = (lower + upper) / 2;
      if (fits(middle)) lower = middle;
      else upper = middle;
    }
    if (lower === 0 || !fits(lower))
      throw new RangeError(`A ${size} pixel image is too small for the skin's charts.`);
  }

  const origins: Float64Array = new Float64Array(2 * count);
  for (let i: number = 0; i < origins.length; ++i)
    origins[i] = places[i]! + GUTTER - low[i]! * density[i >> 1]!;

  const total: number = positions.length / 3;
  const sources: number[] = Array.from(
    { length: total },
    (_: unknown, v: number): number => v,
  );
  const uvs: number[] = new Array<number>(2 * total).fill(0);
  const home: Int32Array = new Int32Array(total).fill(-1);
  const copies: Map<number, number> = new Map();
  const indices: Uint32Array = new Uint32Array(corners.length);
  for (let i: number = 0; i < corners.length; ++i) {
    const v: number = corners[i]!;
    const c: number = chart[(i / 3) | 0]!;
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
      const f: number = 9 * c;
      const d: number = density[c]!;
      const c2: number = 2 * c;
      uvs[2 * split] =
        (origins[c2]! + (px * frames[f]! + py * frames[f + 1]! + pz * frames[f + 2]!) * d) / size;
      uvs[2 * split + 1] =
        (origins[c2 + 1]! + (px * frames[f + 3]! + py * frames[f + 4]! + pz * frames[f + 5]!) * d) / size;
    }
  }
  return {
    size,
    charts,
    sources: Int32Array.from(sources),
    indices,
    uvs: Float32Array.from(uvs),
    density,
    origins,
  };
}

/**
 * Empty pixels on each side of a chart. Bilinear filtering reads one past the
 * edge, and the first smaller mip level reads one more.
 */
const GUTTER: number = 2;

/** Halvings of the coarse density, which settle it to one part in a million. */
const DENSITY_STEPS: number = 20;
