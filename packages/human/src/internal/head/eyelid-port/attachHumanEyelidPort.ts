import { AutoMovieCoreViewLoft } from "@automovie/core";
import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieConstructionBandProfile,
  IAutoMovieConstructionNode,
  IAutoMovieConstructionPort,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieLoftChain,
  IAutoMovieLoftSectionFrame,
  IAutoMovieSolidSurface,
  IAutoMovieViewLoft,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanCalibratedValue } from "../../result/humanCalibratedValue";
import type { IHumanEyePlacement } from "../eye-construction/IHumanEyePlacement";
import type { IHumanEyelidPortParams } from "./IHumanEyelidPortParams";
import { deriveHumanEyelidPocketLoop } from "./deriveHumanEyelidPocketLoop";
import { humanEyelidMarginShelfProfiles } from "./humanEyelidMarginShelfProfiles";
import { humanEyelidPortBand } from "./humanEyelidPortBand";
import { prepareHumanTarsalFraction } from "./prepareHumanTarsalFraction";
import { sampleHumanEyelidArches } from "./sampleHumanEyelidArches";

/**
 * Attach bilateral eyelid ports from injected frontal ciliary-arch and tarsal
 * margin shelf parameters onto the head wall and paired orbital pockets.
 *
 * Geometric pipeline:
 * 1. Scale the injected frontal ciliary outline by the placed medial-to-lateral
 *    canthal span over `params.referenceCanthalSpanMm` using sampling-invariant
 *    monotone cubic Hermite arches with rational conic canthal fillets.
 * 2. Derive the Newton projection seed directly from the eye origin's nearest
 *    station and local axis tangent on `trunk.axis`, then project every
 *    host-arch point onto the anterior hemisphere (`det > 0`) of the head wall
 *    using warm-started Newton steps with cold-seed fallback.
 * 3. Express the projected host loop as a bounding-box-normalized star-shaped
 *    radial profile (`shape`) about its chart centre, derive the posterior
 *    conjunctival outline either from `params.pocketArches` or by outward
 *    differential-geometric offset (`deriveHumanEyelidPocketLoop`) from
 *    `params.marginShelf`, and solve each column's orbital pocket rail via
 *    bracket scan followed by safeguarded Brent-Dekker root-finding along the
 *    anterior pocket hemisphere.
 * 4. When `params.marginShelf` is supplied, use local per-column ribbons
 *    (`ribbons: "column"`) and attach C2 upper/lower tarsal margin shelf
 *    cross-profiles (`humanEyelidMarginShelfProfiles`) fading smoothly to zero
 *    at both canthal commissures.
 *
 * Provisional limitations: isotropic scaling from `referenceCanthalSpanMm` and
 * specimen-calibrated frontal ciliary tables (`hostArches`, `rimCentreMm`) are
 * immature starting points (`Own` / `ESTIMATE`) pending full orbital-landmark
 * and globe-tangent lid generation.
 */
export function attachHumanEyelidPort(
  placed: IHumanEyePlacement,
  host: IAutoMovieConstructionNode,
  trunk: IAutoMovieViewPart,
  pockets: readonly [IAutoMovieViewPart, IAutoMovieViewPart],
  params: IHumanEyelidPortParams,
  hostSurface?: IAutoMovieSolidSurface,
  lofts?: Map<IAutoMovieViewPart, IAutoMovieViewLoft.IResult>,
): IAutoMovieConstructionNode {
  if (
    !(params.referenceCanthalSpanMm > 0 &&
    Number.isFinite(params.referenceCanthalSpanMm))
  )
    throw new Error("eyelid port requires positive referenceCanthalSpanMm");
  if (!Number.isInteger(params.columns) || params.columns < 3)
    throw new Error("eyelid port requires an integer columns count of at least 3");
  if (!Number.isInteger(params.rows) || params.rows < 1)
    throw new Error("eyelid port requires a positive integer rows count");
  if (!(params.railScanMm > 0 && Number.isFinite(params.railScanMm)))
    throw new Error("eyelid port requires positive railScanMm");
  if (trunk.stations.length < 2)
    throw new Error("eyelid port requires a lofted trunk with at least two stations");
  if (params.pocketArches === undefined && params.marginShelf === undefined)
    throw new Error(
      "eyelid port requires either pocketArches or marginShelf parameters",
    );
  const head: IAutoMovieHumanSegmentFrame | undefined =
    placed.frames.get("head");
  const eye: IAutoMovieHumanSegmentFrame | undefined = placed.frames.get("eye");
  let surface: IAutoMovieSolidSurface | null;
  if (hostSurface !== undefined) {
    if (hostSurface.name !== trunk.name)
      throw new Error(
        `eyelid port host surface ${hostSurface.name} does not match host face ${trunk.name}`,
      );
    surface = hostSurface;
  } else {
    let trunkLoft: IAutoMovieViewLoft.IResult | undefined = lofts?.get(trunk);
    if (trunkLoft === undefined) {
      trunkLoft = AutoMovieCoreViewLoft.create(trunk);
      lofts?.set(trunk, trunkLoft);
    }
    surface = trunkLoft.surface;
  }
  if (head === undefined || eye === undefined || surface === null)
    throw new Error(
      "eyelid port requires head and eye frames and a lofted trunk",
    );
  const frontal: IAutoMovieHumanSegmentFrame = {
    origin: eye.origin,
    axes: head.axes,
  };
  const inner: AutoMovieVector3Tuple = placed.point("endocanthion");
  const outer: AutoMovieVector3Tuple = placed.point("exocanthion");
  const span: number = AutoMovieGeometrySolidVector.dot(
    AutoMovieGeometrySolidVector.sub(outer, inner),
    head.axes[2],
  );
  if (!(span > 0 && Number.isFinite(span)))
    throw new Error("eyelid port requires positive medial-to-lateral canthal span");
  const scale: number = span / params.referenceCanthalSpanMm;
  if (!(scale > 0 && Number.isFinite(scale)))
    throw new Error("eyelid canthal scale must be finite and positive");
  const seed: AutoMovieVector2Tuple = deriveProjectionSeed(trunk, eye.origin);

  const samplesPerArch: number = 128;
  const hostPoly: AutoMovieVector2Tuple[] = sampleHumanEyelidArches(
    params.hostArches,
    samplesPerArch,
  );
  // Scale the private samples into this face's millimetres before applying
  // the measured shelf thickness and posterior recess. Both are lengths.
  for (const point of hostPoly) {
    point[0] *= scale;
    point[1] *= scale;
  }
  const tarsal: ((z: number) => number) | undefined =
    params.marginShelf === undefined
      ? undefined
      : prepareHumanTarsalFraction(hostPoly);
  const pocketPoly: AutoMovieVector2Tuple[] =
    params.pocketArches !== undefined
      ? sampleHumanEyelidArches(params.pocketArches, samplesPerArch)
      : deriveHumanEyelidPocketLoop(hostPoly, params.marginShelf!, tarsal!);
  const located: AutoMovieVector2Tuple[] = new Array<AutoMovieVector2Tuple>(
    hostPoly.length,
  );
  let minStation: number = Infinity;
  let maxStation: number = -Infinity;
  let minPhase: number = Infinity;
  let maxPhase: number = -Infinity;
  let previousAnchor: IProjectedHostAnchor | null = null;
  for (let i: number = 0; i < hostPoly.length; ++i) {
    const [targetZ, targetY]: AutoMovieVector2Tuple = hostPoly[i]!;
    let projected: IProjectedHostAnchor | null = null;
    if (previousAnchor !== null) {
      const predicted: AutoMovieVector2Tuple = predictContinuationSeed(
        previousAnchor,
        targetY,
        targetZ,
      );
      projected = tryProject(surface, frontal, targetY, targetZ, predicted);
    }
    if (projected === null)
      projected = projectOrThrow(surface, frontal, targetY, targetZ, seed);
    const chart: AutoMovieVector2Tuple = projected.chart;
    located[i] = chart;
    previousAnchor = projected;
    const s: number = chart[0];
    const p: number = chart[1];
    if (s < minStation) minStation = s;
    if (s > maxStation) maxStation = s;
    if (p < minPhase) minPhase = p;
    if (p > maxPhase) maxPhase = p;
  }
  const centre: AutoMovieVector2Tuple = [
    (minStation + maxStation) / 2,
    (minPhase + maxPhase) / 2,
  ];
  const semi: AutoMovieVector2Tuple = [
    (maxStation - minStation) / 2,
    (maxPhase - minPhase) / 2,
  ];
  if (!(semi[0] > 0 && semi[1] > 0))
    throw new Error("projected eyelid outline has degenerate chart extent");
  const ellipse: AutoMovieVector2Tuple[] = located.map(
    ([s, t]: AutoMovieVector2Tuple): AutoMovieVector2Tuple => [
      (s - centre[0]) / semi[0],
      (t - centre[1]) / semi[1],
    ],
  );
  // Lateral canthus is index 0; medial canthus is index samplesPerArch.
  const lateralClockRad: number = Math.atan2(ellipse[0]![1], ellipse[0]![0]);
  const medialClockRad: number = Math.atan2(
    ellipse[samplesPerArch]![1],
    ellipse[samplesPerArch]![0],
  );
  const preparedEllipse: IPreparedRadialLoop = prepareRadialLoop(ellipse);
  const clocks: number[] = Array.from(
    { length: params.columns },
    (_: unknown, k: number): number => (2 * Math.PI * k) / params.columns,
  );
  const shelf: [number, number][] = [];
  const shape: number[] = clocks.map((angle: number): number => {
    const { radius, from, share }: IRadialHit = radialHit(
      preparedEllipse,
      Math.cos(angle),
      Math.sin(angle),
    );
    if (tarsal !== undefined) {
      const a: number = hostPoly[from]![0];
      const b: number = hostPoly[(from + 1) % hostPoly.length]![0];
      // Use the same frontal taper as the tarsal recess. Chart clocks do
      // not measure the material available on a narrow canthal fillet.
      shelf.push([angle, tarsal(a + share * (b - a))]);
    }
    return radius;
  });
  const shelfProfiles: IAutoMovieConstructionBandProfile[] =
    params.marginShelf === undefined
      ? []
      : humanEyelidMarginShelfProfiles(
          params.marginShelf,
          lateralClockRad,
          medialClockRad,
          shelf,
        );
  const middleY: number = params.rimCentreMm[0] * scale;
  const middleZ: number = params.rimCentreMm[1] * scale;
  const pocketCentred: AutoMovieVector2Tuple[] = pocketPoly.map(
    ([dZ, dY]: AutoMovieVector2Tuple): AutoMovieVector2Tuple =>
      params.pocketArches === undefined
        ? [dY - middleY, dZ - middleZ]
        : [
            (dY - params.rimCentreMm[0]) * scale,
            (dZ - params.rimCentreMm[1]) * scale,
          ],
  );
  const preparedPocket: IPreparedRadialLoop = prepareRadialLoop(pocketCentred);
  const headAxisY: AutoMovieVector3Tuple = head.axes[1];
  const headAxisZ: AutoMovieVector3Tuple = head.axes[2];
  const ay0: number = headAxisY[0];
  const ay1: number = headAxisY[1];
  const ay2: number = headAxisY[2];
  const az0: number = headAxisZ[0];
  const az1: number = headAxisZ[1];
  const az2: number = headAxisZ[2];
  const columnCount: number = clocks.length;

  let root: IAutoMovieConstructionNode = host;
  for (const [index, pocket] of pockets.entries()) {
    const side: 1 | -1 = index === 0 ? 1 : -1;
    let lofted: IAutoMovieViewLoft.IResult | undefined = lofts?.get(pocket);
    if (lofted === undefined) {
      lofted = AutoMovieCoreViewLoft.create(pocket);
      lofts?.set(pocket, lofted);
    }
    const wall: IAutoMovieSolidSurface | null = lofted.surface;
    const chain: IAutoMovieLoftChain | null = lofted.chain;
    if (wall === null || chain === null)
      throw new Error("orbital pocket does not loft");
    const end: number = chain.layers.at(-1)!.y;
    const first: number = chain.layers[0]!.y;
    const ox: number = eye.origin[0];
    const oy: number = eye.origin[1];
    const oz: number = side * eye.origin[2];
    // The scan advances all columns at one station. The previous hit for
    // the same column stays near the next ray even at the canthi.
    const edges: Int32Array = new Int32Array(columnCount);
    const excess = (station: number, column: number): number => {
      const point: AutoMovieVector3Tuple = readSurfacePoint(
        wall,
        station,
        clocks[column]!,
      );
      const dx: number = point[0] - ox;
      const dyWorld: number = point[1] - oy;
      const dzWorld: number = point[2] - oz;
      const y: number = ay0 * dx + ay1 * dyWorld + ay2 * dzWorld - middleY;
      const z: number =
        side * (az0 * dx + az1 * dyWorld + az2 * dzWorld) - middleZ;
      const r: number = Math.hypot(y, z);
      const dirX: number = r > 1e-12 ? y / r : 1;
      const dirY: number = r > 1e-12 ? z / r : 0;
      preparedPocket.lastEdge = edges[column]!;
      const radius: number = radialRadius(preparedPocket, dirX, dirY);
      edges[column] = preparedPocket.lastEdge;
      return r - radius;
    };
    const startStation: number = end - params.railScanMm / 10;
    if (!(startStation > first))
      throw new Error("orbital pocket does not reach its rim outline");
    if (startStation - params.railScanMm === startStation)
      throw new Error("eyelid railScanMm must advance the pocket station");
    // Scan station-major across all active columns so `solidChainSurface`'s
    // single-station point sampler cache is built once per scan station rather
    // than once per (column, station) pair, while computing every column
    // directly without symmetry assumptions on external `lofts` or `pockets`.
    const bracketA: Float64Array = new Float64Array(columnCount);
    const bracketFa: Float64Array = new Float64Array(columnCount);
    const bracketB: Float64Array = new Float64Array(columnCount);
    const bracketFb: Float64Array = new Float64Array(columnCount);
    const active: Int32Array = new Int32Array(columnCount);
    for (let k: number = 0; k < columnCount; ++k) {
      const fa: number = excess(startStation, k);
      if (fa > 0)
        throw new Error("orbital pocket does not reach its rim outline");
      bracketA[k] = startStation;
      bracketFa[k] = fa;
      active[k] = k;
    }
    let activeCount: number = columnCount;
    for (
      let s: number = startStation - params.railScanMm;
      s > first && activeCount > 0;
      s -= params.railScanMm
    ) {
      let nextActiveCount: number = 0;
      for (let idx: number = 0; idx < activeCount; ++idx) {
        const k: number = active[idx]!;
        const fs: number = excess(s, k);
        if (fs > 0) {
          bracketB[k] = s;
          bracketFb[k] = fs;
        } else {
          bracketA[k] = s;
          bracketFa[k] = fs;
          active[nextActiveCount++] = k;
        }
      }
      activeCount = nextActiveCount;
    }
    if (activeCount > 0)
      throw new Error("orbital pocket does not reach its rim outline");
    const rails: number[] = new Array<number>(columnCount);
    for (let k: number = 0; k < columnCount; ++k) {
      const stationRoot: number = solveBracketedRootBrent(
        (station: number): number => excess(station, k),
        bracketA[k]!,
        bracketFa[k]!,
        bracketB[k]!,
        bracketFb[k]!,
      );
      rails[k] = (end - stationRoot) / 1000;
    }
    const port: IAutoMovieConstructionPort = {
      type: "port",
      name: "cut." + pocket.name,
      host: root,
      hostFace: trunk.name,
      loop: {
        centre: { station: centre[0] / 1000, phase: side * centre[1] },
        semi: { stationMetres: semi[0] / 1000, phaseRadians: semi[1] },
        sense: side,
        shape,
      },
      band: humanEyelidPortBand(pocket.name),
      part: { type: "source", name: pocket.name, source: pocket.name },
      partFace: pocket.name,
      recess: true,
      partEnd: "top",
      rail: rails[0]!,
      rails,
      correspondence: "length",
      ...(params.marginShelf !== undefined ? { ribbons: "column" as const } : {}),
      ...(shelfProfiles.length > 0 ? { profiles: shelfProfiles } : {}),
      count: params.columns,
      rows: params.rows,
    };
    root = port;
  }
  return root;
}

interface IRadialHit {
  radius: number;
  from: number;
  share: number;
}

interface IPreparedRadialLoop {
  readonly count: number;
  readonly ax: Float64Array;
  readonly ay: Float64Array;
  readonly ex: Float64Array;
  readonly ey: Float64Array;
  readonly cross: Float64Array;
  readonly monotoneSign: 1 | -1 | 0;
  readonly startAngle: number;
  readonly cumulativeAngles: Float64Array;
  lastEdge: number;
}

function readSurfacePoint(
  surface: IAutoMovieSolidSurface,
  station: number,
  phase: number,
): AutoMovieVector3Tuple {
  return surface.point !== undefined
    ? humanCalibratedValue(surface.point(station, phase))
    : humanCalibratedValue(surface.jet(station, phase)).p;
}

function deriveProjectionSeed(
  trunk: IAutoMovieViewPart,
  eyeOrigin: AutoMovieVector3Tuple,
): AutoMovieVector2Tuple {
  const minStation: number = trunk.stations[0]!;
  const maxStation: number = trunk.stations.at(-1)!;
  let bestStation: number = minStation;
  let bestDistSq: number = Infinity;
  for (const s of trunk.stations) {
    const diff: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(
      eyeOrigin,
      trunk.axis.at(s).origin,
    );
    const distSq: number = AutoMovieGeometrySolidVector.dot(diff, diff);
    if (distSq < bestDistSq) {
      bestDistSq = distSq;
      bestStation = s;
    }
  }
  const halfStep: number = Math.min(0.5, (maxStation - minStation) * 0.25);
  const sA: number = Math.max(minStation, bestStation - halfStep);
  const sB: number = Math.min(maxStation, bestStation + halfStep);
  const span: number = sB - sA;
  let station: number = bestStation;
  if (span > 0) {
    const tangent: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.scale(
      AutoMovieGeometrySolidVector.sub(
        trunk.axis.at(sB).origin,
        trunk.axis.at(sA).origin,
      ),
      1 / span,
    );
    const tangentSq: number = AutoMovieGeometrySolidVector.dot(tangent, tangent);
    if (tangentSq > 0) {
      const offset: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(
        eyeOrigin,
        trunk.axis.at(bestStation).origin,
      );
      const rawStation: number =
        bestStation +
        AutoMovieGeometrySolidVector.dot(offset, tangent) / tangentSq;
      station = Math.min(Math.max(rawStation, minStation), maxStation);
    }
  }
  const frame: IAutoMovieLoftSectionFrame = trunk.axis.at(station);
  const local: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(
    eyeOrigin,
    frame.origin,
  );
  const phase: number = Math.atan2(
    AutoMovieGeometrySolidVector.dot(local, frame.v),
    AutoMovieGeometrySolidVector.dot(local, frame.u),
  );
  return [station, phase];
}

interface IProjectedHostAnchor {
  readonly chart: AutoMovieVector2Tuple;
  readonly targetY: number;
  readonly targetZ: number;
  readonly dsdy: number;
  readonly dsdz: number;
  readonly dpdy: number;
  readonly dpdz: number;
  readonly uuY: number;
  readonly uvY: number;
  readonly vvY: number;
  readonly uuZ: number;
  readonly uvZ: number;
  readonly vvZ: number;
}

function predictContinuationSeed(
  anchor: IProjectedHostAnchor,
  targetY: number,
  targetZ: number,
): AutoMovieVector2Tuple {
  const dy: number = targetY - anchor.targetY;
  const dz: number = targetZ - anchor.targetZ;
  const ds1: number = anchor.dsdy * dy + anchor.dsdz * dz;
  const dp1: number = anchor.dpdy * dy + anchor.dpdz * dz;
  if (!Number.isFinite(ds1) || !Number.isFinite(dp1)) return anchor.chart;
  let sPred: number = anchor.chart[0] + ds1;
  let pPred: number = anchor.chart[1] + dp1;
  const hy: number =
    anchor.uuY * ds1 * ds1 +
    2 * anchor.uvY * ds1 * dp1 +
    anchor.vvY * dp1 * dp1;
  const hz: number =
    anchor.uuZ * ds1 * ds1 +
    2 * anchor.uvZ * ds1 * dp1 +
    anchor.vvZ * dp1 * dp1;
  const ds2: number = -0.5 * (anchor.dsdy * hy + anchor.dsdz * hz);
  const dp2: number = -0.5 * (anchor.dpdy * hy + anchor.dpdz * hz);
  const stepBound: number = Math.max(Math.abs(ds1), Math.hypot(dy, dz));
  if (
    Number.isFinite(ds2) &&
    Number.isFinite(dp2) &&
    Math.abs(ds2) <= stepBound
  ) {
    sPred += ds2;
    pPred += dp2;
  }
  return [sPred, pPred];
}

function tryProject(
  surface: IAutoMovieSolidSurface,
  frontal: IAutoMovieHumanSegmentFrame,
  targetY: number,
  targetZ: number,
  seed: AutoMovieVector2Tuple,
): IProjectedHostAnchor | null {
  const ox: number = frontal.origin[0];
  const oy: number = frontal.origin[1];
  const oz: number = frontal.origin[2];
  const ay0: number = frontal.axes[1][0];
  const ay1: number = frontal.axes[1][1];
  const ay2: number = frontal.axes[1][2];
  const az0: number = frontal.axes[2][0];
  const az1: number = frontal.axes[2][1];
  const az2: number = frontal.axes[2][2];
  let station: number = seed[0];
  let phase: number = seed[1];
  for (let iteration: number = 0; iteration < 14; ++iteration) {
    const jet: IAutoMovieSolidSurface.IJet = humanCalibratedValue(
      surface.jet(station, phase),
    );
    const dx: number = jet.p[0] - ox;
    const dyWorld: number = jet.p[1] - oy;
    const dzWorld: number = jet.p[2] - oz;
    const y: number = ay0 * dx + ay1 * dyWorld + ay2 * dzWorld;
    const z: number = az0 * dx + az1 * dyWorld + az2 * dzWorld;
    const dy: number = y - targetY;
    const dz: number = z - targetZ;
    const uy: number = ay0 * jet.u[0] + ay1 * jet.u[1] + ay2 * jet.u[2];
    const uz: number = az0 * jet.u[0] + az1 * jet.u[1] + az2 * jet.u[2];
    const vy: number = ay0 * jet.v[0] + ay1 * jet.v[1] + ay2 * jet.v[2];
    const vz: number = az0 * jet.v[0] + az1 * jet.v[1] + az2 * jet.v[2];
    // Require positive Jacobian orientation to stay on the anterior facial hemisphere.
    const determinant: number = uy * vz - uz * vy;
    const resid: number = Math.hypot(dy, dz);
    if (resid < 1e-7) {
      if (!(determinant > 0)) return null;
      return {
        chart: [station, phase],
        targetY,
        targetZ,
        dsdy: vz / determinant,
        dsdz: -vy / determinant,
        dpdy: -uz / determinant,
        dpdz: uy / determinant,
        uuY: ay0 * jet.uu[0] + ay1 * jet.uu[1] + ay2 * jet.uu[2],
        uvY: ay0 * jet.uv[0] + ay1 * jet.uv[1] + ay2 * jet.uv[2],
        vvY: ay0 * jet.vv[0] + ay1 * jet.vv[1] + ay2 * jet.vv[2],
        uuZ: az0 * jet.uu[0] + az1 * jet.uu[1] + az2 * jet.uu[2],
        uvZ: az0 * jet.uv[0] + az1 * jet.uv[1] + az2 * jet.uv[2],
        vvZ: az0 * jet.vv[0] + az1 * jet.vv[1] + az2 * jet.vv[2],
      };
    }
    if (!(determinant > 0)) return null;
    const ds1: number = -(dy * vz - dz * vy) / determinant;
    const dp1: number = -(uy * dz - uz * dy) / determinant;
    const uuY: number = ay0 * jet.uu[0] + ay1 * jet.uu[1] + ay2 * jet.uu[2];
    const uvY: number = ay0 * jet.uv[0] + ay1 * jet.uv[1] + ay2 * jet.uv[2];
    const vvY: number = ay0 * jet.vv[0] + ay1 * jet.vv[1] + ay2 * jet.vv[2];
    const uuZ: number = az0 * jet.uu[0] + az1 * jet.uu[1] + az2 * jet.uu[2];
    const uvZ: number = az0 * jet.uv[0] + az1 * jet.uv[1] + az2 * jet.uv[2];
    const vvZ: number = az0 * jet.vv[0] + az1 * jet.vv[1] + az2 * jet.vv[2];
    const hy: number = uuY * ds1 * ds1 + 2 * uvY * ds1 * dp1 + vvY * dp1 * dp1;
    const hz: number = uuZ * ds1 * ds1 + 2 * uvZ * ds1 * dp1 + vvZ * dp1 * dp1;
    const ds2: number = (-0.5 * (hy * vz - hz * vy)) / determinant;
    const dp2: number = (-0.5 * (uy * hz - uz * hy)) / determinant;
    const step1Norm: number = Math.hypot(ds1, dp1);
    const step2Norm: number = Math.hypot(ds2, dp2);
    let ds: number = ds1;
    let dp: number = dp1;
    if (
      Number.isFinite(step2Norm) &&
      step2Norm <= 0.5 * step1Norm
    ) {
      ds = ds1 + ds2;
      dp = dp1 + dp2;
      // When the first-order residual is already < 1e-3 mm and the quadratic
      // curvature residual is < 1e-7 mm, the cubic Taylor remainder is O(1e-10)
      // — well below the 1e-7 mm projection tolerance without a 2nd jet call.
      if (
        resid < 1e-3 &&
        Math.hypot(hy, hz) < 1e-7 &&
        step2Norm < 1e-7
      ) {
        return {
          chart: [station + ds, phase + dp],
          targetY,
          targetZ,
          dsdy: vz / determinant,
          dsdz: -vy / determinant,
          dpdy: -uz / determinant,
          dpdz: uy / determinant,
          uuY,
          uvY,
          vvY,
          uuZ,
          uvZ,
          vvZ,
        };
      }
    }
    station += ds;
    phase += dp;
  }
  return null;
}

function projectOrThrow(
  surface: IAutoMovieSolidSurface,
  frontal: IAutoMovieHumanSegmentFrame,
  targetY: number,
  targetZ: number,
  seed: AutoMovieVector2Tuple,
): IProjectedHostAnchor {
  const result: IProjectedHostAnchor | null = tryProject(
    surface,
    frontal,
    targetY,
    targetZ,
    seed,
  );
  if (result === null)
    throw new Error("eyelid outline did not project onto the head surface");
  return result;
}

function prepareRadialLoop(
  loop: readonly AutoMovieVector2Tuple[],
): IPreparedRadialLoop {
  const count: number = loop.length;
  const ax: Float64Array = new Float64Array(count);
  const ay: Float64Array = new Float64Array(count);
  const ex: Float64Array = new Float64Array(count);
  const ey: Float64Array = new Float64Array(count);
  const cross: Float64Array = new Float64Array(count);
  const cumulativeAngles: Float64Array = new Float64Array(count + 1);
  let sign: 1 | -1 | 0 = 0;
  let monotone: boolean = count >= 3;
  let totalSweep: number = 0;
  for (let i: number = 0; i < count; ++i) {
    const a: AutoMovieVector2Tuple = loop[i]!;
    const b: AutoMovieVector2Tuple = loop[(i + 1) % count]!;
    const a0: number = a[0];
    const a1: number = a[1];
    const b0: number = b[0];
    const b1: number = b[1];
    ax[i] = a0;
    ay[i] = a1;
    ex[i] = b0 - a0;
    ey[i] = b1 - a1;
    cross[i] = a0 * ey[i]! - a1 * ex[i]!;
    if (monotone) {
      const crossAB: number = a0 * b1 - a1 * b0;
      if (Math.abs(crossAB) <= 1e-12) {
        monotone = false;
      } else {
        const edgeSign: 1 | -1 = crossAB > 0 ? 1 : -1;
        if (sign === 0) sign = edgeSign;
        else if (sign !== edgeSign) monotone = false;
        if (monotone) {
          const dotAB: number = a0 * b0 + a1 * b1;
          const stepAngle: number = Math.atan2(sign * crossAB, dotAB);
          if (!(stepAngle > 0 && stepAngle < Math.PI)) monotone = false;
          else {
            totalSweep += stepAngle;
            cumulativeAngles[i + 1] = totalSweep;
          }
        }
      }
    }
  }
  const monotoneSign: 1 | -1 | 0 =
    monotone && sign !== 0 && Math.abs(totalSweep - 2 * Math.PI) < 1e-6
      ? sign
      : 0;
  const startAngle: number =
    monotoneSign !== 0 ? Math.atan2(ay[0]!, ax[0]!) : 0;
  return {
    count,
    ax,
    ay,
    ex,
    ey,
    cross,
    monotoneSign,
    startAngle,
    cumulativeAngles,
    lastEdge: 0,
  };
}

function tryRadialEdge(
  loop: IPreparedRadialLoop,
  index: number,
  dx: number,
  dy: number,
): IRadialHit | null {
  const a0: number = loop.ax[index]!;
  const a1: number = loop.ay[index]!;
  const e0: number = loop.ex[index]!;
  const e1: number = loop.ey[index]!;
  const divisor: number = dx * e1 - dy * e0;
  if (Math.abs(divisor) < 1e-10) return null;
  const radius: number = loop.cross[index]! / divisor;
  const share: number = (a0 * dy - a1 * dx) / divisor;
  if (!(radius > 0 && share >= 0 && share < 1)) return null;
  return { radius, from: index, share };
}

function tryRadialEdgeRadius(
  loop: IPreparedRadialLoop,
  index: number,
  dx: number,
  dy: number,
): number {
  const a0: number = loop.ax[index]!;
  const a1: number = loop.ay[index]!;
  const e0: number = loop.ex[index]!;
  const e1: number = loop.ey[index]!;
  const divisor: number = dx * e1 - dy * e0;
  if (Math.abs(divisor) < 1e-10) return -1;
  const radius: number = loop.cross[index]! / divisor;
  const share: number = (a0 * dy - a1 * dx) / divisor;
  if (!(radius > 0 && share >= 0 && share < 1)) return -1;
  return radius;
}

function findMonotoneEdgeIndex(
  loop: IPreparedRadialLoop,
  dx: number,
  dy: number,
): number {
  const twoPi: number = 2 * Math.PI;
  let relative: number =
    loop.monotoneSign * (Math.atan2(dy, dx) - loop.startAngle);
  relative -= Math.floor(relative / twoPi) * twoPi;
  if (relative < 0) relative += twoPi;
  let lo: number = 0;
  let hi: number = loop.count - 1;
  while (lo < hi) {
    const mid: number = (lo + hi + 1) >> 1;
    if (loop.cumulativeAngles[mid]! <= relative) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}

function radialHitLinear(
  loop: IPreparedRadialLoop,
  dx: number,
  dy: number,
): IRadialHit {
  let hit: IRadialHit | null = null;
  for (let i: number = 0; i < loop.count; ++i) {
    const candidate: IRadialHit | null = tryRadialEdge(loop, i, dx, dy);
    if (candidate === null) continue;
    if (hit !== null)
      throw new Error("eyelid outline is not star-shaped about its rim centre");
    hit = candidate;
  }
  if (hit === null) throw new Error("eyelid outline misses its guide ray");
  return hit;
}

function radialHit(
  loop: IPreparedRadialLoop,
  dx: number,
  dy: number,
): IRadialHit {
  if (loop.monotoneSign !== 0) {
    const count: number = loop.count;
    const last: number = loop.lastEdge;
    const direct: IRadialHit | null = tryRadialEdge(loop, last, dx, dy);
    if (direct !== null) return direct;
    const nextIdx: number = last + 1 < count ? last + 1 : 0;
    const nextHit: IRadialHit | null = tryRadialEdge(loop, nextIdx, dx, dy);
    if (nextHit !== null) {
      loop.lastEdge = nextIdx;
      return nextHit;
    }
    const prevIdx: number = last > 0 ? last - 1 : count - 1;
    const prevHit: IRadialHit | null = tryRadialEdge(loop, prevIdx, dx, dy);
    if (prevHit !== null) {
      loop.lastEdge = prevIdx;
      return prevHit;
    }
    const located: number = findMonotoneEdgeIndex(loop, dx, dy);
    const locatedHit: IRadialHit | null = tryRadialEdge(loop, located, dx, dy);
    if (locatedHit !== null) {
      loop.lastEdge = located;
      return locatedHit;
    }
    const locatedNext: number = located + 1 < count ? located + 1 : 0;
    const locatedNextHit: IRadialHit | null = tryRadialEdge(
      loop,
      locatedNext,
      dx,
      dy,
    );
    if (locatedNextHit !== null) {
      loop.lastEdge = locatedNext;
      return locatedNextHit;
    }
    const locatedPrev: number = located > 0 ? located - 1 : count - 1;
    const locatedPrevHit: IRadialHit | null = tryRadialEdge(
      loop,
      locatedPrev,
      dx,
      dy,
    );
    if (locatedPrevHit !== null) {
      loop.lastEdge = locatedPrev;
      return locatedPrevHit;
    }
  }
  return radialHitLinear(loop, dx, dy);
}

function radialRadius(
  loop: IPreparedRadialLoop,
  dx: number,
  dy: number,
): number {
  if (loop.monotoneSign !== 0) {
    const count: number = loop.count;
    const last: number = loop.lastEdge;
    const direct: number = tryRadialEdgeRadius(loop, last, dx, dy);
    if (direct > 0) return direct;
    const nextIdx: number = last + 1 < count ? last + 1 : 0;
    const nextRadius: number = tryRadialEdgeRadius(loop, nextIdx, dx, dy);
    if (nextRadius > 0) {
      loop.lastEdge = nextIdx;
      return nextRadius;
    }
    const prevIdx: number = last > 0 ? last - 1 : count - 1;
    const prevRadius: number = tryRadialEdgeRadius(loop, prevIdx, dx, dy);
    if (prevRadius > 0) {
      loop.lastEdge = prevIdx;
      return prevRadius;
    }
    const located: number = findMonotoneEdgeIndex(loop, dx, dy);
    const locatedRadius: number = tryRadialEdgeRadius(loop, located, dx, dy);
    if (locatedRadius > 0) {
      loop.lastEdge = located;
      return locatedRadius;
    }
    const locatedNext: number = located + 1 < count ? located + 1 : 0;
    const locatedNextRadius: number = tryRadialEdgeRadius(
      loop,
      locatedNext,
      dx,
      dy,
    );
    if (locatedNextRadius > 0) {
      loop.lastEdge = locatedNext;
      return locatedNextRadius;
    }
    const locatedPrev: number = located > 0 ? located - 1 : count - 1;
    const locatedPrevRadius: number = tryRadialEdgeRadius(
      loop,
      locatedPrev,
      dx,
      dy,
    );
    if (locatedPrevRadius > 0) {
      loop.lastEdge = locatedPrev;
      return locatedPrevRadius;
    }
  }
  return radialHitLinear(loop, dx, dy).radius;
}

/**
 * Safeguarded Brent-Dekker root-finding on a verified sign-change bracket
 * (`fa <= 0`, `fb > 0`), following `scipy/optimize/Zeros/brentq.c` (`e29dcb65a2`).
 */
function solveBracketedRootBrent(
  evaluate: (x: number) => number,
  xa: number,
  fa: number,
  xb: number,
  fb: number,
): number {
  if (fa === 0) return xa;
  const xtol: number = 1e-11;
  const rtol: number = 1e-12;
  const maxIter: number = 64;
  let xpre: number = xa;
  let fpre: number = fa;
  let xcur: number = xb;
  let fcur: number = fb;
  let xblk: number = 0;
  let fblk: number = 0;
  let spre: number = 0;
  let scur: number = 0;
  for (let i: number = 0; i < maxIter; ++i) {
    if (fpre !== 0 && fcur !== 0 && (fpre < 0) !== (fcur < 0)) {
      xblk = xpre;
      fblk = fpre;
      spre = xcur - xpre;
      scur = spre;
    }
    if (Math.abs(fblk) < Math.abs(fcur)) {
      xpre = xcur;
      xcur = xblk;
      xblk = xpre;
      fpre = fcur;
      fcur = fblk;
      fblk = fpre;
    }
    const delta: number = (xtol + rtol * Math.abs(xcur)) / 2;
    const sbis: number = (xblk - xcur) / 2;
    if (fcur === 0 || Math.abs(sbis) < delta) return xcur;
    if (Math.abs(spre) > delta && Math.abs(fcur) < Math.abs(fpre)) {
      let stry: number;
      if (xpre === xblk) {
        stry = (-fcur * (xcur - xpre)) / (fcur - fpre);
      } else {
        const dpre: number = (fpre - fcur) / (xpre - xcur);
        const dblk: number = (fblk - fcur) / (xblk - xcur);
        stry =
          (-fcur * (fblk * dblk - fpre * dpre)) /
          (dblk * dpre * (fblk - fpre));
      }
      if (
        Number.isFinite(stry) &&
        2 * Math.abs(stry) < Math.min(Math.abs(spre), 3 * Math.abs(sbis) - delta)
      ) {
        spre = scur;
        scur = stry;
      } else {
        spre = sbis;
        scur = sbis;
      }
    } else {
      spre = sbis;
      scur = sbis;
    }
    xpre = xcur;
    fpre = fcur;
    if (Math.abs(scur) > delta) xcur += scur;
    else xcur += sbis > 0 ? delta : -delta;
    fcur = evaluate(xcur);
  }
  return xcur;
}
