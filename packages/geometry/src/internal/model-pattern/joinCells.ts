import type {
  IAutoMoviePhysicalShape,
  IAutoMovieVector3,
} from "@automovie/interface";

import { weldDistance } from "../mesh-topology/weldDistance";
import type { IModelForm } from "../model-form/IModelForm";
import { convexCell } from "../model-form/convexCell";
import { readPhysicalBoxCorner } from "../physical-shape/pair/readPhysicalBoxCorner";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";

/**
 * Join convex solids that hold together into as few as fill the same space.
 *
 * Two of them are one where their common hull has just the volume of both, so
 * they share a whole side and nothing between them is filled. A solid that is
 * joined is tried against all others again, so bricks become rows and rows a wall.
 */
export function joinCells(forms: readonly IModelForm[]): IModelForm[] {
  if (forms.length <= 16) {
    const joined: IJoined[] = [];
    for (const form of forms) {
      let cell: IJoined = makeJoined(form, corners(form));
      if (cell.points.length > 0) {
        for (let i: number = joined.length - 1; i >= 0; --i) {
          const both: IJoined | null = join(joined[i]!, cell);
          if (both === null) continue;
          cell = both;
          joined.splice(i, 1);
          i = joined.length;
        }
      }
      joined.push(cell);
    }
    return joined.map(({ form }: IJoined): IModelForm => form);
  }

  const joined: (IJoined | null)[] = [];
  const grid: Map<string, number[]> = new Map();
  const oversized: number[] = [];
  let cellSize: number = 0;
  let maxAbsX: number = 0;
  let maxAbsY: number = 0;
  let maxAbsZ: number = 0;
  let seenStamp: Int32Array = new Int32Array(forms.length);
  let stamp: number = 0;
  const candidates: number[] = [];

  const updateBounds = (c: IJoined): void => {
    const ax: number = Math.max(Math.abs(c.minX), Math.abs(c.maxX));
    const ay: number = Math.max(Math.abs(c.minY), Math.abs(c.maxY));
    const az: number = Math.max(Math.abs(c.minZ), Math.abs(c.maxZ));
    if (ax > maxAbsX) maxAbsX = ax;
    if (ay > maxAbsY) maxAbsY = ay;
    if (az > maxAbsZ) maxAbsZ = az;
    if (cellSize === 0) {
      const span: number = Math.max(c.maxX - c.minX, c.maxY - c.minY, c.maxZ - c.minZ);
      if (span > 0 && span < Infinity) cellSize = span;
    }
  };

  const register = (slot: number, c: IJoined): void => {
    if (c.points.length === 0) return;
    updateBounds(c);
    if (cellSize === 0) {
      oversized.push(slot);
      return;
    }
    const inv: number = 1 / cellSize;
    const x0: number = Math.floor(c.minX * inv);
    const x1: number = Math.floor(c.maxX * inv);
    const y0: number = Math.floor(c.minY * inv);
    const y1: number = Math.floor(c.maxY * inv);
    const z0: number = Math.floor(c.minZ * inv);
    const z1: number = Math.floor(c.maxZ * inv);
    const nx: number = x1 - x0 + 1;
    const ny: number = y1 - y0 + 1;
    const nz: number = z1 - z0 + 1;
    if (
      !Number.isFinite(nx) || !Number.isFinite(ny) || !Number.isFinite(nz) ||
      nx * ny * nz > 64
    ) {
      oversized.push(slot);
      return;
    }
    for (let x: number = x0; x <= x1; ++x)
      for (let y: number = y0; y <= y1; ++y)
        for (let z: number = z0; z <= z1; ++z) {
          const key: string = `${x},${y},${z}`;
          let bucket: number[] | undefined = grid.get(key);
          if (bucket === undefined) {
            bucket = [];
            grid.set(key, bucket);
          }
          bucket.push(slot);
        }
  };

  const collectCandidates = (c: IJoined): boolean => {
    candidates.length = 0;
    if (cellSize === 0) return false;
    const wx: number = weldDistance(Math.max(maxAbsX, Math.abs(c.minX), Math.abs(c.maxX)));
    const wy: number = weldDistance(Math.max(maxAbsY, Math.abs(c.minY), Math.abs(c.maxY)));
    const wz: number = weldDistance(Math.max(maxAbsZ, Math.abs(c.minZ), Math.abs(c.maxZ)));
    const inv: number = 1 / cellSize;
    const x0: number = Math.floor((c.minX - wx) * inv);
    const x1: number = Math.floor((c.maxX + wx) * inv);
    const y0: number = Math.floor((c.minY - wy) * inv);
    const y1: number = Math.floor((c.maxY + wy) * inv);
    const z0: number = Math.floor((c.minZ - wz) * inv);
    const z1: number = Math.floor((c.maxZ + wz) * inv);
    const nx: number = x1 - x0 + 1;
    const ny: number = y1 - y0 + 1;
    const nz: number = z1 - z0 + 1;
    if (
      !Number.isFinite(nx) || !Number.isFinite(ny) || !Number.isFinite(nz) ||
      nx * ny * nz > 64
    )
      return false;
    if (seenStamp.length < joined.length) {
      seenStamp = new Int32Array(Math.max(joined.length, seenStamp.length * 2));
      stamp = 0;
    }
    ++stamp;
    for (let x: number = x0; x <= x1; ++x)
      for (let y: number = y0; y <= y1; ++y)
        for (let z: number = z0; z <= z1; ++z) {
          const bucket: number[] | undefined = grid.get(`${x},${y},${z}`);
          if (bucket === undefined) continue;
          for (let k: number = 0; k < bucket.length; ++k) {
            const slot: number = bucket[k]!;
            if (joined[slot] === null || seenStamp[slot] === stamp) continue;
            seenStamp[slot] = stamp;
            candidates.push(slot);
          }
        }
    let writeOversized: number = 0;
    for (let k: number = 0; k < oversized.length; ++k) {
      const slot: number = oversized[k]!;
      if (joined[slot] === null) continue;
      oversized[writeOversized++] = slot;
      if (seenStamp[slot] === stamp) continue;
      seenStamp[slot] = stamp;
      candidates.push(slot);
    }
    oversized.length = writeOversized;
    if (candidates.length > 1) candidates.sort((a, b) => b - a);
    return true;
  };

  for (const form of forms) {
    let cell: IJoined = makeJoined(form, corners(form));
    if (cell.points.length > 0) {
      for (;;) {
        let merged: boolean = false;
        if (collectCandidates(cell)) {
          for (let k: number = 0; k < candidates.length; ++k) {
            const idx: number = candidates[k]!;
            const existing: IJoined | null = joined[idx]!;
            if (existing === null) continue;
            const both: IJoined | null = join(existing, cell);
            if (both === null) continue;
            cell = both;
            joined[idx] = null;
            merged = true;
            break;
          }
        } else {
          for (let i: number = joined.length - 1; i >= 0; --i) {
            const existing: IJoined | null = joined[i]!;
            if (existing === null) continue;
            const both: IJoined | null = join(existing, cell);
            if (both === null) continue;
            cell = both;
            joined[i] = null;
            merged = true;
            break;
          }
        }
        if (!merged) break;
      }
    }
    const slot: number = joined.length;
    joined.push(cell);
    register(slot, cell);
  }
  const result: IModelForm[] = [];
  for (let i: number = 0; i < joined.length; ++i) {
    const entry: IJoined | null = joined[i]!;
    if (entry !== null) result.push(entry.form);
  }
  return result;
}

interface IJoined {
  readonly form: IModelForm;

  /** Corners in the pattern's frame, none for a round solid, which joins nothing. */
  readonly points: readonly IAutoMovieVector3[];
  readonly minX: number;
  readonly maxX: number;
  readonly minY: number;
  readonly maxY: number;
  readonly minZ: number;
  readonly maxZ: number;
}

function makeJoined(form: IModelForm, points: readonly IAutoMovieVector3[]): IJoined {
  let minX: number = Infinity;
  let maxX: number = -Infinity;
  let minY: number = Infinity;
  let maxY: number = -Infinity;
  let minZ: number = Infinity;
  let maxZ: number = -Infinity;
  for (let i: number = 0; i < points.length; ++i) {
    const p: IAutoMovieVector3 = points[i]!;
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
    if (p.z < minZ) minZ = p.z;
    if (p.z > maxZ) maxZ = p.z;
  }
  return { form, points, minX, maxX, minY, maxY, minZ, maxZ };
}

function join(a: IJoined, b: IJoined): IJoined | null {
  if (!a.points.length || !b.points.length || !meet(a, b))
    return null;
  const form: IModelForm | null = convexCell([...a.points, ...b.points]);
  if (!form?.cell) return null;
  const { radius, tolerance } = form.cell.hull;
  // Corners that are off by the weld distance change the volume by at most that
  // much over the surface, which the sphere around the hull bounds.
  const slack: number = 4 * Math.PI * radius * radius * tolerance;
  return Math.abs(form.cell.volume - filled(a.form) - filled(b.form)) <= slack
    ? makeJoined(form, form.cell.points)
    : null;
}

/** What the corners of a solid enclose, which for a round one is less than its volume. */
function filled({ cell, volume }: IModelForm): number {
  return cell?.volume ?? volume;
}

/** Whether the cached boxes around two solids come as near as rounding tells. */
function meet(a: IJoined, b: IJoined): boolean {
  const rx: number = Math.max(-a.minX, a.maxX, -b.minX, b.maxX);
  if (Math.max(a.minX, b.minX) - Math.min(a.maxX, b.maxX) > weldDistance(rx))
    return false;
  const ry: number = Math.max(-a.minY, a.maxY, -b.minY, b.maxY);
  if (Math.max(a.minY, b.minY) - Math.min(a.maxY, b.maxY) > weldDistance(ry))
    return false;
  const rz: number = Math.max(-a.minZ, a.maxZ, -b.minZ, b.maxZ);
  return Math.max(a.minZ, b.minZ) - Math.min(a.maxZ, b.maxZ) <= weldDistance(rz);
}

function corners({ solid, frame }: IModelForm): readonly IAutoMovieVector3[] {
  const own: readonly IAutoMovieVector3[] = solid ? cornersOf(solid) : [];
  return own.map(
    preparePoint({ position: frame.translation, rotation: frame.rotation }),
  );
}

function cornersOf(
  solid: IAutoMoviePhysicalShape,
): readonly IAutoMovieVector3[] {
  if (solid.kind === "hull") return solid.points;
  if (solid.kind !== "box") return [];
  return [0, 1, 2, 3, 4, 5, 6, 7].map((corner: number): IAutoMovieVector3 =>
    readPhysicalBoxCorner(solid.halfExtents, corner),
  );
}
