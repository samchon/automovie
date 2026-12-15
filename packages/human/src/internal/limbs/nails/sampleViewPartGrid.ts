import {
  AutoMovieCoreLoftViewRead,
  AutoMovieCoreLoftViewSource,
  AutoMovieCoreViewChain,
} from "@automovie/core";
import type {
  AutoMovieVector2Tuple,
  IAutoMovieLoftSectionFrame,
  IAutoMovieLoftViewRead,
  IAutoMovieLoftViewSource,
  IAutoMovieViewAxis,
  IAutoMovieViewChain,
  IAutoMovieViewPart,
} from "@automovie/interface";

const GUIDE_TANGENTS: readonly AutoMovieVector2Tuple[] = [
  [0, 1],
  [-1, 0],
  [0, -1],
  [1, 0],
];

function buildNativeChainInput(
  inputs: IAutoMovieLoftViewRead.IValues,
): IAutoMovieViewChain.IInput | null {
  if (inputs.splits !== undefined && inputs.pieces !== undefined) return null;
  const extents: readonly number[] = inputs.extents;
  const shoulders: readonly number[] = inputs.shoulders;
  const touch: readonly number[] | undefined = inputs.touch;
  if (
    extents.length !== 4 ||
    shoulders.length !== 4 ||
    (touch !== undefined && touch.length !== 4)
  )
    return null;

  const t0: number = touch === undefined ? 0 : touch[0]!;
  const t1: number = touch === undefined ? 0 : touch[1]!;
  const t2: number = touch === undefined ? 0 : touch[2]!;
  const t3: number = touch === undefined ? 0 : touch[3]!;
  const guides: readonly AutoMovieVector2Tuple[] = [
    [extents[0]!, t0],
    [t1, extents[1]!],
    [-extents[2]!, t2],
    [t3, -extents[3]!],
  ];

  const points: AutoMovieVector2Tuple[] = [];
  const tangents: AutoMovieVector2Tuple[] = [];
  const pieces: number[] = [];
  for (let q: number = 0; q < 4; ++q) {
    points.push(guides[q]!);
    tangents.push(GUIDE_TANGENTS[q]!);
    pieces.push(shoulders[q]!);
    const singleSplit: readonly number[] | undefined = inputs.splits?.[q];
    if (singleSplit !== undefined) {
      if (singleSplit.length !== 4) return null;
      const angle: number = singleSplit[2]!;
      points.push([singleSplit[0]!, singleSplit[1]!]);
      tangents.push([Math.cos(angle), Math.sin(angle)]);
      pieces.push(singleSplit[3]!);
    } else {
      const splitList: readonly (readonly number[])[] | undefined =
        inputs.pieces?.[q];
      if (splitList !== undefined) {
        for (let i: number = 0; i < splitList.length; ++i) {
          const split: readonly number[] = splitList[i]!;
          if (split.length !== 4) return null;
          const angle: number = split[2]!;
          points.push([split[0]!, split[1]!]);
          tangents.push([Math.cos(angle), Math.sin(angle)]);
          pieces.push(split[3]!);
        }
      }
    }
  }
  return { points, tangents, shoulders: pieces };
}

/**
 * Sample a uniform `rows x phaseSamples` distal digit skin grid directly from
 * an unrelieved `IAutoMovieViewPart` via `AutoMovieCoreLoftViewSource.create`
 * and `part.axis`, bypassing `AutoMovieCoreViewLoft.create` B-spline fitting
 * completely while matching `AutoMovieCoreLoftPoint.sampler` to machine
 * precision (`<= 1e-12`).
 *
 * Returns `null` when the part has reliefs, lacks an analytic axis, does not
 * produce a direct view source, or encounters any un-admitted station/phase so
 * the caller can fall back cleanly to `AutoMovieCoreViewLoft.create`.
 */
export function sampleViewPartGrid(
  part: IAutoMovieViewPart,
  first: number,
  end: number,
  rows: number,
  pitch: number,
  phaseSamples: number,
  hasTopTip: boolean,
): Float64Array | null {
  if (
    part.axis === undefined ||
    (part.reliefs !== undefined && part.reliefs.length > 0)
  )
    return null;

  const viewSourceRes: IAutoMovieLoftViewSource.IResult | null =
    AutoMovieCoreLoftViewSource.create(part);
  if (viewSourceRes === null || !viewSourceRes.success) return null;
  const viewSource: IAutoMovieLoftViewSource.ISource = viewSourceRes.value;
  const axis: IAutoMovieViewAxis.IAxis = part.axis;

  const twoPi: number = 2 * Math.PI;
  const phaseAngles: Float64Array = new Float64Array(phaseSamples);
  const cosPhi: Float64Array = new Float64Array(phaseSamples);
  const sinPhi: Float64Array = new Float64Array(phaseSamples);
  for (let j: number = 0; j < phaseSamples; ++j) {
    const phi: number = (twoPi * j) / phaseSamples;
    phaseAngles[j] = phi;
    cosPhi[j] = Math.cos(phi);
    sinPhi[j] = Math.sin(phi);
  }

  const net: Float64Array = new Float64Array(rows * phaseSamples * 3);

  for (let i: number = 0; i < rows; ++i) {
    const station: number = i === rows - 1 ? end : first + pitch * i;
    const frame: IAutoMovieLoftSectionFrame = axis.at(station);
    const ox: number = frame.origin[0];
    const oy: number = frame.origin[1];
    const oz: number = frame.origin[2];
    const rowBase: number = i * phaseSamples;

    // At a closed distal tip pole, all four guide extents vanish identically
    // (`g(0) = 0`), collapsing every phase on the cap pole to `axis.at(end).origin`.
    if (hasTopTip && i === rows - 1) {
      for (let j: number = 0; j < phaseSamples; ++j) {
        const off: number = (rowBase + j) * 3;
        net[off] = ox;
        net[off + 1] = oy;
        net[off + 2] = oz;
      }
      continue;
    }

    const valuesRes: ReturnType<typeof AutoMovieCoreLoftViewRead.values> =
      AutoMovieCoreLoftViewRead.values(viewSource, station);
    if (!valuesRes.success) return null;
    const chainInput: IAutoMovieViewChain.IInput | null = buildNativeChainInput(
      valuesRes.value,
    );
    if (chainInput === null) return null;
    const section: IAutoMovieViewChain.ISection =
      AutoMovieCoreViewChain.of(chainInput);
    if (section.fault !== null || section.arcs.length === 0) return null;

    const arcs: readonly IAutoMovieViewChain.IArc[] = section.arcs;
    const arcCount: number = arcs.length;
    const firstPhase: number = arcs[0]!.span[0];
    const ux: number = frame.u[0];
    const uy: number = frame.u[1];
    const uz: number = frame.u[2];
    const vx: number = frame.v[0];
    const vy: number = frame.v[1];
    const vz: number = frame.v[2];

    let cursor: number = 0;
    for (let j: number = 0; j < phaseSamples; ++j) {
      let offset: number = (phaseAngles[j]! - firstPhase) % twoPi;
      if (offset < 0) offset += twoPi;
      const p: number = firstPhase + offset;

      let idx: number = cursor;
      if (
        !(
          arcs[idx]!.span[0] <= p &&
          (idx + 1 === arcCount || p < arcs[idx + 1]!.span[0])
        )
      ) {
        if (
          idx + 1 < arcCount &&
          arcs[idx + 1]!.span[0] <= p &&
          (idx + 2 === arcCount || p < arcs[idx + 2]!.span[0])
        ) {
          idx += 1;
        } else {
          let bLo: number = 0;
          let bHi: number = arcCount - 1;
          while (bLo < bHi) {
            const bMid: number = (bLo + bHi + 1) >> 1;
            if (arcs[bMid]!.span[0] <= p) bLo = bMid;
            else bHi = bMid - 1;
          }
          idx = bLo;
        }
        cursor = idx;
      }

      const arc: IAutoMovieViewChain.IArc = arcs[idx]!;
      if (p > arc.span[1]) return null;
      const dx: number = cosPhi[j]!;
      const dy: number = sinPhi[j]!;
      const p0x: number = arc.start[0];
      const p0y: number = arc.start[1];
      const ax: number = arc.control[0];
      const ay: number = arc.control[1];
      const p2x: number = arc.end[0];
      const p2y: number = arc.end[1];
      const w: number = arc.weight;

      const alpha: number = dx * p0y - dy * p0x;
      const beta: number = dx * ay - dy * ax;
      const gamma: number = dx * p2y - dy * p2x;
      const A: number = alpha - 2 * w * beta + gamma;
      const B: number = 2 * w * beta - 2 * alpha;
      const C: number = alpha;

      let rootCount: number = 0;
      let r0: number = 0;
      let r1: number = 0;
      if (Math.abs(A) <= 1e-15 * (Math.abs(B) + Math.abs(C))) {
        if (B !== 0) {
          r0 = -C / B;
          rootCount = 1;
        }
      } else {
        const disc: number = B * B - 4 * A * C;
        if (disc >= 0) {
          const q: number = -0.5 * (B + (B < 0 ? -1 : 1) * Math.sqrt(disc));
          r0 = q / A;
          rootCount = 1;
          if (q !== 0) {
            r1 = C / q;
            rootCount = 2;
          }
        }
      }

      let found: boolean = false;
      let along: number = -Infinity;
      let bestX: number = 0;
      let bestY: number = 0;
      for (let k: number = 0; k < rootCount; ++k) {
        const t: number = k === 0 ? r0 : r1;
        if (t < -1e-12 || t > 1 + 1e-12) continue;
        const clamped: number = t < 0 ? 0 : t > 1 ? 1 : t;
        const s: number = 1 - clamped;
        const b0: number = s * s;
        const b1: number = 2 * w * s * clamped;
        const b2: number = clamped * clamped;
        const den: number = b0 + b1 + b2;
        const px: number = (b0 * p0x + b1 * ax + b2 * p2x) / den;
        const py: number = (b0 * p0y + b1 * ay + b2 * p2y) / den;
        const reach: number = px * dx + py * dy;
        if (reach > 0 && reach > along) {
          along = reach;
          bestX = px;
          bestY = py;
          found = true;
        }
      }
      if (!found || !(bestX * bestX + bestY * bestY > 0)) return null;
      const off: number = (rowBase + j) * 3;
      net[off] = ox + bestX * ux + bestY * vx;
      net[off + 1] = oy + bestX * uy + bestY * vy;
      net[off + 2] = oz + bestX * uz + bestY * vz;
    }
  }

  return net;
}
