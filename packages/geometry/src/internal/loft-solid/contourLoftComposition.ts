import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";
import { DEG2RAD } from "../rotation/quaternion/DEG2RAD";
import type { ILoftCell } from "./ILoftCell";
import type { ILoftClearRun } from "./ILoftClearRun";
import type { ILoftComposition } from "./ILoftComposition";
import type { LoftContourRestartReason } from "./LoftContourRestartReason";
import type { ILoftCrossing } from "./ILoftCrossing";
import type { ILoftFrame } from "./ILoftFrame";
import type { ILoftMesh } from "./ILoftMesh";
import type { ILoftSolid } from "./ILoftSolid";
import type { ILoftSolidReadCache } from "./ILoftSolidReadCache";
import type { ILoftSolidReading } from "./ILoftSolidReading";
import type { ILoftWindingEvidence } from "./ILoftWindingEvidence";
import { assertLoftBlendDetail } from "./assertLoftBlendDetail";
import { checkLoftManifold } from "./checkLoftManifold";
import { enterLoftFrame } from "./enterLoftFrame";
import { faceLoftCreases } from "./faceLoftCreases";
import { findActiveBlendDetail } from "./findActiveBlendDetail";
import { findClearLoftRuns } from "./findClearLoftRuns";
import { findFinestLoftDetail } from "./findFinestLoftDetail";
import { findLoftCrumbs } from "./findLoftCrumbs";
import { findTurnedLoftFaces } from "./findTurnedLoftFaces";
import { finishLoftSolidReading } from "./finishLoftSolidReading";
import { groupLoftSheets } from "./groupLoftSheets";
import { isSameLoftFrame } from "./isSameLoftFrame";
import { keepNearestLoftPlanes } from "./keepNearestLoftPlanes";
import { leaveLoftFrame } from "./leaveLoftFrame";
import { listLoftCellSkins } from "./listLoftCellSkins";
import { loftGridKey } from "./loftGridKey";
import { meetLoftPlanesWithin } from "./meetLoftPlanesWithin";
import { mendLoftFaces } from "./mendLoftFaces";
import { createNearestScratch } from "./createNearestScratch";
import { nearestLoftTriangle } from "./nearestLoftTriangle";
import { placeBeyondLoft } from "./placeBeyondLoft";
import { prepareLoftOwners } from "./prepareLoftOwners";
import { prepareLoftReturns } from "./prepareLoftReturns";
import { pruneLoftComposition } from "./pruneLoftComposition";
import { readLoftComposition } from "./readLoftComposition";
import { readLoftSolid } from "./readLoftSolid";
import { reflectLoftFrame } from "./reflectLoftFrame";
import { resolveLoftBlendDetail } from "./resolveLoftBlendDetail";
import { smoothLoftVertices } from "./smoothLoftVertices";
import { solveLoftPlanes } from "./solveLoftPlanes";
import { spliceClearLoftRuns } from "./spliceClearLoftRuns";
import { splitLoftFaces } from "./splitLoftFaces";
import { sumLoftPlanes } from "./sumLoftPlanes";
import { tellTurnedLoftTriangles } from "./tellTurnedLoftTriangles";
import { turnLoftFrame } from "./turnLoftFrame";
import { unfoldLoftFaces } from "./unfoldLoftFaces";
import { widestLoftRoom } from "./widestLoftRoom";

/**
 * Sizes from the middle of a cell that its pruned composition covers: half the
 * diagonal, and one more for a vertex that moves out of its cell.
 */
const BESIDE: number = Math.sqrt(3) / 2 + 1;

/** Share of a reading below which a part does not ask for its own fineness there. ESTIMATE: a fiftieth of a skin shows no detail. */
const LIGHT: number = 0.02;

/**
 * Sizes of a cell over the finest detail of its parts: the largest on a flat skin, the
 * largest where the skin turns, and the largest where two sheets lie close. They are
 * two octaves up, none, and two octaves down. A cell of just that size stays: sizes are
 * the finest detail times powers of two, which a double holds without rounding.
 *
 * Only sheets of which each belongs to one part alone ask for the last. A gap that a corner of
 * a cell of the detail could miss is filled by both of its skins. Where it ends the reading has
 * steps, and smaller cells would make folds of them.
 */
const COARSE = { flat: 4, turning: 1, parting: 1 / 4 } as const;

/**
 * Share of a cell by which a distance at its corner may leave the plane through its
 * middle. ESTIMATE: beyond half a cell another sheet lies in it, and the tenth more is
 * the bend of one sheet.
 */
const PLANE: number = 0.6;

/** Cosines of the turns within a cell at which it shrinks, at which it holds two sheets, and at which it holds a crease. ESTIMATES. */
const TURN = {
  bent: cosBinary64(10 * DEG2RAD),
  opposed: 0.5,
  creased: cosBinary64(40 * DEG2RAD),
} as const;

/**
 * Share of a cell by which a crossing may leave the plane that touches the surface nearest to the middle.
 * A surface that turns by less than `TURN.bent` on that way, half a diagonal at most, stays within the sine
 * of that angle. Farther off the surface climbs a step between two places that face alike.
 */
const STEP: number = Math.sqrt(3) / 2 * sinBinary64(10 * DEG2RAD);

/**
 * Contour a composition into one closed mesh.
 *
 * Dual contouring on an octree (Ju, Losasso, Schaefer and Warren 2002): every
 * smallest edge that crosses the surface makes a face between the cells around
 * it, so cells of different sizes meet without a crack. A cell that looked too
 * far from the surface comes back when such an edge lies on it, because a blend
 * can be steeper than a distance. Two sheets that pass
 * through one cell have a vertex each, so every edge joins two faces. Vertices
 * settle on the smooth surface along its gradient. Faces that then lie turned
 * over are laid out again, and joined otherwise where that does not help. The mesh
 * tells those that stay so, and the closed pieces too small for the cells, which get
 * no face.
 *
 * @param symmetric The composition is its own reflection across x = 0. Only one
 *   half is then read, and the mesh is that half and its exact reflection.
 */
export function contourLoftComposition(
  tree: ILoftComposition,
  symmetric: boolean = false,
): ILoftMesh {
  return contourLoftTree(tree, symmetric, true, [], 0, 0, 0);
}

function contourLoftTree(
  tree: ILoftComposition,
  symmetric: boolean,
  allowClearRuns: boolean,
  priorRestarts: readonly LoftContourRestartReason[],
  priorClearRunsFound: number,
  priorCollarProbesFailed: number,
  priorFacesDiscarded: number,
): ILoftMesh {
  const cellGatherStack: number[] = [];
  const cellGatherKept = new Int32Array(CELL_LEAF_CAP);
  const scratch = { nearest: createNearestScratch(), hit: new Float64Array(3) };
  const makeReadCache = (): ILoftSolidReadCache => ({
    count: 0,
    solids: [],
    frames: [],
    limits: [],
    readings: [],
    turns: [],
    nearests: [],
    clears: [],
    windSlot: new Float64Array(3),
  });
  const pointCache: ILoftSolidReadCache = makeReadCache();
  const centreCache: ILoftSolidReadCache = makeReadCache();
  const readBatch = (
    near: ILoftComposition, x: number, y: number, z: number, limit = Infinity,
    winds?: Map<ILoftComposition.IPart, ILoftWindingEvidence>, skipDeepInside = false,
    cache?: ILoftSolidReadCache,
  ) => {
    let useCache: ILoftSolidReadCache | undefined = cache;
    if (useCache === undefined && near.type !== "part") {
      pointCache.count = 0;
      useCache = pointCache;
    }
    return readLoftComposition(near, x, y, z, limit, winds, skipDeepInside, scratch, useCache);
  };
  const names: string[] = [];
  const placed: ILoftComposition.IPart[] = [];
  const placedSolids: ILoftSolid[] = [];
  const placedBoxList: number[] = [];
  const box: number[] = [
    Infinity,
    Infinity,
    Infinity,
    -Infinity,
    -Infinity,
    -Infinity,
  ];
  let solidUnit: number = Infinity;
  let blendUnit: number = Infinity;
  let hasLocalBlend: boolean = false;
  /** Coarsest and finest cell of the parts that were walked last. */
  let coarsest: number = 0;
  let finestSubtree: number = Infinity;
  // One walk collects the parts and prepares the tree for many readings. A blend holds the room between
  // its children, and a part a place outside from which its winding is counted.
  const rooted: ILoftComposition = (function seed(node: ILoftComposition): ILoftComposition {
    if (node.type !== "part") {
      assertLoftBlendDetail(node.detail);
      const cells: number[] = [];
      let subFinest: number = Infinity;
      const children: readonly ILoftComposition[] = node.children.map((child) => {
        const seeded: ILoftComposition = seed(child);
        cells.push(coarsest);
        if (finestSubtree < subFinest) subFinest = finestSubtree;
        return seeded;
      });
      coarsest = cells.reduce((most, cell) => Math.max(most, cell), 0);
      finestSubtree = subFinest;
      if (node.detail !== undefined) {
        if (node.detail < coarsest) hasLocalBlend = true;
        const local: number = resolveLoftBlendDetail(node.detail, subFinest);
        if (local < blendUnit) blendUnit = local;
      }
      return {
        type: node.type,
        radius: node.radius,
        ...(node.detail !== undefined && { detail: node.detail }),
        room: node.room ?? widestLoftRoom(cells, node.detail),
        children,
      };
    }
    const solid: ILoftSolid = node.solid;
    const part: ILoftComposition.IPart = node.middle ? node : { ...node, middle: placeBeyondLoft(solid) };
    names.push(node.name);
    placed.push(part);
    placedSolids.push(solid);
    coarsest = solid.detail;
    finestSubtree = solid.detail;
    solidUnit = Math.min(solidUnit, coarsest);
    // The skin rises above the triangles that the bounds hold. Beyond the grid its crossings
    // would find no cells and be lost.
    const { bounds: b, rise } = solid;
    let pMinX: number = Infinity;
    let pMinY: number = Infinity;
    let pMinZ: number = Infinity;
    let pMaxX: number = -Infinity;
    let pMaxY: number = -Infinity;
    let pMaxZ: number = -Infinity;
    for (let k = 0; k < 8; ++k) {
      const [wx, wy, wz] = leaveLoftFrame(
        node.frame,
        b[k & 1 ? 3 : 0]!,
        b[k & 2 ? 4 : 1]!,
        b[k & 4 ? 5 : 2]!,
      );
      if (wx - rise < pMinX) pMinX = wx - rise;
      if (wy - rise < pMinY) pMinY = wy - rise;
      if (wz - rise < pMinZ) pMinZ = wz - rise;
      if (wx + rise > pMaxX) pMaxX = wx + rise;
      if (wy + rise > pMaxY) pMaxY = wy + rise;
      if (wz + rise > pMaxZ) pMaxZ = wz + rise;
    }
    placedBoxList.push(pMinX, pMinY, pMinZ, pMaxX, pMaxY, pMaxZ);
    if (pMinX < box[0]!) box[0] = pMinX;
    if (pMinY < box[1]!) box[1] = pMinY;
    if (pMinZ < box[2]!) box[2] = pMinZ;
    if (pMaxX > box[3]!) box[3] = pMaxX;
    if (pMaxY > box[4]!) box[4] = pMaxY;
    if (pMaxZ > box[5]!) box[5] = pMaxZ;
    return part;
  })(tree);
  const placedBoxes: Float64Array = Float64Array.from(placedBoxList);

  // Cells are cubes at whole multiples of the finest size.
  // Retain explicit level sizes to avoid 32-bit bit-shift overflow and repeated octave scans.
  // Compute root span and `.31 * solidUnit` origin from `solidUnit` so optional local blend
  // refinement sub-octaves never rephase remote cells.
  let solidSpan: number = 1;
  let solidOctaves: number = 0;
  // Scale by 0.5 before subtracting opposite extents so binary64 width cannot overflow prematurely.
  const halfRoom: number = solidUnit + Math.max(
    0.5 * box[3]! - 0.5 * box[0]!,
    0.5 * box[4]! - 0.5 * box[1]!,
    0.5 * box[5]! - 0.5 * box[2]!,
  );
  // Reject non-representable grid extents before entering the doubling loop.
  if (halfRoom === Infinity) {
    throw new RangeError("Loft composition extent exceeds binary64 grid representability.");
  }
  while (0.5 * solidSpan * solidUnit < halfRoom) {
    const next: number = solidSpan * 2;
    // Prevent non-terminating doubling when span or span * solidUnit overflows binary64.
    if (next === Infinity || next * solidUnit === Infinity) {
      throw new RangeError("Loft composition grid span exceeds binary64 grid representability.");
    }
    solidSpan = next;
    ++solidOctaves;
  }
  let subDiv: number = 1;
  let extraOctaves: number = 0;
  while (blendUnit < solidUnit / subDiv && subDiv < 4) {
    subDiv *= 2;
    ++extraOctaves;
  }
  const unit: number = solidUnit / subDiv;
  const span: number = solidSpan * subDiv;
  if (span === Infinity || span * unit === Infinity) {
    throw new RangeError("Loft composition grid span exceeds binary64 grid representability.");
  }
  const maxOctave: number = solidOctaves + extraOctaves;
  const levelSizes: number[] = [1];
  for (let o: number = 1; o <= maxOctave; ++o) levelSizes.push(levelSizes[o - 1]! * 2);
  const origin: number[] = [0, 1, 2].map(
    // Aside of the middle by an uneven share of a cell, so that a face through the middle of a body lies on no side of a cell.
    (a) => 0.5 * box[a]! + 0.5 * box[a + 3]! - (solidSpan * solidUnit) / 2 + 0.31 * solidUnit,
  );
  // The plane that reflects a symmetric body parts cells from cells.
  if (symmetric) origin[0] = -(solidSpan * solidUnit) / 2;
  const ox: number = origin[0]!;
  const oy: number = origin[1]!;
  const oz: number = origin[2]!;
  const from0: number = symmetric ? span / 2 : 0;
  const wide: number = span + 1;
  const { encode: gridKey, decode: decodeGridKey } = loftGridKey(wide);
  // Every cell reads what is left of the composition around it.
  const read = (
    near: ILoftComposition, x: number, y: number, z: number, limit: number,
  ): ILoftComposition.IReading | null =>
    readBatch(
      near,
      ox + x * unit,
      oy + y * unit,
      oz + z * unit,
      limit,
    );
  const corners: Map<number | string, number> = new Map();
  const height = (
    near: ILoftComposition,
    x: number,
    y: number,
    z: number,
    size: number,
  ): number => {
    const key: number | string = gridKey(x, y, z);
    let value: number | undefined = corners.get(key);
    if (value === undefined) {
      const limit: number = 2 * size * unit;
      if (near.type === "part") {
        if (near.root === null) {
          value = -Infinity;
        } else {
          const wx: number = ox + x * unit;
          const wy: number = oy + y * unit;
          const wz: number = oz + z * unit;
          let lx: number = wx;
          let ly: number = wy;
          let lz: number = wz;
          const frame = near.frame;
          if (frame !== null) {
            const { axes: [p, q, r], origin: fo } = frame;
            const a: number = wx - fo[0];
            const b: number = wy - fo[1];
            const c: number = wz - fo[2];
            lx = p[0] * a + p[1] * b + p[2] * c;
            ly = q[0] * a + q[1] * b + q[2] * c;
            lz = r[0] * a + r[1] * b + r[2] * c;
          }
          const solidReading: ILoftSolidReading | null = readLoftSolid(
            near,
            lx,
            ly,
            lz,
            limit,
            undefined,
            false,
            scratch,
          );
          value =
            solidReading !== null && solidReading.distance < limit
              ? solidReading.distance
              : Infinity;
        }
      } else {
        value = read(near, x, y, z, limit)?.distance ?? Infinity;
      }
      corners.set(key, value);
    }
    return value;
  };
  const placeOf: (part: ILoftComposition.IPart) => number = prepareLoftOwners(
    placed,
  );
  // Octave-indexed tables keep grid keys exact across all representable spans.
  const crossingsByOctAxis: Map<number | string, number[] | null>[] = Array.from(
    { length: 3 * (maxOctave + 1) },
    () => new Map(),
  );
  // Call-local scratch for single-part crossing hint & empty-ball winding reuse.
  const crossingHit: Float64Array = new Float64Array(3);
  const crossingWind: Float64Array = new Float64Array(3);
  const crossingCursor: {
    solid: ILoftSolid;
    root: number | null;
    middle: ILoftComposition.IPart["middle"];
    middleClear: number | undefined;
    leaves: Int32Array | undefined;
    reach: number | undefined;
    hint: number | undefined;
  } = {
    solid: placedSolids[0]!,
    root: null,
    middle: undefined,
    middleClear: undefined,
    leaves: undefined,
    reach: undefined,
    hint: undefined,
  };
  const crossing = (
    near: ILoftComposition,
    x: number,
    y: number,
    z: number,
    axis: number,
    size: number,
    oct: number,
  ): number[] | null => {
    const table: Map<number | string, number[] | null> = crossingsByOctAxis[3 * oct +
      axis]!;
    const key: number | string = gridKey(x, y, z);
    const known: number[] | null | undefined = table.get(key);
    if (known !== undefined) return known;
    const start: number = height(near, x, y, z, size);
    const end: number = height(
      near,
      axis === 0 ? x + size : x,
      axis === 1 ? y + size : y,
      axis === 2 ? z + size : z,
      size,
    );
    let result: number[] | null = null;
    if (start < 0 !== end < 0) {
      let px: number = x;
      let py: number = y;
      let pz: number = z;
      const baseCoord: number = axis === 0 ? x : axis === 1 ? y : z;
      let [low, high, below, above] = [0, 1, start, end];
      // A chord may have a second, opposing sheet closer to one end.
      // Keep the signed bracket and bisect only if the secant touched
      // that sheet. Halving to CROSSED of a cell suffices for a distance.
      const inward = start >= 0;
      const limit: number = 2 * size * unit;
      if (near.type === "part" && near.root !== null) {
        crossingCursor.solid = near.solid;
        crossingCursor.root = near.root;
        crossingCursor.middle = near.middle;
        crossingCursor.middleClear = near.middleClear;
        crossingCursor.leaves = near.leaves;
        crossingCursor.reach = near.reach;
        crossingCursor.hint = near.hint;
        const frame = near.frame;
        let solidReading: ILoftSolidReading | null = null;
        let prevWx: number = 0;
        let prevWy: number = 0;
        let prevWz: number = 0;
        let prevClear: number = 0;
        let prevTurns: number = 0;
        for (let step = 0;; ++step) {
          const share: number = step < 2 && Math.abs(above - below) < Infinity
            ? Math.min(1 - RIM, Math.max(RIM, below / (below - above)))
            : 0.5;
          const at: number = low + share * (high - low);
          const moved: number = baseCoord + at * size;
          if (axis === 0) px = moved;
          else if (axis === 1) py = moved;
          else pz = moved;
          const wx: number = ox + px * unit;
          const wy: number = oy + py * unit;
          const wz: number = oz + pz * unit;
          let lx: number = wx;
          let ly: number = wy;
          let lz: number = wz;
          if (frame !== null) {
            const { axes: [p, q, r], origin: fo } = frame;
            const a: number = wx - fo[0];
            const b: number = wy - fo[1];
            const c: number = wz - fo[2];
            lx = p[0] * a + p[1] * b + p[2] * c;
            ly = q[0] * a + q[1] * b + q[2] * c;
            lz = r[0] * a + r[1] * b + r[2] * c;
          }
          const nearest: number = nearestLoftTriangle(
            crossingCursor,
            lx,
            ly,
            lz,
            limit,
            crossingHit,
            crossingCursor.solid,
            scratch.nearest,
          );
          if (nearest >= 0) crossingCursor.hint = nearest;
          // Certify winding across consecutive secant steps via dual empty-ball overlap
          // while preserving `crossingCursor.middle = near.middle` for pruned `leaves` soundness.
          let knownTurns: number | undefined;
          const bestSq: number = crossingHit[0]!;
          if (prevClear > 0) {
            const dx: number = lx - prevWx;
            const dy: number = ly - prevWy;
            const dz: number = lz - prevWz;
            const d2: number = dx * dx + dy * dy + dz * dz;
            const pc2: number = prevClear * prevClear;
            if (pc2 < Infinity && d2 < pc2 * (1 - 1e-12)) {
              knownTurns = prevTurns;
            } else if (bestSq > 0 && bestSq < Infinity) {
              const rSum: number = prevClear + Math.sqrt(bestSq);
              const rSum2: number = rSum * rSum;
              if (rSum2 < Infinity && d2 < rSum2 * (1 - 1e-11)) {
                knownTurns = prevTurns;
              }
            }
          }
          crossingWind[1] = -2;
          crossingWind[2] = 0;
          const nextReading: ILoftSolidReading | null = finishLoftSolidReading(
            crossingCursor,
            lx,
            ly,
            lz,
            nearest,
            bestSq,
            crossingHit[1]!,
            crossingHit[2]!,
            knownTurns,
            knownTurns === undefined ? crossingWind : undefined,
            false,
            scratch.nearest,
          );
          if (
            knownTurns === undefined &&
            crossingWind[1]! >= -1 &&
            Number.isInteger(crossingWind[0]) &&
            crossingWind[2]! > 0
          ) {
            prevWx = lx;
            prevWy = ly;
            prevWz = lz;
            prevTurns = crossingWind[0]!;
            prevClear = crossingWind[2]!;
          }
          if (nextReading === null || nextReading.distance >= limit) {
            solidReading = null;
            break;
          }
          solidReading = nextReading;
          if (solidReading.distance < 0 === start < 0)
            [low, below] = [at, solidReading.distance];
          else [high, above] = [at, solidReading.distance];
          const close = Math.abs(solidReading.distance) < CROSSED * size * unit;
          if (step === 0 && !close) continue;
          const [rn0, rn1, rn2] =
            frame !== null
              ? turnLoftFrame(frame, ...solidReading.normal)
              : solidReading.normal;
          const nLen: number = hypotBinary64(rn0, rn1, rn2) || 1;
          slopeScratch[0] = rn0 / nLen;
          slopeScratch[1] = rn1 / nLen;
          slopeScratch[2] = rn2 / nLen;
          if (inward ? slopeScratch[axis]! < 0 : slopeScratch[axis]! > 0) break;
          if (high - low <= CROSSED) break;
        }
        if (solidReading !== null) {
          const nx: number = slopeScratch[0]!;
          const ny: number = slopeScratch[1]!;
          const nz: number = slopeScratch[2]!;
          const shift: number = solidReading.distance / unit;
          result = [
            px - shift * nx,
            py - shift * ny,
            pz - shift * nz,
            nx,
            ny,
            nz,
            near.solid.detail,
            placeOf(near),
          ];
        } else result = [px, py, pz, 0, 0, 0, Infinity];
      } else {
        let reading: ILoftComposition.IReading | null = null;
        for (let step = 0;; ++step) {
          const share: number = step < 2 && Math.abs(above - below) < Infinity
            ? Math.min(1 - RIM, Math.max(RIM, below / (below - above)))
            : 0.5;
          const at: number = low + share * (high - low);
          const moved: number = baseCoord + at * size;
          if (axis === 0) px = moved;
          else if (axis === 1) py = moved;
          else pz = moved;
          reading = read(near, px, py, pz, limit);
          if (!reading) break;
          if (reading.distance < 0 === start < 0)
            [low, below] = [at, reading.distance];
          else [high, above] = [at, reading.distance];
          const close = Math.abs(reading.distance) < CROSSED * size * unit;
          if (step === 0 && !close) continue;
          slopeInto(reading, slopeScratch);
          if (inward ? slopeScratch[axis]! < 0 : slopeScratch[axis]! > 0) break;
          if (high - low <= CROSSED) break;
        }
        if (reading) {
          const nx: number = slopeScratch[0]!;
          const ny: number = slopeScratch[1]!;
          const nz: number = slopeScratch[2]!;
          const shift: number = reading.distance / unit;
          // The last reading moves the crossing plane the rest of the way.
          // Filter contributing parts once to compute both finest detail and owner list.
          result = [
            px - shift * nx,
            py - shift * ny,
            pz - shift * nz,
            nx,
            ny,
            nz,
            Infinity,
          ];
          let finest: number = Infinity;
          for (let i: number = 0; i < reading.parts.length; ++i) {
            const entry = reading.parts[i]!;
            if (Math.abs(entry.weight) > LIGHT) {
              const detail: number = entry.part.solid.detail;
              if (detail < finest) finest = detail;
              result.push(placeOf(entry.part));
            }
          }
          result[6] = finest;
        } else result = [px, py, pz, 0, 0, 0, Infinity];
      }
    }
    table.set(key, result);
    return result;
  };

  const dividedByOct: Set<number | string>[] = Array.from(
    { length: maxOctave + 1 },
    () => new Set(),
  );
  const leavesByOct: Map<number | string, ILoftCell>[] = Array.from(
    { length: maxOctave + 1 },
    () => new Map(),
  );
  /**
   * Whether a cell is too large for a crossing on its rim: the surface turns on the way there or climbs a
   * step. Where two sheets meet, cells shrink two octaves further to keep them apart.
   */
  const tooLarge = (
    // Distance and normal at the middle, the finest detail there, the size over it down to which two sheets are parted, and the minimum cell size floor.
    [distance, fx, fy, fz, finest, parting, floor]: readonly [number, number, number, number, number, number, number],
    [x, y, z]: ILoftCell["corner"], size: number, mark: readonly number[],
  ): boolean => {
    const turn: number = fx * mark[3]! + fy * mark[4]! + fz * mark[5]!;
    const off: number = Math.abs(distance / unit
      + fx * (mark[0]! - x - size / 2) + fy * (mark[1]! - y - size / 2) + fz * (mark[2]! - z - size / 2));
    return (turn < TURN.bent || off > STEP * size) &&
      // A mark ends with the parts that shape the surface there.
      size * unit > Math.max(
        (turn < TURN.opposed && mark.length === 8 ? parting : COARSE.turning) * Math.min(finest, mark[6]!),
        floor,
      );
  };
  /** Cells whose middle looks too far from the surface (codes only, without retaining pruned trees). */
  const passedByOct: Set<number | string>[] = Array.from(
    { length: maxOctave + 1 },
    () => new Set(),
  );
  const placedCharts: (Float64Array | undefined)[] = new Array<undefined>(placed.length);
  const chartsOf = (owner: number): Float64Array => {
    let table: Float64Array | undefined = placedCharts[owner];
    if (table === undefined) {
      table = placedSolids[owner]!.charts;
      placedCharts[owner] = table;
    }
    return table;
  };
  const slopeScratch: Float64Array = new Float64Array(3);
  const centerWinds: Map<ILoftComposition.IPart, ILoftWindingEvidence> = new Map();
  // Certify off-plane single-leaf clear runs for multi-part compositions so interior
  // octree cells can be skipped and replaced with direct grid cores + m+n collars.
  const clearRuns: readonly ILoftClearRun[] =
    allowClearRuns && placed.length > 1
      ? findClearLoftRuns(
          rooted,
          placed,
          symmetric,
          solidUnit,
          chartsOf,
          placedSolids,
          placedBoxes,
        )
      : [];
  const clearRunsBySolid: Map<ILoftSolid, number[]> = new Map();
  for (let rIdx: number = 0; rIdx < clearRuns.length; ++rIdx) {
    const runSolid: ILoftSolid = placedSolids[clearRuns[rIdx]!.owner]!;
    let list: number[] | undefined = clearRunsBySolid.get(runSolid);
    if (list === undefined) {
      list = [];
      clearRunsBySolid.set(runSolid, list);
    }
    list.push(rIdx);
  }
  const skippedByRun: Uint8Array = new Uint8Array(clearRuns.length);
  let cellsSkipped: number = 0;
  const divide = (
    around: ILoftComposition,
    x: number,
    y: number,
    z: number,
    size: number,
    oct: number,
  ): void => {
    if (x + size <= from0) return;
    const isPart: boolean = around.type === "part";
    if (around.type === "part" && around.root === null) {
      passedByOct[oct]!.add(gridKey(x, y, z));
      return;
    }
    const cx: number = ox + (x + size / 2) * unit;
    const cy: number = oy + (y + size / 2) * unit;
    const cz: number = oz + (z + size / 2) * unit;
    if (
      clearRuns.length > 0 &&
      around.type === "part" &&
      around.root !== null
    ) {
      const aroundSolid: ILoftSolid = around.solid;
      if (size * unit <= 2 * aroundSolid.detail) {
        const candidates: number[] | undefined = clearRunsBySolid.get(aroundSolid);
        if (candidates !== undefined) {
          const side: number = size * unit;
          for (let cIdx: number = 0; cIdx < candidates.length; ++cIdx) {
            const rIdx: number = candidates[cIdx]!;
            const run: ILoftClearRun = clearRuns[rIdx]!;
            if (
              isSameLoftFrame(run.part.frame, around.frame) &&
              run.canSkipCell(cx, cy, cz, side, unit)
            ) {
              skippedByRun[rIdx] = 1;
              ++cellsSkipped;
              return;
            }
          }
        }
      }
    }
    // A single part is 1-Lipschitz up to its curvature lift `rise`, so no point of the
    // cell can cross zero beyond half the diagonal plus `2 * rise`. A blend is steeper.
    const blendReach: number = Math.sqrt(3) / 2 * STEEPEST * size * unit;
    const reach: number =
      around.type === "part"
        ? Math.min(
            blendReach,
            (Math.sqrt(3) / 2 * size * unit + 2 * around.solid.rise) * (1 + 1e-9),
          )
        : blendReach;
    // A child cell strictly inside its parent part's certified empty sphere cannot cross zero.
    if (
      around.type === "part" &&
      around.middle !== undefined &&
      around.middleClear !== undefined &&
      around.middleClear > 0
    ) {
      let lx: number = cx;
      let ly: number = cy;
      let lz: number = cz;
      const frame = around.frame;
      if (frame !== null) {
        const { axes: [p, q, r], origin: fo } = frame;
        const a: number = cx - fo[0];
        const b: number = cy - fo[1];
        const c: number = cz - fo[2];
        lx = p[0] * a + p[1] * b + p[2] * c;
        ly = q[0] * a + q[1] * b + q[2] * c;
        lz = r[0] * a + r[1] * b + r[2] * c;
      }
      const md: number = hypotBinary64(
        lx - around.middle.x,
        ly - around.middle.y,
        lz - around.middle.z,
      );
      if (around.middleClear - md - around.solid.rise > reach * (1 + 1e-9)) {
        passedByOct[oct]!.add(gridKey(x, y, z));
        return;
      }
    }
    centerWinds.clear();
    // Capture call-local solid readings at `(cx, cy, cz)` when local blend probing may run,
    // so `findActiveBlendDetail` evaluates `baseNode`/`cutterNode` explicitly with zero duplicate BVH work.
    let activeCentreCache: ILoftSolidReadCache | undefined;
    if (hasLocalBlend && !isPart) {
      centreCache.count = 0;
      activeCentreCache = centreCache;
    }
    // For a single part, no triangle within reach * (1 + 1e-12) + rise guarantees |distance| > reach
    // even inside, skipping the unbounded root-0 retry.
    const centre: ILoftComposition.IReading | null = readBatch(
      around,
      cx,
      cy,
      cz,
      isPart ? reach * (1 + 1e-12) : reach,
      centerWinds,
      isPart,
      activeCentreCache,
    );
    if (!centre || Math.abs(centre.distance) > reach) {
      centerWinds.clear();
      passedByOct[oct]!.add(gridKey(x, y, z));
      return;
    }
    // Queries in the cell and beside it look two sizes far.
    const near: ILoftComposition =
      pruneLoftComposition(
        around,
        cx,
        cy,
        cz,
        BESIDE * size * unit,
        2 * size * unit,
        centerWinds,
      ) ?? around;
    centerWinds.clear();
    // Cells shrink to the finest detail where the surface turns inside them.
    let finest: number = Infinity;
    let shaping: number = 0;
    for (const { part, weight } of centre.parts)
      if (Math.abs(weight) > LIGHT) {
        finest = Math.min(finest, part.solid.detail);
        ++shaping;
      }
    const parting: number = shaping > 1 ? COARSE.turning : COARSE.parting;
    const side: number = size * unit;
    if (near.type !== "part" && side <= COARSE.flat * finest)
      finest = findFinestLoftDetail(near, cx, cy, cz, side, Math.sqrt(3) / 2 * side, finest, solidUnit, COARSE.turning);
    slopeInto(centre, slopeScratch);
    const fx: number = slopeScratch[0]!;
    const fy: number = slopeScratch[1]!;
    const fz: number = slopeScratch[2]!;
    let split: boolean = side > COARSE.flat * finest || x < from0;
    const checkSplit = (
      effectiveFinest: number,
      floor: number,
      alreadyCheckedCorners: boolean,
      alreadyCheckedEdges: boolean,
    ): { readonly checkedCorners: boolean; readonly checkedEdges: boolean } => {
      const middle: readonly [number, number, number, number, number, number, number] = [
        centre.distance,
        fx,
        fy,
        fz,
        effectiveFinest,
        parting,
        floor,
      ];
      const minDetail: number = Math.min(effectiveFinest, minDetailOf(near));
      const checkCorners: boolean = side > Math.max(parting * effectiveFinest, floor);
      const checkEdges: boolean = side > Math.max(parting * minDetail, floor);
      if (checkCorners || checkEdges) {
        // Ephemeral cell-scoped candidate leaf packet for single-part cells whose
        // wider pruned tree exceeded LEAF_LIST_CAP (never retained in leavesByOct).
        let cellNear: ILoftComposition = near;
        if (
          near.type === "part" &&
          near.root !== null &&
          near.leaves === undefined &&
          near.middle !== undefined
        ) {
          const cellReach: number =
            (Math.sqrt(3) / 2 * side + 2 * side + near.solid.rise) * (1 + 1e-9);
          const cellLeaves: Int32Array | undefined = gatherCellLeaves(
            near.solid.bounds,
            near.solid.nodes,
            near.root,
            near.middle.x,
            near.middle.y,
            near.middle.z,
            cellReach,
            cellGatherStack,
            cellGatherKept,
          );
          if (cellLeaves !== undefined)
            cellNear = { ...near, leaves: cellLeaves, reach: cellReach };
        }
        const halfSize: number = size / 2;
        // A gap or a wall thinner than the cell may lie between its edges. The
        // distances at the corners then leave the plane through the centre.
        if (checkCorners && !alreadyCheckedCorners) {
          for (let k = 0; k < 8 && !split; ++k) {
            const dx: number = k & 1 ? size : 0;
            const dy: number = k & 2 ? size : 0;
            const dz: number = k & 4 ? size : 0;
            const level: number = centre.distance
              + unit * (fx * (dx -
                halfSize) +
                fy * (dy -
                halfSize) +
                fz * (dz -
                halfSize));
            const actual: number = height(cellNear, x + dx, y + dy, z + dz, size);
            split = Math.abs(actual - level) > PLANE * side
              && Math.min(Math.abs(actual), Math.abs(centre.distance)) < PLANE * side;
          }
        }
        if (checkEdges && !split && !alreadyCheckedEdges) {
          for (let axis = 0; axis < 3 && !split; ++axis)
            for (let k = 0; k < 4 && !split; ++k) {
              const d1: number = k & 1 ? size : 0;
              const d2: number = k & 2 ? size : 0;
              const ex: number = axis === 0 ? x : axis === 1 ? x + d2 : x + d1;
              const ey: number = axis === 1 ? y : axis === 2 ? y + d2 : y + d1;
              const ez: number = axis === 2 ? z : axis === 0 ? z + d2 : z + d1;
              const mark: number[] | null = crossing(
                cellNear,
                ex,
                ey,
                ez,
                axis,
                size,
                oct,
              );
              split = mark !== null && tooLarge(middle, [x, y, z], size, mark);
            }
        }
      }
      return {
        checkedCorners: alreadyCheckedCorners || checkCorners,
        checkedEdges: alreadyCheckedEdges || (checkEdges && !split),
      };
    };
    if (!split && size > 1) {
      const checked = checkSplit(finest, solidUnit, false, false);
      // Only probe active local blend boundaries when the pruned cell tree actually carries
      // an opted-in `detail` node and would otherwise stop at `finest`.
      if (!split && hasLocalBlend && near.type !== "part" && hasBlendDetail(near)) {
        const activeBlendDetail: number = findActiveBlendDetail(
          near,
          side,
          Math.sqrt(3) / 2 * side,
          finest,
          STEEPEST,
          (sub, lim) => readBatch(sub, cx, cy, cz, lim, undefined, false, activeCentreCache),
        );
        if (activeBlendDetail < finest) {
          split = side > COARSE.flat * activeBlendDetail;
          if (!split) {
            checkSplit(activeBlendDetail, 0, checked.checkedCorners, false);
          }
        }
      }
    }
    if (!split) {
      leavesByOct[oct]!.set(gridKey(x, y, z), {
        corner: [x, y, z],
        size,
        octave: oct,
        near,
      });
      return;
    }
    const half: number = size / 2;
    dividedByOct[oct]!.add(gridKey(x, y, z));
    // The middle of a cell is a corner of all of its parts, and it is read already.
    corners.set(
      gridKey(x + half, y + half, z + half),
      centre.distance,
    );
    for (let k = 0; k < 8; ++k)
      divide(near, x + (k & 1 ? half : 0), y + (k & 2 ? half : 0), z + (k & 4 ? half : 0), half, oct - 1);
  };
  divide(rooted, 0, 0, 0, span, maxOctave);

  const positions: number[] = [];
  const normals: number[] = [];
  const reaches: number[] = [];
  /** Cell of every vertex: its middle and what is left of the composition there. */
  const homes: [number, number, number, ILoftComposition][] = [];
  const faces: number[][] = [];
  // Whether the surface has a crease within a vertex's cell.
  const creased: boolean[] = [];
  /** Skins that cross in the cell of a vertex on a crease, and the widest round between them. */
  const skinsOf: Map<number, ReturnType<typeof listLoftCellSkins>> = new Map();
  const maxLookLimit: number = span * unit;
  const landHit: Float64Array = new Float64Array(3);
  const landWind: Float64Array = new Float64Array(3);
  let landHints: Int32Array | null = null;
  const landCursor: {
    solid: ILoftSolid;
    root: number | null;
    middle: ILoftComposition.IPart["middle"];
    middleClear: number | undefined;
    leaves: Int32Array | undefined;
    reach: number | undefined;
    hint: number | undefined;
  } = {
    solid: placedSolids[0]!,
    root: null,
    middle: undefined,
    middleClear: undefined,
    leaves: undefined,
    reach: undefined,
    hint: undefined,
  };
  /** Read the composition at a vertex. */
  const look = (id: number): ILoftComposition.IReading => {
    const o: number = 3 * id;
    const ax: number = positions[o]!;
    const ay: number = positions[o + 1]!;
    const az: number = positions[o + 2]!;
    const home = homes[id]!;
    const reach: number = reaches[id]!;
    const maxDist: number = BESIDE / 2 * reach;
    const dx: number = ax - home[0];
    const dy: number = ay - home[1];
    const dz: number = az - home[2];
    const d2: number = dx * dx + dy * dy + dz * dz;
    const maxD2: number = maxDist * maxDist;
    const beside: boolean = d2 < Infinity && maxD2 > 0 && maxD2 < Infinity
      ? d2 < maxD2
      : hypotBinary64(dx, dy, dz) < maxDist;
    // Evening out may carry a vertex on a crease farther than its cell reaches.
    const local: ILoftComposition.IReading | null = readBatch(
      beside ? home[3] : rooted,
      ax,
      ay,
      az,
      reach,
    );
    if (local !== null) return local;
    // Widen the search limit progressively on `rooted` so distant parts stay AABB-culled.
    // A returned reading with `distance < limit` is mathematically identical to `limit = Infinity`.
    for (let limit: number = 2 * reach; limit < maxLookLimit; limit *= 4) {
      const widened: ILoftComposition.IReading | null = readBatch(
        rooted,
        ax,
        ay,
        az,
        limit,
      );
      if (widened !== null && widened.distance < limit) return widened;
    }
    // Without a limit nothing is too far for an answer.
    return readBatch(rooted, ax, ay, az) as ILoftComposition.IReading;
  };
  /**
   * Bring a vertex onto the surface along its gradient. A vertex that evens out
   * afterwards leaves the surface again, so one step is enough before that.
   */
  const land = (
    id: number,
    steps: number = STEPS,
  ): ILoftComposition.IReading => {
    const o: number = 3 * id;
    // Cells reach two sizes far.
    const reach: number = reaches[id]!;
    const landed: number = (LANDED * reach) / 2;
    const home = homes[id]!;
    const homeNode: ILoftComposition = home[3];
    if (homeNode.type === "part" && homeNode.root !== null) {
      const homePart: ILoftComposition.IPart = homeNode;
      const frame = homePart.frame;
      const maxDist: number = (BESIDE / 2) * reach;
      const maxD2: number = maxDist * maxDist;
      const directTol: number = landed * (DIRECT / LANDED);
      let prevWx: number = 0;
      let prevWy: number = 0;
      let prevWz: number = 0;
      let prevClear: number = 0;
      let prevTurns: number = 0;
      const readLocalSingle = (ax: number, ay: number, az: number): ILoftSolidReading | null => {
        const dx: number = ax - home[0];
        const dy: number = ay - home[1];
        const dz: number = az - home[2];
        const d2: number = dx * dx + dy * dy + dz * dz;
        const beside: boolean = d2 < Infinity && maxD2 > 0 && maxD2 < Infinity
          ? d2 < maxD2
          : hypotBinary64(dx, dy, dz) < maxDist;
        if (!beside) return null;
        let lx: number = ax;
        let ly: number = ay;
        let lz: number = az;
        if (frame !== null) {
          const { axes: [p, q, r], origin: fo } = frame;
          const a: number = ax - fo[0];
          const b: number = ay - fo[1];
          const c: number = az - fo[2];
          lx = p[0] * a + p[1] * b + p[2] * c;
          ly = q[0] * a + q[1] * b + q[2] * c;
          lz = r[0] * a + r[1] * b + r[2] * c;
        }
        landCursor.solid = homePart.solid;
        landCursor.root = homePart.root;
        landCursor.middle = homePart.middle;
        landCursor.middleClear = homePart.middleClear;
        landCursor.leaves = homePart.leaves;
        landCursor.reach = homePart.reach;
        const savedHint: number = landHints !== null ? landHints[id]! : -1;
        landCursor.hint = savedHint >= 0 ? savedHint : homePart.hint;
        const nearest: number = nearestLoftTriangle(
          landCursor,
          lx,
          ly,
          lz,
          reach,
          landHit,
          homePart.solid,
          scratch.nearest,
        );
        if (nearest >= 0 && landHints !== null) landHints[id] = nearest;
        let knownTurns: number | undefined;
        const bestSq: number = landHit[0]!;
        if (prevClear > 0) {
          const wdx: number = lx - prevWx;
          const wdy: number = ly - prevWy;
          const wdz: number = lz - prevWz;
          const wd2: number = wdx * wdx + wdy * wdy + wdz * wdz;
          const pc2: number = prevClear * prevClear;
          if (pc2 < Infinity && wd2 < pc2 * (1 - 1e-12)) {
            knownTurns = prevTurns;
          } else if (bestSq > 0 && bestSq < Infinity) {
            const rSum: number = prevClear + Math.sqrt(bestSq);
            const rSum2: number = rSum * rSum;
            if (rSum2 < Infinity && wd2 < rSum2 * (1 - 1e-11)) {
              knownTurns = prevTurns;
            }
          }
        }
        landWind[1] = -2;
        landWind[2] = 0;
        const sr: ILoftSolidReading | null = finishLoftSolidReading(
          landCursor,
          lx,
          ly,
          lz,
          nearest,
          bestSq,
          landHit[1]!,
          landHit[2]!,
          knownTurns,
          knownTurns === undefined ? landWind : undefined,
          false,
          scratch.nearest,
        );
        if (
          knownTurns === undefined &&
          landWind[1]! >= -1 &&
          Number.isInteger(landWind[0]) &&
          landWind[2]! > 0
        ) {
          prevWx = lx;
          prevWy = ly;
          prevWz = lz;
          prevTurns = landWind[0]!;
          prevClear = landWind[2]!;
        }
        if (sr === null || !(sr.distance < reach)) return null;
        if (frame !== null) sr.normal = turnLoftFrame(frame, ...sr.normal);
        return sr;
      };
      let fastStep: number = 1;
      for (; ; ++fastStep) {
        const sr: ILoftSolidReading | null = readLocalSingle(
          positions[o]!,
          positions[o + 1]!,
          positions[o + 2]!,
        );
        if (sr === null) break;
        const rn0: number = sr.normal[0];
        const rn1: number = sr.normal[1];
        const rn2: number = sr.normal[2];
        const rLen: number = hypotBinary64(rn0, rn1, rn2) || 1;
        const nx: number = rn0 / rLen;
        const ny: number = rn1 / rLen;
        const nz: number = rn2 / rLen;
        if (fastStep === 1 && !creased[id]) {
          const ox0: number = normals[o]!;
          const oy0: number = normals[o + 1]!;
          const oz0: number = normals[o + 2]!;
          if (nx * ox0 + ny * oy0 + nz * oz0 < 0) {
            // Fall back to the full general path if a fold flips the normal.
            break;
          }
        }
        positions[o] = positions[o]! - sr.distance * nx;
        positions[o + 1] = positions[o + 1]! - sr.distance * ny;
        positions[o + 2] = positions[o + 2]! - sr.distance * nz;
        normals[o] = nx;
        normals[o + 1] = ny;
        normals[o + 2] = nz;
        if (fastStep === steps || Math.abs(sr.distance) < directTol) {
          return {
            distance: sr.distance,
            hold: 1,
            fold: 0,
            parts: [{ part: homePart, weight: 1, reading: sr }],
          };
        }
      }
      for (let step: number = fastStep; ; ++step) {
        let reading: ILoftComposition.IReading = look(id);
        slopeInto(reading, slopeScratch);
        let nx: number = slopeScratch[0]!;
        let ny: number = slopeScratch[1]!;
        let nz: number = slopeScratch[2]!;
        if (step === 1 && !creased[id]) {
          const ox0: number = normals[o]!;
          const oy0: number = normals[o + 1]!;
          const oz0: number = normals[o + 2]!;
          if (nx * ox0 + ny * oy0 + nz * oz0 < 0) {
            const sx: number = positions[o]!;
            const sy: number = positions[o + 1]!;
            const sz: number = positions[o + 2]!;
            const dseedx: number = seeds[o]! - sx;
            const dseedy: number = seeds[o + 1]! - sy;
            const dseedz: number = seeds[o + 2]! - sz;
            for (const shift of [0.5, 1]) {
              positions[o] = sx + shift * dseedx;
              positions[o + 1] = sy + shift * dseedy;
              positions[o + 2] = sz + shift * dseedz;
              const trial = look(id);
              slopeInto(trial, slopeScratch);
              const tx: number = slopeScratch[0]!;
              const ty: number = slopeScratch[1]!;
              const tz: number = slopeScratch[2]!;
              if (tx * ox0 + ty * oy0 + tz * oz0 > 0) {
                reading = trial;
                nx = tx;
                ny = ty;
                nz = tz;
                break;
              }
              positions[o] = sx;
              positions[o + 1] = sy;
              positions[o + 2] = sz;
            }
          }
        }
        positions[o] = positions[o]! - reading.distance * nx;
        positions[o + 1] = positions[o + 1]! - reading.distance * ny;
        positions[o + 2] = positions[o + 2]! - reading.distance * nz;
        normals[o] = nx;
        normals[o + 1] = ny;
        normals[o + 2] = nz;
        if (
          step === steps ||
          Math.abs(reading.distance) < (reading.parts.length > 1 ? landed : directTol)
        )
          return reading;
      }
    }
    for (let step = 1;; ++step) {
      let reading: ILoftComposition.IReading = look(id);
      slopeInto(reading, slopeScratch);
      let nx: number = slopeScratch[0]!;
      let ny: number = slopeScratch[1]!;
      let nz: number = slopeScratch[2]!;
      // On a fold the closest sheet can switch between two rounds.
      // Return towards the crossing of this cell that has the strongest
      // support from the old normal, and project from the same side.
      if (step === 1 && !creased[id]) {
        const ox0: number = normals[o]!;
        const oy0: number = normals[o + 1]!;
        const oz0: number = normals[o + 2]!;
        if (nx * ox0 + ny * oy0 + nz * oz0 < 0) {
          const sx: number = positions[o]!;
          const sy: number = positions[o + 1]!;
          const sz: number = positions[o + 2]!;
          const dseedx: number = seeds[o]! - sx;
          const dseedy: number = seeds[o + 1]! - sy;
          const dseedz: number = seeds[o + 2]! - sz;
          for (const shift of [0.5, 1]) {
            positions[o] = sx + shift * dseedx;
            positions[o + 1] = sy + shift * dseedy;
            positions[o + 2] = sz + shift * dseedz;
            const trial = look(id);
            slopeInto(trial, slopeScratch);
            const tx: number = slopeScratch[0]!;
            const ty: number = slopeScratch[1]!;
            const tz: number = slopeScratch[2]!;
            if (tx * ox0 + ty * oy0 + tz * oz0 > 0) {
              reading = trial;
              nx = tx;
              ny = ty;
              nz = tz;
              break;
            }
            positions[o] = sx;
            positions[o + 1] = sy;
            positions[o + 2] = sz;
          }
        }
      }
      positions[o] = positions[o]! - reading.distance * nx;
      positions[o + 1] = positions[o + 1]! - reading.distance * ny;
      positions[o + 2] = positions[o + 2]! - reading.distance * nz;
      normals[o] = nx;
      normals[o + 1] = ny;
      normals[o + 2] = nz;
      if (
        step === steps ||
        Math.abs(reading.distance) < (reading.parts.length > 1 ? landed : landed * (DIRECT / LANDED))
      )
        return reading;
    }
  };

  /**
   * Step of a vertex to where the skins in its cell cross, three of them in a corner. Null where fewer than
   * `least` skins cross there, and where the crossing lies outside of the cell or off the surface, as inside
   * of another part.
   */
  const crossStep = (id: number, least: 2 | 3 = 2): number[] | null => {
    const { skins, round } = skinsOf.get(id)!;
    if (skins.length < least) return null;
    const here: readonly number[] = positions.slice(3 * id, 3 * id + 3);
    const planeOf = (
      skin: ILoftComposition,
      [x, y, z]: readonly number[],
    ): { readonly far: number; readonly plane: number[] } | null => {
      const reading: ILoftComposition.IReading | null = readBatch(
        skin,
        x!,
        y!,
        z!,
        reaches[id]!,
      );
      if (!reading) return null;
      const { distance } = reading;
      slopeInto(reading, slopeScratch);
      const normal: number[] = [...slopeScratch];
      return {
        far: Math.abs(distance),
        plane: [
          x! - distance * normal[0]!,
          y! - distance * normal[1]!,
          z! - distance * normal[2]!,
          ...normal,
        ],
      };
    };
    // The three nearest skins, of which an earlier one goes first where two are as near.
    const found: { readonly skin: ILoftComposition; readonly far: number; readonly plane: number[] }[] = [];
    for (const { tree: skin } of skins) {
      const plane = planeOf(skin, here);
      if (plane) keepNearestLoftPlanes(found, { skin, ...plane }, 3);
    }
    const [one, two, three] = found;
    if (!two) return null;
    for (
      const met of
      three
        ? [
            [one!, two, three],
            [one!, two],
            [one!, three],
            [two, three],
          ]
        : [[one!, two]]
    ) {
      if (met.length < least) break;
      // The planes of round skins miss their crossing, so they are taken again beside it.
      let at: readonly number[] = here;
      let planes: readonly { readonly far: number; readonly plane: number[] }[] = met;
      let apart: number = Infinity;
      let sine: number = 0;
      for (
        let step: number = 0;
        step < STEPS && apart > MET * reaches[id]! / 2;
        ++step
      ) {
        const way: number[] = solveLoftPlanes(
          sumLoftPlanes(planes.map(({ plane }) => plane), at, HELD * met.length),
        );
        const next: readonly number[] = at.map((v, a) => v + way[a]!);
        at = next;
        planes = met.flatMap(({ skin }) => planeOf(skin, next) ?? []);
        // The step may lead out of reach of a skin that ends there.
        if (planes.length < met.length) break;
        // Where skins cross flatly, a place close to both is still far from their crossing.
        sine = spread(planes.map(({ plane }) => plane));
        apart = Math.max(...planes.map(({ far }) => far)) / sine;
      }
      if (planes.length < met.length || !(apart <=
        MET * reaches[id]! / 2))
        continue;
      // Half of a cell.
      if (at.some((v, a) => Math.abs(v - (homes[id]![a] as number)) > reaches[id]! / 4)) continue;
      const [x, y, z] = at as [number, number, number];
      // Where two skins cross at the angle a, a round between them lowers the surface by sin a squared times a
      // sixth of its radius, and a third skin does it once more. The next landing follows it down.
      const drop: number = round / 6 * (met.length > 2 ? 2 : sine * sine);
      if (
        Math.abs(readBatch(homes[id]![3], x, y, z, reaches[id]!)?.distance ?? Infinity) <=
        LANDED * reaches[id]! + drop
      )
        return at.map((v, a) => v - here[a]!);
    }
    return null;
  };

  // Smallest edges that cross the surface, with the cells around them.
  const cells: ILoftCell[] = [];
  const numbers: Map<ILoftCell, number> = new Map();
  const number = (cell: ILoftCell): number => {
    let value: number | undefined = numbers.get(cell);
    if (value === undefined) {
      numbers.set(cell, (value = cells.length));
      cells.push(cell);
    }
    return value;
  };
  const edges: ILoftCrossing[] = [];
  const seenByOctAxis: Set<number | string>[] = Array.from(
    { length: 3 * (maxOctave + 1) },
    () => new Set(),
  );
  const open: ILoftCell[] = [];
  for (let oct: number = 0; oct <= maxOctave; ++oct)
    for (const cell of leavesByOct[oct]!.values()) open.push(cell);
  const probeSb: readonly number[] = [-0.25, 0.25, 0.25, -0.25];
  const probeSc: readonly number[] = [-0.25, -0.25, 0.25, 0.25];
  // Call-local scratch holding the four edge probes across the divided check and cell gathering.
  const probeAx: Float64Array = new Float64Array(4);
  const probeAy: Float64Array = new Float64Array(4);
  const probeAz: Float64Array = new Float64Array(4);
  const probeMirrored: Uint8Array = new Uint8Array(4);
  /** Write down an edge that crosses the surface, or the halves that smaller cells beside it give it. */
  const cross = (
    near: ILoftComposition,
    fx: number,
    fy: number,
    fz: number,
    axis: number,
    size: number,
    oct: number,
  ): void => {
    const key: number | string = gridKey(fx, fy, fz);
    const seenSet: Set<number | string> = seenByOctAxis[3 * oct + axis]!;
    if (seenSet.has(key)) return;
    seenSet.add(key);
    const half: number = size / 2;
    const divSet: Set<number | string> = dividedByOct[oct]!;
    const mx: number = axis === 0 ? fx + half : fx;
    const my: number = axis === 1 ? fy + half : fy;
    const mz: number = axis === 2 ? fz + half : fz;
    let isDivided: boolean = false;
    for (let p: number = 0; p < 4; ++p) {
      const sb: number = probeSb[p]!;
      const sc: number = probeSc[p]!;
      let ax: number = axis === 0 ? mx : axis === 1 ? mx + sc : mx + sb;
      const ay: number = axis === 1 ? my : axis === 2 ? my + sc : my + sb;
      const az: number = axis === 2 ? mz : axis === 0 ? mz + sc : mz + sb;
      const mirrored: boolean = ax < from0;
      if (mirrored) ax = span - ax;
      const spot: number | string = gridKey(
        Math.floor(ax / size) * size,
        Math.floor(ay / size) * size,
        Math.floor(az / size) * size,
      );
      if (divSet.has(spot)) {
        isDivided = true;
        break;
      }
      probeAx[p] = ax;
      probeAy[p] = ay;
      probeAz[p] = az;
      probeMirrored[p] = mirrored ? 1 : 0;
    }
    if (isDivided) {
      const nextOct: number = oct - 1;
      cross(near, fx, fy, fz, axis, half, nextOct);
      cross(
        near,
        axis === 0 ? fx + half : fx,
        axis === 1 ? fy + half : fy,
        axis === 2 ? fz + half : fz,
        axis,
        half,
        nextOct,
      );
      return;
    }
    const inside: boolean = height(near, fx, fy, fz, size) < 0;
    const endInside: boolean =
      height(
        near,
        axis === 0 ? fx + size : fx,
        axis === 1 ? fy + size : fy,
        axis === 2 ? fz + size : fz,
        size,
      ) < 0;
    if (inside === endInside) return;
    const around: ILoftCrossing["cells"][number][] = [];
    for (let p: number = 0; p < 4; ++p) {
      const ax: number = probeAx[p]!;
      const ay: number = probeAy[p]!;
      const az: number = probeAz[p]!;
      const mirrored: boolean = probeMirrored[p] === 1;
      for (let o: number = oct; o <= maxOctave; ++o) {
        const other: number = levelSizes[o]!;
        const spot: number | string = gridKey(
          Math.floor(ax / other) * other,
          Math.floor(ay / other) * other,
          Math.floor(az / other) * other,
        );
        const leafMap: Map<number | string, ILoftCell> = leavesByOct[o]!;
        let cell: ILoftCell | undefined = leafMap.get(spot);
        if (cell === undefined && passedByOct[o]!.has(spot)) {
          passedByOct[o]!.delete(spot);
          const [px, py, pz] = decodeGridKey(spot);
          const cx: number = ox + unit * (px + other / 2);
          const cy: number = oy + unit * (py + other / 2);
          const cz: number = oz + unit * (pz + other / 2);
          cell = {
            corner: [px, py, pz],
            size: other,
            octave: o,
            near: pruneLoftComposition(rooted, cx, cy, cz, BESIDE * other * unit, 2 * other * unit) ?? rooted,
          };
          leafMap.set(spot, cell);
          open.push(cell);
        }
        if (cell === undefined) continue;
        const id: number = number(cell);
        let exists: boolean = false;
        for (let r: number = 0; r < around.length; ++r) {
          const known = around[r]!;
          if (known.cell === id && known.mirrored === mirrored) {
            exists = true;
            break;
          }
        }
        if (!exists) around.push({ cell: id, mirrored });
        break;
      }
    }
    if (around.length > 2)
      edges.push({ cells: around, from: [fx, fy, fz], axis, size, octave: oct, inside });
  };
  // A cell that comes back joins the end of the list, so its other edges follow.
  for (let idx: number = 0; idx < open.length; ++idx) {
    const { corner, size, octave, near } = open[idx]!;
    const cx0: number = corner[0]!;
    const cy0: number = corner[1]!;
    const cz0: number = corner[2]!;
    const oct: number = octave!;
    for (let axis = 0; axis < 3; ++axis)
      for (let k = 0; k < 4; ++k) {
        const d1: number = k & 1 ? size : 0;
        const d2: number = k & 2 ? size : 0;
        const fx: number = axis === 0 ? cx0 : axis === 1 ? cx0 + d2 : cx0 + d1;
        const fy: number = axis === 1 ? cy0 : axis === 2 ? cy0 + d2 : cy0 + d1;
        const fz: number = axis === 2 ? cz0 : axis === 0 ? cz0 + d2 : cz0 + d1;
        cross(near, fx, fy, fz, axis, size, oct);
      }
  }

  // Every sheet of the surface in a cell has its own vertex.
  const { sheets, count } = groupLoftSheets(cells, edges, (
    { near, size },
    x,
    y,
    z,
  ) =>
    (read(near, x, y, z, 2 * size * unit)?.distance ?? Infinity) < 0);
  landHints = new Int32Array(count).fill(-1);
  const marks: number[][][] = Array.from({ length: count }, () => []);
  const { seeds, choose, thin } = prepareLoftReturns(marks, origin, unit);
  const owns: ILoftCell[] = [];
  /** Vertices in whose cell three skins cross on the surface. */
  const cornered: Set<number> = new Set();
  edges.forEach(({ cells: around, from, axis, size, octave, inside }, i) => {
    const mark: number[] = crossing(
      cells[around[0]!.cell]!.near,
      from[0],
      from[1],
      from[2],
      axis,
      size,
      octave!,
    )!;
    const ids: number[] = sheets[i]!.map((id, k) => {
      const { cell, mirrored } = around[k]!;
      // Reflected vertices follow all others.
      if (mirrored) return id + count;
      marks[id]!.push(mark);
      owns[id] = cells[cell]!;
      return id;
    });
    faces.push(inside ? ids : ids.reverse());
  });
  for (let id = 0; id < count; ++id) {
    const { corner, size, near } = owns[id]!;
    const met: number[][] = marks[id]!;
    positions.push(
      ...settle(met, corner, size).map((v, a) => origin[a]! + unit * v),
    );
    // Without a crease the planes at the crossings already tell how the surface lies in the cell.
    let [nx, ny, nz] = [0, 0, 0];
    for (const mark of met)
      [nx, ny, nz] = [nx + mark[3]!, ny + mark[4]!, nz + mark[5]!];
    const long: number = hypotBinary64(nx, ny, nz) || 1;
    normals.push(nx / long, ny / long, nz / long);
    // The surface crosses the cell, so it is never farther than two sizes.
    reaches.push(2 * size * unit);
    const [cx, cy, cz] = corner.map(
      (v, a) => origin[a]! + unit * (v + size / 2),
    ) as [number, number, number];
    homes.push([cx, cy, cz, near]);
    let hasCrease: boolean = false;
    for (let i: number = 1; i < met.length && !hasCrease; ++i) {
      const p: number[] = met[i]!;
      const px0: number = p[3]!;
      const py0: number = p[4]!;
      const pz0: number = p[5]!;
      for (let j: number = 0; j < i; ++j) {
        const q: number[] = met[j]!;
        if (px0 * q[3]! + py0 * q[4]! + pz0 * q[5]! < TURN.creased) {
          hasCrease = true;
          break;
        }
      }
    }
    creased.push(hasCrease);
    if (!creased[id]) {
      choose(id, nx, ny, nz);
      continue;
    }
    land(id, 1);
    // A corner may lie in a cell whose edges not all of its skins cross.
    const all = listLoftCellSkins(near, size * unit, placeOf);
    skinsOf.set(id, all);
    if (crossStep(id, 3)) {
      cornered.add(id);
      continue;
    }
    skinsOf.set(id, {
      round: all.round,
      skins: all.skins.filter(({ places }) => met.some((mark) => {
        for (let k: number = 7; k < mark.length; ++k) if (!places.includes(mark[k]!)) return false;
        return mark.length > 7;
      })),
    });
  }
  thin(faces, creased, skinsOf.keys(), normals, cornered, (id) => skinsOf.get(id)!.skins.map(({ places }) => places));
  // Release octree and dual-edge tables once every vertex has its home cell.
  corners.clear();
  for (let i: number = 0; i < crossingsByOctAxis.length; ++i)
    crossingsByOctAxis[i]!.clear();
  for (let i: number = 0; i < seenByOctAxis.length; ++i)
    seenByOctAxis[i]!.clear();
  for (let i: number = 0; i < leavesByOct.length; ++i) leavesByOct[i]!.clear();
  for (let i: number = 0; i < passedByOct.length; ++i) passedByOct[i]!.clear();
  for (let i: number = 0; i < dividedByOct.length; ++i)
    dividedByOct[i]!.clear();
  cells.length = 0;
  edges.length = 0;
  marks.length = 0;
  owns.length = 0;

  const total: number = symmetric ? 2 * count : count;
  /** Place the reflected vertices opposite the others. */
  const reflect = (first: number = 0, end: number = count): void => {
    if (!symmetric) return;
    // A vertex past the plane would turn the faces across it over. A hundredth of a cell keeps it clear of rounding and is not seen.
    for (let id = first; id < end; ++id)
      positions[3 * id] = Math.max(positions[3 * id]!, 0.005 * reaches[id]!);
    for (let i = 3 * (count + first); i < 3 * (count + end); ++i) {
      const turn: number = i % 3 === 0 ? -1 : 1;
      positions[i] = turn * positions[i - 3 * count]!;
      normals[i] = turn * normals[i - 3 * count]!;
    }
  };
  reflect();

  // Build compact CSR neighbor rows for the unreflected vertices.
  const degBound: Int32Array = new Int32Array(count);
  for (let f: number = 0; f < faces.length; ++f) {
    const face: number[] = faces[f]!;
    const len: number = face.length;
    for (let i: number = 0; i < len; ++i) {
      const a: number = face[i]!;
      const b: number = face[(i + 1) % len]!;
      if (a < count) degBound[a] = degBound[a]! + 1;
      if (b < count) degBound[b] = degBound[b]! + 1;
    }
  }
  const nbrOffsets: Int32Array = new Int32Array(count + 1);
  for (let id: number = 0; id < count; ++id)
    nbrOffsets[id + 1] = nbrOffsets[id]! + degBound[id]!;
  const nbrRaw: Int32Array = new Int32Array(nbrOffsets[count]!);
  const nbrLen: Int32Array = new Int32Array(count);
  for (let f: number = 0; f < faces.length; ++f) {
    const face: number[] = faces[f]!;
    const len: number = face.length;
    for (let i: number = 0; i < len; ++i) {
      const a: number = face[i]!;
      const b: number = face[(i + 1) % len]!;
      if (a < count) {
        const start: number = nbrOffsets[a]!;
        const end: number = start + nbrLen[a]!;
        let dup: boolean = false;
        for (let k: number = start; k < end; ++k)
          if (nbrRaw[k] === b) {
          dup =
          true;
          break; }
        if (!dup) {
          nbrRaw[end] = b;
          nbrLen[a] = nbrLen[a]! + 1;
        }
      }
      if (b < count) {
        const start: number = nbrOffsets[b]!;
        const end: number = start + nbrLen[b]!;
        let dup: boolean = false;
        for (let k: number = start; k < end; ++k)
          if (nbrRaw[k] === a) {
          dup =
          true;
          break; }
        if (!dup) {
          nbrRaw[end] = a;
          nbrLen[b] = nbrLen[b]! + 1;
        }
      }
    }
  }
  let landed:ILoftComposition.IReading[] = [];
  const moves: Float64Array = new Float64Array(3 * count);
  // Beside such vertices the surface turns by less than a crease, 40 degrees. One that evens out along its
  // plane by half the way to them leaves the surface by an eighth of that way times the turn, a twelfth at
  // most, so only the last round lands it.
  const flat: Uint8Array = new Uint8Array(count);
  for (let round = 0; round < ROUNDS; ++round) {
    smoothLoftVertices({
      count,
      positions,
      normals,
      nbrOffsets,
      nbrRaw,
      nbrLen,
      creased,
      turnCreased: TURN.creased,
      moves,
      flat,
    });
    for (let i = 0; i < moves.length; ++i) positions[i]! += moves[i]!;
    // Only the final round supplies the parts and shares for the charts.
    if (round + 1 === ROUNDS) landed = reaches.map((_, id) => land(id));
    else for (let id: number = 0; id < count; ++id)
      if (flat[id] === 0) land(id, 1);
    reflect();
    // One reading knows one side of a crease only. Where two parts cross, both skins are read at the
    // vertex. Elsewhere the tangent planes around it meet where both sides do.
    const met: Map<number, number[]> = new Map();
    for (let id = 0; id < reaches.length; ++id) {
      if (!creased[id]) continue;
      const o: number = 3 * id;
      const here: number[] = [
        positions[o]!,
        positions[o + 1]!,
        positions[o + 2]!,
      ];
      // Around a corner the planes of several vertices all meet in it. Each keeps to its
      // own cell, so one alone stands there and the others line up along the creases.
      const half: number = reaches[id]! / 4;
      const low: number[] = here.map(
        (v, a) => (homes[id]![a] as number) - half - v,
      );
      const high: number[] = here.map(
        (v, a) => (homes[id]![a] as number) + half - v,
      );
      let step: number[] | null = crossStep(id);
      if (!step) {
        const start: number = nbrOffsets[id]!;
        const planes: number[][] = [
          [...here, normals[o]!, normals[o + 1]!, normals[o + 2]!],
        ];
        for (let k: number = start; k < start + nbrLen[id]!; ++k) {
          const mo: number = 3 * nbrRaw[k]!;
          planes.push([
            positions[mo]!,
            positions[mo + 1]!,
            positions[mo + 2]!,
            normals[mo]!,
            normals[mo + 1]!,
            normals[mo + 2]!,
          ]);
        }
        step = meetLoftPlanesWithin(planes, here, SPRING * planes.length, low, high);
      }
      met.set(id, [
        here[0]! + step[0]!,
        here[1]! + step[1]!,
        here[2]! + step[2]!,
      ]);
    }
    for (const [id, place] of met) {
      const o: number = 3 * id;
      positions[o] = place[0]!;
      positions[o + 1] = place[1]!;
      positions[o + 2] = place[2]!;
    }
    reflect();
  }
  const ridges: readonly (readonly number[])[] = faces.filter((face) =>
    face.some((id) => creased[id]),
  );
  /** Settle what follows from placed vertices: their reflections, and the normals on creases, of which landing knows one side only. */
  const follow = (): void => {
    reflect();
    if (!ridges.length) return;
    faceLoftCreases({ positions, normals, faces: ridges, creased });
    reflect();
  };
  // The planes beside a round ridge meet beyond it, so the vertices on a crease
  // land as all others did. The faces are judged and laid out only after that.
  for (let id: number = 0; id < count; ++id)
    if (creased[id]) landed[id] = land(id);
  follow();
  const turned = findTurnedLoftFaces({ positions, normals, faces });
  if (turned.length > 0) {
    const neighbors: Set<number>[] = Array.from({ length: count }, (_, id) => {
      const set: Set<number> = new Set();
      const start: number = nbrOffsets[id]!;
      for (let k: number = start; k < start + nbrLen[id]!; ++k)
        set.add(nbrRaw[k]!);
      return set;
    });
    unfoldLoftFaces({
      turned,
      positions,
      normals,
      faces,
      neighbors,
      creased,
      crossing: (id) => {
        if (skinsOf.get(id)?.skins.length !== 2) return null;
        const [x, y, z] = homes[id]!;
        return [x, y, z];
      },
      land: (id) => {
        const reading = land(id);
        return () => {
          landed[id] = reading;
        };
      },
      reflect: (id, vertices, patch) => {
        reflect(id, id + 1);
        if (!vertices.size) return;
        faceLoftCreases({ positions, normals, faces: patch, creased, vertices });
        if (symmetric)
          for (const corner of vertices) reflect(corner, corner + 1);
      },
    });
  }

  const owners: number[] = [];
  const charts: number[] = [];
  /** Write down the part that shapes a vertex and the place on it. */
  const own = (
    owner: number,
    { vertices, shares }: Pick<ILoftSolidReading, "vertices" | "shares">,
  ): void => {
    const chart: number[] = [0, 0];
    const places: Float64Array = chartsOf(owner);
    const { period } = placedSolids[owner]!;
    for (let i = 0; i < 3; ++i) {
      // Places count from the triangle's first corner, across the closing
      // sketch of a ring as well.
      const [from, base] = [
        places[2 * vertices[0]!]!,
        places[2 * vertices[0]! + 1]!,
      ];
      const step: number = places[2 * vertices[i]!]! - from;
      const turn: number = places[2 * vertices[i]! + 1]! - base;
      chart[0]! +=
        shares[i]! * (from + step -
        (period ? period * Math.round(step / period) : 0));
      chart[1]! += shares[i]! * (base + turn - Math.round(turn));
    }
    owners.push(owner);
    charts.push(...chart);
  };
  const shaped: ILoftComposition.IReading["parts"][number][] = landed.map(
    (reading) =>
      reading.parts.reduce((a, b) => (Math.abs(b.weight) > Math.abs(a.weight)
        ? b
        : a)),
  );
  for (const { part, reading } of shaped) own(placeOf(part), reading);
  // A reflected vertex lies at the same place of the reflected part. A part
  // that is its own reflection has another place there.
  // Index placed parts by solid identity so twin search stays within same-solid buckets.
  const twins: Int32Array = new Int32Array(symmetric ? placed.length : 0);
  if (symmetric) {
    const bySolid: Map<ILoftSolid, number[]> = new Map();
    for (let i: number = 0; i < placed.length; ++i) {
      const solid: ILoftSolid = placedSolids[i]!;
      const bucket: number[] | undefined = bySolid.get(solid);
      if (bucket) bucket.push(i);
      else bySolid.set(solid, [i]);
    }
    for (let i: number = 0; i < placed.length; ++i) {
      const across: ILoftFrame = reflectLoftFrame(placed[i]!.frame);
      const bucket: readonly number[] = bySolid.get(placedSolids[i]!)!;
      let found: number = -1;
      for (let b: number = 0; b < bucket.length; ++b) {
        const idx: number = bucket[b]!;
        if (isSameLoftFrame(placed[idx]!.frame, across)) {
          found = idx;
          break;
        }
      }
      twins[i] = found;
    }
  }
  let hit: Float64Array | undefined;
  for (let id = count; id < total; ++id) {
    const source: number = id - count;
    const owner: number = owners[source]!;
    const twin: number = twins[owner]!;
    if (twin >= 0) {
      owners.push(twin);
      charts.push(charts[2 * source]!, charts[2 * source + 1]!);
      continue;
    }
    // The nearest triangle gives the chart without winding, curvature or a new normal.
    const part: ILoftComposition.IPart = placed[owner]!;
    const [x, y, z] = enterLoftFrame(
      part.frame,
      positions[3 * id]!,
      positions[3 * id + 1]!,
      positions[3 * id + 2]!,
    );
    hit ??= new Float64Array(3);
    // Landed vertices sit on the surface, so bounding the search to the source cell reach
    // finds the exact global nearest triangle while avoiding an unbounded root-0 scan.
    const localLimit: number = reaches[source]!;
    let nearest: number = nearestLoftTriangle(part, x, y, z, localLimit, hit, part.solid, scratch.nearest);
    if (nearest < 0) nearest = nearestLoftTriangle(part, x, y, z, Infinity, hit, part.solid, scratch.nearest);
    if (nearest < 0) {
      own(owner, readLoftSolid(part, x, y, z)!);
      continue;
    }
    const { triangles } = placedSolids[owner]!;
    const s1: number = hit[1]!;
    const s2: number = hit[2]!;
    own(owner, {
      vertices: [
        triangles[3 * nearest]!,
        triangles[3 * nearest + 1]!,
        triangles[3 * nearest + 2]!,
      ],
      shares: [1 - s1 - s2, s1, s2],
    });
  }

  const activeRuns: ILoftClearRun[] = [];
  for (let rIdx: number = 0; rIdx < clearRuns.length; ++rIdx) {
    if (skippedByRun[rIdx] === 1) activeRuns.push(clearRuns[rIdx]!);
  }
  const spliceAccounting = {
    collarProbesFailed: priorCollarProbesFailed,
    facesDiscarded: priorFacesDiscarded,
  };
  const spliced =
    activeRuns.length > 0
      ? spliceClearLoftRuns({
          runs: activeRuns,
          faces,
          count,
          positions,
          normals,
          owners,
          charts,
          creased,
          accounting: spliceAccounting,
        })
      : null;
  if (activeRuns.length > 0 && spliced === null) {
    return contourLoftTree(
      tree,
      symmetric,
      false,
      [...priorRestarts, "splice-failed"],
      Math.max(priorClearRunsFound, clearRuns.length),
      spliceAccounting.collarProbesFailed,
      spliceAccounting.facesDiscarded,
    );
  }

  let effectiveCount: number = count;
  let effectiveTotal: number = total;
  let effectivePositions: number[] = positions;
  let effectiveNormals: number[] = normals;
  let effectiveOwners: number[] = owners;
  let effectiveCharts: number[] = charts;
  let effectiveCreased: boolean[] = creased;
  let effectiveReaches: number[] = reaches;
  const effectiveDropped: Set<number> = new Set();

  const { indices: split } = splitLoftFaces({ positions, normals, faces });
  const indices: number[] = [];
  let next: number = 0;
  if (spliced === null) {
    for (const face of faces) {
      const made: number = indices.length;
      for (const end: number = next +
        3 * (face.length -
        2); next < end; ++next)
        indices.push(split[next]!);
      // A face across the plane is its own reflection. Every other one has a
      // reflection, which turns the other way.
      if (symmetric && Math.max(...face) < count)
        for (let i: number = indices.length -
          1; i >= made; --i)
          indices.push(indices[i]! + count);
    }
  } else {
    const addedVerts: number = spliced.addedOwners.length;
    effectiveCount = count + addedVerts;
    effectiveTotal = symmetric ? 2 * effectiveCount : effectiveCount;
    const remapPosOrRef = (id: number): number =>
      id < count ? id : id + addedVerts;
    for (let f: number = 0; f < faces.length; ++f) {
      const face: number[] = faces[f]!;
      const end: number = next + 3 * (face.length - 2);
      if (spliced.keptFaceMask[f] === 0) {
        next = end;
        continue;
      }
      const made: number = indices.length;
      for (; next < end; ++next) indices.push(remapPosOrRef(split[next]!));
      if (symmetric && Math.max(...face) < count) {
        for (let i: number = indices.length - 1; i >= made; --i)
          indices.push(indices[i]! + effectiveCount);
      }
    }
    const addedTris: Int32Array = spliced.addedTriangles;
    for (let k: number = 0; k < addedTris.length; k += 3) {
      const a: number = addedTris[k]!;
      const b: number = addedTris[k + 1]!;
      const c: number = addedTris[k + 2]!;
      indices.push(a, b, c);
      if (symmetric) {
        indices.push(a + effectiveCount, c + effectiveCount, b + effectiveCount);
      }
    }
    if (!symmetric) {
      effectivePositions = [...positions, ...spliced.addedPositions];
      effectiveNormals = [...normals, ...spliced.addedNormals];
      effectiveOwners = [...owners, ...spliced.addedOwners];
      effectiveCharts = [...charts, ...spliced.addedCharts];
      effectiveReaches = [...reaches, ...spliced.addedReaches];
      effectiveCreased = [
        ...creased,
        ...new Array<boolean>(addedVerts).fill(false),
      ];
      for (const v of spliced.discardedVertices) effectiveDropped.add(v);
    } else {
      const posHalfPos: number[] = [
        ...positions.slice(0, 3 * count),
        ...spliced.addedPositions,
      ];
      const refHalfPos: number[] = positions.slice(3 * count);
      const posHalfNorm: number[] = [
        ...normals.slice(0, 3 * count),
        ...spliced.addedNormals,
      ];
      const refHalfNorm: number[] = normals.slice(3 * count);
      const posHalfOwners: number[] = [
        ...owners.slice(0, count),
        ...spliced.addedOwners,
      ];
      const refHalfOwners: number[] = owners.slice(count);
      const posHalfCharts: number[] = [
        ...charts.slice(0, 2 * count),
        ...spliced.addedCharts,
      ];
      const refHalfCharts: number[] = charts.slice(2 * count);
      for (let i: number = 0; i < addedVerts; ++i) {
        const o: number = 3 * i;
        refHalfPos.push(
          -spliced.addedPositions[o]!,
          spliced.addedPositions[o + 1]!,
          spliced.addedPositions[o + 2]!,
        );
        refHalfNorm.push(
          -spliced.addedNormals[o]!,
          spliced.addedNormals[o + 1]!,
          spliced.addedNormals[o + 2]!,
        );
        const srcOwner: number = spliced.addedOwners[i]!;
        const twinOwner: number = twins[srcOwner]!;
        if (twinOwner < 0)
          return contourLoftTree(
            tree,
            symmetric,
            false,
            [...priorRestarts, "missing-mirror-twin"],
            Math.max(priorClearRunsFound, clearRuns.length),
            spliceAccounting.collarProbesFailed,
            spliceAccounting.facesDiscarded,
          );
        refHalfOwners.push(twinOwner);
        refHalfCharts.push(
          spliced.addedCharts[2 * i]!,
          spliced.addedCharts[2 * i + 1]!,
        );
      }
      effectivePositions = [...posHalfPos, ...refHalfPos];
      effectiveNormals = [...posHalfNorm, ...refHalfNorm];
      effectiveOwners = [...posHalfOwners, ...refHalfOwners];
      effectiveCharts = [...posHalfCharts, ...refHalfCharts];
      effectiveReaches = [...reaches, ...spliced.addedReaches];
      effectiveCreased = [
        ...creased,
        ...new Array<boolean>(addedVerts).fill(false),
      ];
      for (const v of spliced.discardedVertices) {
        effectiveDropped.add(v);
        effectiveDropped.add(v + effectiveCount);
      }
    }
    const preMendTopology = checkLoftManifold(indices, effectiveTotal);
    if (!preMendTopology.manifold) {
      return contourLoftTree(
        tree,
        symmetric,
        false,
        [...priorRestarts, "nonmanifold-splice"],
        Math.max(priorClearRunsFound, clearRuns.length),
        spliceAccounting.collarProbesFailed,
        spliceAccounting.facesDiscarded,
      );
    }
  }
  const sizes: number[] = Array.from(
    { length: effectiveTotal },
    (_, id) => effectiveReaches[id % effectiveCount]! / 2,
  );
  const crumbs: readonly (readonly number[])[] = findLoftCrumbs({
    positions: effectivePositions,
    indices,
    cells: sizes,
  });
  const lost: ReadonlySet<number> = new Set(crumbs.flat());
  const { indices: kept, dropped } = mendLoftFaces({
    positions: effectivePositions,
    normals: effectiveNormals,
    // All corners of a face belong to one piece, so whole faces go.
    indices: lost.size ? indices.filter((id) => !lost.has(id)) : indices,
    creased: effectiveCreased,
    cells: sizes,
    half: symmetric ? effectiveCount : null,
    measure: (x, y, z) => readLoftComposition(rooted, x, y, z)?.distance ?? Infinity,
  });
  // Vertices keep their order, so a reflected one still follows its source by half of all.
  const places: Int32Array = new Int32Array(effectiveTotal);
  let left: number = 0;
  for (let id: number = 0; id < effectiveTotal; ++id)
    places[id] =
      dropped.has(id) || lost.has(id) || effectiveDropped.has(id) ? -1 : left++;
  const outPositions: Float64Array = new Float64Array(3 * left);
  const outNormals: Float64Array = new Float64Array(3 * left);
  const outOwners: Int32Array = new Int32Array(left);
  const outCharts: Float64Array = new Float64Array(2 * left);
  for (let id: number = 0; id < effectiveTotal; ++id) {
    const dest: number = places[id]!;
    if (dest < 0) continue;
    const s3: number = 3 * id;
    const d3: number = 3 * dest;
    outPositions[d3] = effectivePositions[s3]!;
    outPositions[d3 + 1] = effectivePositions[s3 + 1]!;
    outPositions[d3 + 2] = effectivePositions[s3 + 2]!;
    outNormals[d3] = effectiveNormals[s3]!;
    outNormals[d3 + 1] = effectiveNormals[s3 + 1]!;
    outNormals[d3 + 2] = effectiveNormals[s3 + 2]!;
    outOwners[dest] = effectiveOwners[id]!;
    const s2: number = 2 * id;
    const d2: number = 2 * dest;
    outCharts[d2] = effectiveCharts[s2]!;
    outCharts[d2 + 1] = effectiveCharts[s2 + 1]!;
  }
  const mesh = {
    positions: outPositions,
    normals: outNormals,
    indices: Uint32Array.from(kept, (id) => places[id]!),
  };
  const finalTurned = tellTurnedLoftTriangles(
    mesh.indices,
    mesh.positions,
    mesh.normals,
  );
  if (spliced !== null && finalTurned.count > 0) {
    return contourLoftTree(
      tree,
      symmetric,
      false,
      [...priorRestarts, "turned-faces-after-splice"],
      Math.max(priorClearRunsFound, clearRuns.length),
      spliceAccounting.collarProbesFailed,
      spliceAccounting.facesDiscarded,
    );
  }
  const postMendTopology =
    spliced !== null ? checkLoftManifold(mesh.indices, left) : null;
  if (postMendTopology !== null && !postMendTopology.manifold) {
    return contourLoftTree(
      tree,
      symmetric,
      false,
      [...priorRestarts, "nonmanifold-splice"],
      Math.max(priorClearRunsFound, clearRuns.length),
      spliceAccounting.collarProbesFailed,
      spliceAccounting.facesDiscarded,
    );
  }
  return {
    ...mesh,
    owners: outOwners,
    charts: outCharts,
    partners: symmetric
      ? Uint32Array.from({ length: left }, (_, id) => (id < left / 2
          ? id + left / 2
          : id - left / 2))
      : null,
    parts: names,
    turned: finalTurned,
    crumbs: {
      count: crumbs.length,
      at: crumbs.length
        ? effectivePositions.slice(
            3 * crumbs[0]![0]!,
            3 * crumbs[0]![0]! + 3,
          ) as [number, number, number]
        : null,
    },
    contour: {
      clearRunsFound: Math.max(priorClearRunsFound, clearRuns.length),
      clearRunsSpliced: spliced !== null ? activeRuns.length : 0,
      cellsSkipped,
      restarts: priorRestarts,
      ...(spliceAccounting.collarProbesFailed > 0
        ? { collarProbesFailed: spliceAccounting.collarProbesFailed }
        : {}),
      ...(spliceAccounting.facesDiscarded > 0
        ? { facesDiscarded: spliceAccounting.facesDiscarded }
        : {}),
      ...(postMendTopology !== null
        ? { shellComponents: postMendTopology.components }
        : {}),
    },
  };
}

/**
 * Steepest slope of a blend. Its parts weigh one in sum, and in the passage between two skins that face
 * each other the weights run down to a sixth below zero, so the slopes of both add up to 4 / 3 at most.
 * ESTIMATE: a round whose width changes adds a little, and an edge that crosses the surface beside a
 * cell left out brings that cell back.
 */
const STEEPEST: number = 1.4;

/** Part of an edge that each end keeps when a crossing is guessed, so that a guess always cuts something off. */
const RIM: number = 0.05;

/**
 * Share of its edge within which a guess of a crossing is one. What counts there is the plane that
 * touches the surface, and in a cell that turns by 10 degrees it turns by half a degree on that way.
 */
const CROSSED: number = 0.05;

/** Weight of the spring that holds a vertex, for each plane that pulls it. One twentieth leaves the planes to decide wherever they do. */
const SPRING: number = 0.05;

/**
 * Weight of that spring where the planes are those of the crossing skins at the vertex itself. It holds the
 * vertex along their crease. A step leaves the share w / (1 - cos a + w) of the way to skins that cross at the
 * angle a, w being twice the weight, so four steps find them from 1.5 degrees on.
 */
const HELD: number = 0.00016;

/** Share of its cell within which a vertex stands on the crossing of skins. ESTIMATE: a tenth is not seen beside faces of a cell. */
const MET: number = 0.1;

/**
 * Share of its cell within which a vertex lies on the surface. A cell stays whole while
 * the surface turns by less than 10 degrees in it, and an arc of that turn leaves its
 * chord by 0.022 of the cell, so the faces miss more than the vertices do.
 */
const LANDED: number = 0.01;

/**
 * Share of its cell that one step carries a vertex onto the skin of a single part. The distance to
 * one part is exact but for its lift, so its slope is the normal where the step ends and nothing
 * is left to read there. A blend is no exact distance.
 */
const DIRECT: number = 0.1;

/** Most steps that bring a vertex onto the surface. A blend is steeper or flatter than a distance by a part only, so each step leaves a part of the way. */
const STEPS: number = 4;

/** Rounds in which vertices even out. Each carries a vertex half the way to the middle of those beside it, so three leave an eighth. */
const ROUNDS: number = 3;

/** Point of a cell closest to all tangent planes at its crossings. */
function settle(
  marks: number[][],
  corner: readonly number[],
  size: number,
): number[] {
  const mean: number[] = [0, 1, 2].map(
    (a) => marks.reduce((s, m) => s + m[a]!, 0) / marks.length,
  );
  const moved: number[] = solveLoftPlanes(sumLoftPlanes(marks, mean, SPRING * marks.length));
  return moved.map((v, a) =>
    Math.min(corner[a]! + size, Math.max(corner[a]!, mean[a]! + v)),
  );
}

/** How far two or three planes spread: the sine between two, the volume that the normals of three span. It is one for square planes and none for parallel ones. */
function spread(planes: readonly number[][]): number {
  const [[, , , ax, ay, az], [, , , bx, by, bz], third] = planes as [number[], number[], number[] | undefined];
  const [x, y, z]: [number, number, number] = [
    ay! * bz! - az! * by!,
    az! * bx! - ax! * bz!,
    ax! * by! - ay! * bx!,
  ];
  return third
    ? Math.abs(x * third[3]! + y * third[4]! + z * third[5]!)
    : hypotBinary64(x, y, z);
}

function slopeInto(
  reading: ILoftComposition.IReading,
  out: Float64Array,
): void {
  let nx: number = 0;
  let ny: number = 0;
  let nz: number = 0;
  for (const { weight, reading: { normal } } of reading.parts) {
    nx += weight * normal[0]!;
    ny += weight * normal[1]!;
    nz += weight * normal[2]!;
  }
  const size: number = hypotBinary64(nx, ny, nz) || 1;
  out[0] = nx / size;
  out[1] = ny / size;
  out[2] = nz / size;
}

const CELL_LEAF_CAP: number = 48;
const CELL_GATHER_STEPS: number = 192;

function minDetailOf(node: ILoftComposition): number {
  if (node.type === "part") return node.solid.detail;
  let least: number = Infinity;
  for (let i: number = 0; i < node.children.length; ++i) {
    const childDetail: number = minDetailOf(node.children[i]!);
    if (childDetail < least) least = childDetail;
  }
  return least;
}

function gatherCellLeaves(
  bounds: Float64Array,
  nodes: Int32Array,
  root: number,
  cx: number,
  cy: number,
  cz: number,
  reach: number,
  cellGatherStack: number[],
  cellGatherKept: Int32Array,
): Int32Array | undefined {
  const reach2: number = reach * reach;
  let stackTop: number = 1;
  cellGatherStack[0] = root;
  let kept: number = 0;
  let steps: number = 0;
  while (stackTop > 0) {
    if (++steps > CELL_GATHER_STEPS) return undefined;
    const node: number = cellGatherStack[--stackTop]!;
    const k: number = 6 * node;
    const lx: number = bounds[k]!;
    const hx: number = bounds[k + 3]!;
    const dx: number = cx < lx ? lx - cx : cx > hx ? cx - hx : 0;
    const ly: number = bounds[k + 1]!;
    const hy: number = bounds[k + 4]!;
    const dy: number = cy < ly ? ly - cy : cy > hy ? cy - hy : 0;
    const lz: number = bounds[k + 2]!;
    const hz: number = bounds[k + 5]!;
    const dz: number = cz < lz ? lz - cz : cz > hz ? cz - hz : 0;
    if (dx * dx + dy * dy + dz * dz >= reach2) continue;
    const first: number = nodes[2 * node]!;
    const second: number = nodes[2 * node + 1]!;
    if (second < 0) {
      if (kept === CELL_LEAF_CAP) return undefined;
      cellGatherKept[kept++] = node;
    } else {
      cellGatherStack[stackTop++] = second;
      cellGatherStack[stackTop++] = first;
    }
  }
  return cellGatherKept.slice(0, kept);
}

function hasBlendDetail(node: ILoftComposition): boolean {
  if (node.type === "part") return false;
  if (node.detail !== undefined) return true;
  for (let i: number = 0; i < node.children.length; ++i) {
    if (hasBlendDetail(node.children[i]!)) return true;
  }
  return false;
}
