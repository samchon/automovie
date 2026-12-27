import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";
import { DEG2RAD } from "../rotation/quaternion/DEG2RAD";
import type { ILoftCell } from "./ILoftCell";
import type { ILoftComposition } from "./ILoftComposition";
import type { ILoftCrossing } from "./ILoftCrossing";
import type { ILoftFrame } from "./ILoftFrame";
import type { ILoftMesh } from "./ILoftMesh";
import type { ILoftSolidReading } from "./ILoftSolidReading";
import type { ILoftWindingEvidence } from "./ILoftWindingEvidence";
import { enterLoftFrame } from "./enterLoftFrame";
import { faceLoftCreases } from "./faceLoftCreases";
import { findLoftCrumbs } from "./findLoftCrumbs";
import { findTurnedLoftFaces } from "./findTurnedLoftFaces";
import { groupLoftSheets } from "./groupLoftSheets";
import { isSameLoftFrame } from "./isSameLoftFrame";
import { leaveLoftFrame } from "./leaveLoftFrame";
import { measureLoftRoom } from "./measureLoftRoom";
import { mendLoftFaces } from "./mendLoftFaces";
import { nearestLoftTriangle } from "./nearestLoftTriangle";
import { prepareLoftOwners } from "./prepareLoftOwners";
import { prepareLoftReturns } from "./prepareLoftReturns";
import { pruneLoftComposition } from "./pruneLoftComposition";
import { readLoftComposition } from "./readLoftComposition";
import { readLoftSolid } from "./readLoftSolid";
import { reflectLoftFrame } from "./reflectLoftFrame";
import { splitLoftFaces } from "./splitLoftFaces";
import { tellTurnedLoftTriangles } from "./tellTurnedLoftTriangles";
import { unfoldLoftFaces } from "./unfoldLoftFaces";

/**
 * Sizes from the middle of a cell that its pruned composition covers: half the
 * diagonal, and one more for a vertex that moves out of its cell.
 */
const BESIDE: number = Math.sqrt(3) / 2 + 1;

/** Share of a reading below which a part does not ask for its own fineness there. ESTIMATE: a fiftieth of a skin shows no detail. */
const LIGHT: number = 0.02;

function octaveOf(size: number): number {
  let level: number = 0;
  for (let s: number = size; s > 1; s /= 2) ++level;
  return level;
}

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
  // Seed an exterior `middle` (turns = 0) on every part that lacks one so
  // root/revived/fallback winding queries use O(log N) ray crossing instead of
  // walking the full dipole hierarchy in `sumLoftSolidAngles`.
  const rooted: ILoftComposition = (function seed(
    node: ILoftComposition,
  ): ILoftComposition {
    if (node.type !== "part")
      return { ...node, room: measureLoftRoom(node), children: node.children.map(seed) };
    if (node.middle !== undefined) return node;
    const b: Float64Array = node.solid.bounds;
    const sx: number = b[3]! - b[0]!;
    const sy: number = b[4]! - b[1]!;
    const sz: number = b[5]! - b[2]!;
    const maxAbs: number = Math.max(
      Math.abs(b[0]!),
      Math.abs(b[1]!),
      Math.abs(b[2]!),
      Math.abs(b[3]!),
      Math.abs(b[4]!),
      Math.abs(b[5]!),
    );
    const span: number = Math.max(
      sx,
      sy,
      sz,
      16 * Number.EPSILON * maxAbs,
      Number.MIN_VALUE * 64,
    );
    return {
      ...node,
      middle: {
        x: b[3]! + span + 0.13 * (sx + span),
        y: b[1]! + 0.37 * (sy + span),
        z: b[2]! + 0.29 * (sz + span),
        turns: 0,
      },
    };
  })(tree);
  const names: string[] = [];
  const placed: ILoftComposition.IPart[] = [];
  const box: number[] = [
    Infinity,
    Infinity,
    Infinity,
    -Infinity,
    -Infinity,
    -Infinity,
  ];
  let unit: number = Infinity;
  (function visit(node: ILoftComposition): void {
    if (node.type !== "part") return node.children.forEach(visit);
    names.push(node.name);
    placed.push(node);
    unit = Math.min(unit, node.solid.detail);
    // The skin rises above the triangles that the bounds hold. Beyond the grid its crossings
    // would find no cells and be lost.
    const { bounds: b, rise } = node.solid;
    for (let k = 0; k < 8; ++k)
      leaveLoftFrame(node.frame, b[k & 1 ? 3 : 0]!, b[k & 2 ? 4 : 1]!, b[k & 4 ? 5 : 2]!).forEach((
        v,
        a,
      ) => {
        box[a] = Math.min(box[a]!, v - rise);
        box[a + 3] = Math.max(box[a + 3]!, v + rise);
      });
  })(rooted);

  // Cells are cubes at whole multiples of the finest size.
  let span: number = 1;
  while (
    span * unit <
    2 * unit + Math.max(...[0, 1, 2].map((a) => box[a + 3]! - box[a]!))
  )
    span *= 2;
  const maxOctave: number = octaveOf(span);
  const origin: number[] = [0, 1, 2].map(
    // Aside of the middle by an uneven share of a cell, so that a face through the middle of a body lies on no side of a cell.
    (a) => (box[a]! + box[a + 3]!) / 2 - (span * unit) / 2 + 0.31 * unit,
  );
  // The plane that reflects a symmetric body parts cells from cells.
  if (symmetric) origin[0] = -(span * unit) / 2;
  const ox: number = origin[0]!;
  const oy: number = origin[1]!;
  const oz: number = origin[2]!;
  const from0: number = symmetric ? span / 2 : 0;
  const wide: number = span + 1;
  // Every cell reads what is left of the composition around it.
  const read = (
    near: ILoftComposition, x: number, y: number, z: number, limit: number,
  ): ILoftComposition.IReading | null =>
    readLoftComposition(
      near,
      ox + x * unit,
      oy + y * unit,
      oz + z * unit,
      limit,
    );
  const corners: Map<number, number> = new Map();
  const height = (
    near: ILoftComposition,
    x: number,
    y: number,
    z: number,
    size: number,
  ): number => {
    const key: number = (x * wide + y) * wide + z;
    let value: number | undefined = corners.get(key);
    if (value === undefined)
      corners.set(key, (value = read(near, x, y, z, 2 * size * unit)?.distance ?? Infinity));
    return value;
  };
  const placeOf: (part: ILoftComposition.IPart) => number = prepareLoftOwners(
    placed,
  );
  // Octave-indexed tables keep every Map/Set key within 32-bit SMI range `code(x, y, z)`.
  const crossingsByOctAxis: Map<number, number[] | null>[] = Array.from(
    { length: 3 * (maxOctave + 1) },
    () => new Map(),
  );
  const crossing = (
    near: ILoftComposition,
    x: number,
    y: number,
    z: number,
    axis: number,
    size: number,
    oct: number,
  ): number[] | null => {
    const table: Map<number, number[] | null> = crossingsByOctAxis[3 * oct +
      axis]!;
    const key: number = (x * wide + y) * wide + z;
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
      let reading: ILoftComposition.IReading | null = null;
      // A chord may have a second, opposing sheet closer to one end.
      // Keep the signed bracket and bisect only if the secant touched
      // that sheet. Halving to CROSSED of a cell suffices for a distance.
      const inward = start >= 0;
      for (let step = 0;; ++step) {
        const share: number = step < 2 && Math.abs(above - below) < Infinity
          ? Math.min(1 - RIM, Math.max(RIM, below / (below - above)))
          : 0.5;
        const at: number = low + share * (high - low);
        const moved: number = baseCoord + at * size;
        if (axis === 0) px = moved;
        else if (axis === 1) py = moved;
        else pz = moved;
        reading = read(near, px, py, pz, 2 * size * unit);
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
        let finest: number = Infinity;
        for (const { part, weight } of reading.parts)
          if (Math.abs(weight) > LIGHT)
            finest = Math.min(finest, part.solid.detail);
        const shift: number = reading.distance / unit;
        // The last reading moves the crossing plane the rest of the way.
        result = [
          px - shift * nx,
          py - shift * ny,
          pz - shift * nz,
          nx,
          ny,
          nz,
          finest,
          // The parts that shape the surface there.
          ...reading.parts.filter(({ weight }) => Math.abs(weight) > LIGHT).map((
            { part },
          ) => placeOf(part)),
        ];
      } else result = [px, py, pz, 0, 0, 0, Infinity];
    }
    table.set(key, result);
    return result;
  };

  const dividedByOct: Set<number>[] = Array.from(
    { length: maxOctave + 1 },
    () => new Set(),
  );
  const leavesByOct: Map<number, ILoftCell>[] = Array.from(
    { length: maxOctave + 1 },
    () => new Map(),
  );
  /**
   * Whether a cell is too large for a crossing on its rim: the surface turns on the way there or climbs a
   * step. Where two sheets meet, cells shrink two octaves further to keep them apart.
   */
  const tooLarge = (
    // Distance and normal at the middle, the finest detail there, and the size over it down to which two sheets are parted.
    [distance, fx, fy, fz, finest, parting]: readonly [number, number, number, number, number, number],
    [x, y, z]: ILoftCell["corner"], size: number, mark: readonly number[],
  ): boolean => {
    const turn: number = fx * mark[3]! + fy * mark[4]! + fz * mark[5]!;
    const off: number = Math.abs(distance / unit
      + fx * (mark[0]! - x - size / 2) + fy * (mark[1]! - y - size / 2) + fz * (mark[2]! - z - size / 2));
    return (turn < TURN.bent || off > STEP * size) &&
      // A mark ends with the parts that shape the surface there.
      size * unit > (turn < TURN.opposed && mark.length === 8 ? parting : COARSE.turning) * Math.min(finest, mark[6]!);
  };
  /** Cells whose middle looks too far from the surface (codes only, without retaining pruned trees). */
  const passedByOct: Set<number>[] = Array.from(
    { length: maxOctave + 1 },
    () => new Set(),
  );
  const slopeScratch: Float64Array = new Float64Array(3);
  const centerWinds: Map<ILoftComposition.IPart, ILoftWindingEvidence> = new Map();
  const divide = (
    around: ILoftComposition,
    x: number,
    y: number,
    z: number,
    size: number,
    oct: number,
  ): void => {
    if (x + size <= from0) return;
    // A single part is 1-Lipschitz up to its curvature lift `rise`, so no point of the
    // cell can cross zero beyond half the diagonal plus `2 * rise`. A blend is steeper.
    const blendReach: number = Math.sqrt(3) / 2 * STEEPEST * size * unit;
    const isPart: boolean = around.type === "part";
    const reach: number =
      around.type === "part"
        ? Math.min(
            blendReach,
            (Math.sqrt(3) / 2 * size * unit + 2 * around.solid.rise) * (1 + 1e-9),
          )
        : blendReach;
    const cx: number = ox + (x + size / 2) * unit;
    const cy: number = oy + (y + size / 2) * unit;
    const cz: number = oz + (z + size / 2) * unit;
    centerWinds.clear();
    // For a single part, no triangle within reach * (1 + 1e-12) + rise guarantees |distance| > reach
    // even inside, skipping the unbounded root-0 retry.
    const centre: ILoftComposition.IReading | null = readLoftComposition(
      around,
      cx,
      cy,
      cz,
      isPart ? reach * (1 + 1e-12) : reach,
      centerWinds,
      isPart,
    );
    if (!centre || Math.abs(centre.distance) > reach) {
      centerWinds.clear();
      passedByOct[oct]!.add((x * wide + y) * wide + z);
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
    if (near.type !== "part" && size * unit <= COARSE.flat * finest)
      finest = findFinest(near, [cx, cy, cz], size * unit, finest);
    slopeInto(centre, slopeScratch);
    const fx: number = slopeScratch[0]!;
    const fy: number = slopeScratch[1]!;
    const fz: number = slopeScratch[2]!;
    const middle: readonly [number, number, number, number, number, number] = [
      centre.distance,
      fx,
      fy,
      fz,
      finest,
      parting,
    ];
    let split: boolean = size * unit > COARSE.flat * finest || x < from0;
    if (!split && size > 1) {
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
          (Math.sqrt(3) / 2 * size * unit +
            2 * size * unit +
            near.solid.rise) *
            (1 +
            1e-9);
        const cellLeaves: Int32Array | undefined = gatherCellLeaves(
          near.solid.bounds,
          near.solid.nodes,
          near.root,
          near.middle.x,
          near.middle.y,
          near.middle.z,
          cellReach,
        );
        if (cellLeaves !== undefined)
          cellNear = { ...near, leaves: cellLeaves, reach: cellReach };
      }
      const halfSize: number = size / 2;
      // A gap or a wall thinner than the cell may lie between its edges. The
      // distances at the corners then leave the plane through the centre.
      for (
        let k = 0;
        k < 8 && !split && size * unit > parting * finest;
        ++k
      ) {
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
        split = Math.abs(actual - level) > PLANE * size * unit
          && Math.min(Math.abs(actual), Math.abs(centre.distance)) < PLANE * size * unit;
      }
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
    if (!split) {
      leavesByOct[oct]!.set((x * wide + y) * wide + z, {
        corner: [x, y, z],
        size,
        near,
      });
      return;
    }
    const half: number = size / 2;
    dividedByOct[oct]!.add((x * wide + y) * wide + z);
    // The middle of a cell is a corner of all of its parts, and it is read already.
    corners.set(
      ((x + half) * wide + y + half) * wide + z + half,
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
  const skinsOf: Map<number, { readonly skins: readonly ILoftComposition[]; readonly round: number }> = new Map();
  /**
   * Skins of a composition in a cell. What a round as wide as the cell joins is one skin there, and
   * only a narrower round, or none, leaves a crease between two.
   */
  const partSkins = (
    node: ILoftComposition,
    size: number,
  ): { readonly skins: ILoftComposition[]; readonly round: number } => {
    if (node.type === "part" || node.radius >= size)
      return { skins: [node], round: 0 };
    const within = node.children.map((child) => partSkins(child, size));
    return {
      skins: within.flatMap(({ skins }) => skins),
      round: Math.max(node.radius, ...within.map(({ round }) => round)),
    };
  };
  const placesOf = (node: ILoftComposition): number[] =>
    node.type === "part" ? [placeOf(node)] : node.children.flatMap(placesOf);
  /** Read the composition at a vertex. */
  const look = (id: number): ILoftComposition.IReading => {
    const o: number = 3 * id;
    const ax: number = positions[o]!;
    const ay: number = positions[o + 1]!;
    const az: number = positions[o + 2]!;
    const home = homes[id]!;
    const beside: boolean = hypotBinary64(ax - home[0], ay - home[1], az - home[2]) <
      BESIDE / 2 * reaches[id]!;
    // Evening out may carry a vertex on a crease farther than its cell reaches.
    return readLoftComposition(beside ? home[3] : rooted, ax, ay, az, reaches[id]!)
      // Without a limit nothing is too far for an answer.
      ?? readLoftComposition(rooted, ax, ay, az) as ILoftComposition.IReading;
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
    const landed: number = (LANDED * reaches[id]!) / 2;
    for (let step = 1;; ++step) {
      let reading: ILoftComposition.IReading = look(id);
      slopeInto(reading, slopeScratch);
      // On a fold the closest sheet can switch between two rounds.
      // Return towards the crossing of this cell that has the strongest
      // support from the old normal, and project from the same side.
      if (step === 1 && !creased[id] &&
        slopeScratch[0]! * normals[o]! + slopeScratch[1]! * normals[o +
          1]! + slopeScratch[2]! * normals[o +
          2]! < 0) {
        const start = positions.slice(o, o + 3);
        for (let shift = 0.5; shift <= 1; shift *= 2) {
          for (let a = 0; a < 3; ++a)
            positions[o + a] = start[a]! + shift * (seeds[o + a]! - start[a]!);
          const trial = look(id);
          slopeInto(trial, slopeScratch);
          if (
            slopeScratch[0]! * normals[o]! + slopeScratch[1]! * normals[o +
            1]! + slopeScratch[2]! * normals[o +
            2]! >
            0
          ) {
            reading = trial;
            break;
          }
          for (let a = 0; a < 3; ++a) positions[o + a] = start[a]!;
          slopeInto(reading, slopeScratch);
        }
      }
      const nx: number = slopeScratch[0]!;
      const ny: number = slopeScratch[1]!;
      const nz: number = slopeScratch[2]!;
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
      const reading: ILoftComposition.IReading | null = readLoftComposition(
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
    const found: { readonly skin: ILoftComposition; readonly far: number; readonly plane: number[] }[] = skins.flatMap(
      (skin) => {
        const plane = planeOf(skin, here);
        return plane ? [{ skin, ...plane }] : [];
      },
    );
    const [one, two, three] = found.sort((a, b) => a.far - b.far);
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
      for (
        let step: number = 0;
        step < STEPS && apart > MET * reaches[id]! / 2;
        ++step
      ) {
        const way: number[] = meet(
          planes.map(({ plane }) => plane),
          at,
          HELD * met.length,
        );
        const next: readonly number[] = at.map((v, a) => v + way[a]!);
        at = next;
        planes = met.flatMap(({ skin }) => planeOf(skin, next) ?? []);
        // The step may lead out of reach of a skin that ends there.
        if (planes.length < met.length) break;
        // Where skins cross flatly, a place close to both is still far from their crossing.
        apart =
          Math.max(...planes.map(({ far }) => far)) / spread(planes.map((
          { plane },
        ) => plane));
      }
      if (planes.length < met.length || !(apart <=
        MET * reaches[id]! / 2))
        continue;
      // Half of a cell.
      if (at.some((v, a) => Math.abs(v - (homes[id]![a] as number)) > reaches[id]! / 4)) continue;
      const [x, y, z] = at as [number, number, number];
      // Where two skins cross at the angle a, a round between them lowers the surface by sin a squared times a
      // sixth of its radius, and a third skin does it once more. The next landing follows it down.
      const sine: number = spread(planes.map(({ plane }) => plane));
      const drop: number = round / 6 * (met.length > 2 ? 2 : sine * sine);
      if (
        Math.abs(readLoftComposition(homes[id]![3], x, y, z, reaches[id]!)?.distance ?? Infinity) <=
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
  const seenByOctAxis: Set<number>[] = Array.from(
    { length: 3 * (maxOctave + 1) },
    () => new Set(),
  );
  const open: ILoftCell[] = [];
  for (let oct: number = 0; oct <= maxOctave; ++oct)
    for (const cell of leavesByOct[oct]!.values()) open.push(cell);
  const probeSb: readonly number[] = [-0.25, 0.25, 0.25, -0.25];
  const probeSc: readonly number[] = [-0.25, -0.25, 0.25, 0.25];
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
    const key: number = (fx * wide + fy) * wide + fz;
    const seenSet: Set<number> = seenByOctAxis[3 * oct + axis]!;
    if (seenSet.has(key)) return;
    seenSet.add(key);
    const half: number = size / 2;
    const divSet: Set<number> = dividedByOct[oct]!;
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
      if (ax < from0) ax = span - ax;
      const spot: number =
        (Math.floor(ax / size) * size * wide +
          Math.floor(ay / size) * size) * wide +
        Math.floor(az / size) * size;
      if (divSet.has(spot)) {
        isDivided = true;
        break;
      }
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
      const sb: number = probeSb[p]!;
      const sc: number = probeSc[p]!;
      let ax: number = axis === 0 ? mx : axis === 1 ? mx + sc : mx + sb;
      const ay: number = axis === 1 ? my : axis === 2 ? my + sc : my + sb;
      const az: number = axis === 2 ? mz : axis === 0 ? mz + sc : mz + sb;
      const mirrored: boolean = ax < from0;
      if (mirrored) ax = span - ax;
      for (let o: number = oct; o <= maxOctave; ++o) {
        const other: number = 1 << o;
        const spot: number =
          (Math.floor(ax / other) * other * wide +
            Math.floor(ay / other) * other) * wide +
          Math.floor(az / other) * other;
        const leafMap: Map<number, ILoftCell> = leavesByOct[o]!;
        let cell: ILoftCell | undefined = leafMap.get(spot);
        if (cell === undefined && passedByOct[o]!.has(spot)) {
          passedByOct[o]!.delete(spot);
          const pz: number = spot % wide;
          const py: number = Math.floor(spot / wide) % wide;
          const px: number = Math.floor(spot / (wide * wide));
          const cx: number = ox + unit * (px + other / 2);
          const cy: number = oy + unit * (py + other / 2);
          const cz: number = oz + unit * (pz + other / 2);
          cell = {
            corner: [px, py, pz],
            size: other,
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
      edges.push({ cells: around, from: [fx, fy, fz], axis, size, inside });
  };
  // A cell that comes back joins the end of the list, so its other edges follow.
  for (let idx: number = 0; idx < open.length; ++idx) {
    const { corner, size, near } = open[idx]!;
    const cx0: number = corner[0]!;
    const cy0: number = corner[1]!;
    const cz0: number = corner[2]!;
    const oct: number = octaveOf(size);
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
  const marks: number[][][] = Array.from({ length: count }, () => []);
  const { seeds, choose, thin } = prepareLoftReturns(marks, origin, unit);
  const owns: ILoftCell[] = [];
  /** Vertices in whose cell three skins cross on the surface. */
  const cornered: Set<number> = new Set();
  edges.forEach(({ cells: around, from, axis, size, inside }, i) => {
    const mark: number[] = crossing(
      cells[around[0]!.cell]!.near,
      from[0],
      from[1],
      from[2],
      axis,
      size,
      octaveOf(size),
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
    creased.push(
      met.some((p, i) =>
        met.some(
          (q, j) => j < i && p[3]! * q[3]! + p[4]! * q[4]! + p[5]! * q[5]! < TURN.creased,
        ),
      ),
    );
    if (!creased[id]) {
      choose(id, nx, ny, nz);
      continue;
    }
    land(id, 1);
    // A corner may lie in a cell whose edges not all of its skins cross.
    const all = partSkins(near, size * unit);
    skinsOf.set(id, all);
    if (crossStep(id, 3)) {
      cornered.add(id);
      continue;
    }
    skinsOf.set(id, {
      round: all.round,
      skins: all.skins.filter((skin) => {
        const places: number[] = placesOf(skin);
        return met.some(
          (mark) => mark.length > 7 && mark.slice(7).every((place) => places.includes(place)),
        );
      }),
    });
  }
  thin(faces, creased, skinsOf.keys(), normals, cornered, (id) => skinsOf.get(id)!.skins.map(placesOf));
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
    for (let id: number = 0; id < count; ++id) {
      const start: number = nbrOffsets[id]!;
      const ringSize: number = nbrLen[id]!;
      const o: number = 3 * id;
      const px: number = positions[o]!;
      const py: number = positions[o + 1]!;
      const pz: number = positions[o + 2]!;
      const nx: number = normals[o]!;
      const ny: number = normals[o + 1]!;
      const nz: number = normals[o + 2]!;
      let dx: number = 0;
      let dy: number = 0;
      let dz: number = 0;
      let least: number = 1;
      let bx: number = nx;
      let by: number = ny;
      let bz: number = nz;
      for (let k: number = start; k < start + ringSize; ++k) {
        const mo: number = 3 * nbrRaw[k]!;
        const mx: number = normals[mo]!;
        const my: number = normals[mo + 1]!;
        const mz: number = normals[mo + 2]!;
        const facingDot: number = nx * mx + ny * my + nz * mz;
        if (facingDot < least) {
          least = facingDot;
          bx = mx;
          by = my;
          bz = mz;
        }
        dx += (positions[mo]! - px) / ringSize;
        dy += (positions[mo + 1]! - py) / ringSize;
        dz += (positions[mo + 2]! - pz) / ringSize;
      }
      flat[id] = least > TURN.creased ? 1 : 0;
      if (creased[id]) {
        const tx: number = ny * bz - nz * by;
        const ty: number = nz * bx - nx * bz;
        const tz: number = nx * by - ny * bx;
        const share: number = (dx * tx +
          dy * ty +
          dz * tz) /
          (tx * tx + ty * ty + tz * tz ||
          1);
        moves[o] = share * tx / 2;
        moves[o + 1] = share * ty / 2;
        moves[o + 2] = share * tz / 2;
      } else {
        const rise: number = dx * nx + dy * ny + dz * nz;
        moves[o] = (dx - rise * nx) / 2;
        moves[o + 1] = (dy - rise * ny) / 2;
        moves[o + 2] = (dz - rise * nz) / 2;
      }
    }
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
        step = meetWithin(planes, here, SPRING * planes.length, low, high);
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
  if (findTurnedLoftFaces({ positions, normals, faces }).length > 0) {
    const neighbors: Set<number>[] = Array.from({ length: count }, (_, id) => {
      const set: Set<number> = new Set();
      const start: number = nbrOffsets[id]!;
      for (let k: number = start; k < start + nbrLen[id]!; ++k)
        set.add(nbrRaw[k]!);
      return set;
    });
    unfoldLoftFaces({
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
    const { charts: places, period } = placed[owner]!.solid;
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
  const twins: number[] = symmetric
    ? placed.map(({ solid, frame }) => {
        const across: ILoftFrame = reflectLoftFrame(frame);
        return placed.findIndex(
          (other) => other.solid === solid && isSameLoftFrame(other.frame, across),
        );
      })
    : [];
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
    const nearest: number = nearestLoftTriangle(part, x, y, z, Infinity, hit);
    if (nearest < 0) {
      own(owner, readLoftSolid(part, x, y, z)!);
      continue;
    }
    const { triangles } = part.solid;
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

  const { indices: split } = splitLoftFaces({ positions, normals, faces });
  const indices: number[] = [];
  let next: number = 0;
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
  const sizes: number[] = Array.from({ length: total }, (_, id) => reaches[id % count]! / 2);
  const crumbs: readonly (readonly number[])[] = findLoftCrumbs({ positions, indices, cells: sizes });
  const lost: ReadonlySet<number> = new Set(crumbs.flat());
  const { indices: kept, dropped } = mendLoftFaces({
    positions,
    normals,
    // All corners of a face belong to one piece, so whole faces go.
    indices: lost.size ? indices.filter((id) => !lost.has(id)) : indices,
    creased,
    cells: sizes,
    half: symmetric ? count : null,
    measure: (x, y, z) => readLoftComposition(rooted, x, y, z)?.distance ?? Infinity,
  });
  // Vertices keep their order, so a reflected one still follows its source by half of all.
  const places: Int32Array = new Int32Array(total);
  let left: number = 0;
  for (let id: number = 0; id < total; ++id) places[id] = dropped.has(id) || lost.has(id) ? -1 : left++;
  const stays = (width: number) => (_: number, i: number): boolean => places[Math.floor(i / width)]! >= 0;
  const mesh = {
    positions: Float64Array.from(positions.filter(stays(3))),
    normals: Float64Array.from(normals.filter(stays(3))),
    indices: Uint32Array.from(kept, (id) => places[id]!),
  };
  return {
    ...mesh,
    owners: Int32Array.from(owners.filter(stays(1))),
    charts: Float64Array.from(charts.filter(stays(2))),
    partners: symmetric
      ? Uint32Array.from({ length: left }, (_, id) => (id < left / 2
          ? id + left / 2
          : id - left / 2))
      : null,
    parts: names,
    turned: tellTurnedLoftTriangles(mesh.indices, mesh.positions, mesh.normals),
    crumbs: {
      count: crumbs.length,
      at: crumbs.length ? positions.slice(3 * crumbs[0]![0]!, 3 * crumbs[0]![0]! + 3) as [number, number, number] : null,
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

/**
 * Finest detail of the parts whose skin passes through a cell with this middle, or the given one if
 * none is finer. A fine part may enter a coarse cell between its edges and shape neither its middle
 * nor a crossing on its rim.
 */
function findFinest(
  node: ILoftComposition, [x, y, z]: readonly [number, number, number], side: number, finest: number,
): number {
  if (node.type !== "part")
    return node.children.reduce((least, child) => findFinest(child, [x, y, z], side, least), finest);
  const { detail } = node.solid;
  if (detail >= finest || side <= COARSE.turning * detail) return finest;
  const reach: number = Math.sqrt(3) / 2 * side;
  return Math.abs(readLoftComposition(node, x, y, z, reach)?.distance ?? Infinity) <= reach ? detail : finest;
}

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
  const moved: number[] = meet(marks, mean, SPRING * marks.length);
  return moved.map((v, a) =>
    Math.min(corner[a]! + size, Math.max(corner[a]!, mean[a]! + v)),
  );
}

/**
 * Step from a point to where planes meet, within bounds of the step along each axis.
 *
 * Where they meet outside, the axis that leaves its bounds farthest is held on them
 * and the others are solved again, so the step follows the line of two planes to the
 * bound. That takes three solves more at most.
 */
function meetWithin(
  planes: number[][], from: readonly number[], spring: number, low: readonly number[], high: readonly number[],
): number[] {
  const held: (number | null)[] = [null, null, null];
  for (;;) {
    const step: number[] = meet(planes, from, spring, held);
    let out: number = -1;
    let farthest: number = 0;
    for (let a: number = 0; a < 3; ++a) {
      const beyond: number = Math.max(low[a]! - step[a]!, step[a]! - high[a]!);
      if (held[a] === null && beyond > farthest) [out, farthest] = [a, beyond];
    }
    if (out < 0) return step;
    held[out] = step[out]! < low[out]! ? low[out]! : high[out]!;
  }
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

/**
 * Step from a point to where planes, given by point and normal, meet. A weak
 * spring holds the directions that no plane decides. The step along a held axis is
 * given.
 */
function meet(
  planes: readonly number[][], from: readonly number[], spring: number, held: readonly (number | null)[] = [
    null,
    null,
    null,
  ],
): number[] {
  let [xx, xy, xz, yy, yz, zz, bx, by, bz] = [
    spring,
    0,
    0,
    spring,
    0,
    spring,
    0,
    0,
    0,
  ];
  for (
    const [px, py, pz, nx, ny, nz] of
    planes as [number, number, number, number, number, number][]
  ) {
    const d: number = nx * (px -
      from[0]!) +
      ny * (py -
      from[1]!) +
      nz * (pz -
      from[2]!);
    xx += nx * nx;
    xy += nx * ny;
    xz += nx * nz;
    yy += ny * ny;
    yz += ny * nz;
    zz += nz * nz;
    bx += d * nx;
    by += d * ny;
    bz += d * nz;
  }
  const [hx, hy, hz] = held as [number | null, number | null, number | null];
  if (hx !== null) {
    [by, bz] = [by - xy * hx, bz - xz * hx];
    [xx, xy, xz, bx] = [1, 0, 0, hx];
  }
  if (hy !== null) {
    [bx, bz] = [bx - xy * hy, bz - yz * hy];
    [yy, xy, yz, by] = [1, 0, 0, hy];
  }
  if (hz !== null) {
    [bx, by] = [bx - xz * hz, by - yz * hz];
    [zz, xz, yz, bz] = [1, 0, 0, hz];
  }
  const [ca, cb, cc]: number[] = [
    yy * zz - yz * yz,
    xz * yz - xy * zz,
    xy * yz - xz * yy,
  ];
  const size3: number = xx * ca! + xy * cb! + xz * cc!;
  return [
    (ca! * bx + cb! * by + cc! * bz) / size3,
    (cb! * bx + (xx * zz - xz * xz) * by + (xy * xz - xx * yz) * bz) / size3,
    (cc! * bx + (xy * xz - xx * yz) * by + (xx * yy - xy * xy) * bz) / size3,
  ];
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
const cellGatherStack: Int32Array = new Int32Array(128);
const cellGatherKept: Int32Array = new Int32Array(CELL_LEAF_CAP);

function gatherCellLeaves(
  bounds: Float64Array,
  nodes: Int32Array,
  root: number,
  cx: number,
  cy: number,
  cz: number,
  reach: number,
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
