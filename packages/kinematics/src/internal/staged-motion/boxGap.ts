import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieStagedBody,
  IAutoMovieStagedBound,
} from "@automovie/interface";

/**
 * Downward-rounded positive gap between an upper minimum and a lower maximum,
 * returning 0 on overlap or non-finite inputs and staying finite on huge differences.
 */
function directedGap(aboveLeast: number, belowMost: number): number {
  if (!Number.isFinite(aboveLeast) || !Number.isFinite(belowMost)) return 0;
  const raw: number = aboveLeast - belowMost;
  if (!(raw > 0)) return 0;
  if (!Number.isFinite(raw)) return Math.max(aboveLeast, -belowMost);
  const lo: number = AutoMovieGeometryMath.adjacentFloat64(raw, false);
  return lo > 0 ? lo : 0;
}

function axisGap(
  aLeast: number,
  aMost: number,
  bLeast: number,
  bMost: number,
): number {
  return aLeast > bMost
    ? directedGap(aLeast, bMost)
    : bLeast > aMost
      ? directedGap(bLeast, aMost)
      : 0;
}

function lowerProduct(a: number, b: number): number {
  const p: number = a * b;
  if (!(p > 0)) return 0;
  const lo: number = AutoMovieGeometryMath.adjacentFloat64(p, false);
  return lo > 0 ? lo : 0;
}

function lowerSum(a: number, b: number): number {
  const s: number = a + b;
  if (!(s > 0)) return 0;
  const lo: number = AutoMovieGeometryMath.adjacentFloat64(s, false);
  return lo > 0 ? lo : 0;
}

/**
 * Sound downward-rounded Euclidean distance lower bound between two axis-aligned boxes.
 *
 * Uses max-component scaling before squaring so large separations never overflow to
 * `Infinity`, and suppresses the downward directed Y gap whenever the upper box carries
 * a world terrain solid (which extends infinitely downward in clearance physics).
 */
export function boxGap(
  one: IAutoMovieStagedBound | undefined,
  other: IAutoMovieStagedBound | undefined,
  oneHasTerrain: boolean,
  otherHasTerrain: boolean,
): number {
  if (one === undefined || other === undefined) return 0;
  const gx: number = axisGap(one.least.x, one.most.x, other.least.x, other.most.x);
  // Terrain extends infinitely downward in world Y: a link below terrain's face
  // (`other.most.y < terrain.least.y`) penetrates the ground rather than clearing it.
  // Suppress the downward directed Y gap whenever the upper side carries terrain,
  // while retaining XZ gaps and certified separation above terrain.
  const gyOneAbove: number = oneHasTerrain
    ? 0
    : directedGap(one.least.y, other.most.y);
  const gyOtherAbove: number = otherHasTerrain
    ? 0
    : directedGap(other.least.y, one.most.y);
  const gy: number = gyOneAbove > gyOtherAbove ? gyOneAbove : gyOtherAbove;
  const gz: number = axisGap(one.least.z, one.most.z, other.least.z, other.most.z);
  const m: number = Math.max(gx, gy, gz);
  if (!(m > 0)) return 0;
  const separatedAxes: number = (gx > 0 ? 1 : 0) + (gy > 0 ? 1 : 0) + (gz > 0 ? 1 : 0);
  if (separatedAxes <= 1) return m;
  const scale = (g: number): number => {
    if (g === 0) return 0;
    if (g === m) return 1;
    const q: number = g / m;
    const lo: number = AutoMovieGeometryMath.adjacentFloat64(q, false);
    return lo > 0 ? lo : 0;
  };
  const rx: number = scale(gx);
  const ry: number = scale(gy);
  const rz: number = scale(gz);
  const sumSq: number = lowerSum(
    lowerSum(lowerProduct(rx, rx), lowerProduct(ry, ry)),
    lowerProduct(rz, rz),
  );
  const root: number = Math.max(
    1,
    AutoMovieGeometryMath.adjacentFloat64(Math.sqrt(sumSq), false),
  );
  const prod: number = m * root;
  if (!Number.isFinite(prod)) return m;
  const gap: number = AutoMovieGeometryMath.adjacentFloat64(prod, false);
  return gap > m ? gap : m;
}

/**
 * Lazy cached lookup telling whether a body's link (or any link of the body when `link < 0`)
 * carries a terrain solid.
 */
export function createTerrainLookup(
  bodies: readonly IAutoMovieStagedBody[],
): (body: number, link: number) => boolean {
  const terrainByBody: Map<number, Uint8Array> = new Map();
  return (body: number, link: number): boolean => {
    let flags: Uint8Array | undefined = terrainByBody.get(body);
    if (flags === undefined) {
      const staged: IAutoMovieStagedBody | undefined = bodies[body];
      if (!staged) return false;
      const count: number = staged.rig.links.length;
      // Extra trailing slot stores whether any link of this body carries terrain (for link === -1).
      flags = new Uint8Array(count + 1);
      const rawById: Map<string, boolean> = new Map();
      for (const rawLink of staged.rig.rig.links) {
        if (rawLink.solids.some(({ kind }) => kind === "terrain"))
          rawById.set(rawLink.id, true);
      }
      if (rawById.size > 0) {
        let anyTerrain: number = 0;
        for (let i: number = 0; i < count; ++i) {
          if (rawById.get(staged.rig.links[i]!.id)) {
            flags[i] = 1;
            anyTerrain = 1;
          }
        }
        flags[count] = anyTerrain;
      }
      terrainByBody.set(body, flags);
    }
    if (link < 0) return flags[flags.length - 1] === 1;
    return flags[link] === 1;
  };
}
