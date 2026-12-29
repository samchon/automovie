import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { ILoftBeside } from "./ILoftBeside";
import type { ILoftComposition } from "./ILoftComposition";
import type { ILoftSolidReading } from "./ILoftSolidReading";
import { enterLoftFrame } from "./enterLoftFrame";
import { finishLoftSolidReading } from "./finishLoftSolidReading";
import { leaveLoftFrame } from "./leaveLoftFrame";
import { loftBoxDistance } from "./loftBoxDistance";
import { loftBoxInReach } from "./loftBoxInReach";
import { nearestLoftTriangle } from "./nearestLoftTriangle";
import { needsLoftLength } from "./needsLoftLength";
import { pruneLoftComposition } from "./pruneLoftComposition";
import { readLoftComposition } from "./readLoftComposition";
import { turnLoftFrame } from "./turnLoftFrame";
import { windLoftSolid } from "./windLoftSolid";

/**
 * Read for every vertex of a part which other skin lies closest to it.
 *
 * The boxes of the part's own hierarchy go down against those of the others. A box
 * hands to its two halves only the parts, and of these only the triangles, that reach
 * into it, so vertices far from every join are left with a few boxes, and a vertex near
 * one looks through the triangles of its own box alone. The answer of one vertex is the
 * first guess for the next.
 *
 * @reference [fidget](https://github.com/mkeeter/fidget): a cell hands its children only what can matter in it
 * @reference [OpenVDB](https://github.com/AcademySoftwareFoundation/openvdb): a voxel of the band tries the triangles that its neighbours hold
 */
export function readLoftBeside({ part: { solid, frame }, joins, cutters, open }: {
  readonly part: ILoftComposition.IPart;
  readonly joins: readonly Omit<INear, "order">[];
  /** What is taken away from the part itself. */
  readonly cutters: readonly ILoftComposition[];
  /** What a vertex has that no other part reaches. */
  readonly open: ILoftBeside;
}): {
  /** For every vertex. One that lies deeper in another part than a cell and its join, and than what its skin rises over the triangles, is infinitely far within. */
  readonly others: readonly ILoftBeside[];
  /** How deep a vertex lies in another part, or any greater depth than `enough` where it lies deeper than that. */
  readonly depth: (v: number, enough: number) => number;
} {
  const { positions, normals, triangles, nodes, bounds } = solid;
  const count: number = positions.length / 3;
  const result: ILoftBeside[] = new Array<ILoftBeside>(count).fill(open);
  const seen: Uint8Array = new Uint8Array(count);
  const hints: Int32Array = new Int32Array(joins.length).fill(-1);
  // Exact 1-Lipschitz Euclidean mesh distance witnesses per join (`lastBound` is signed raw mesh distance or proven lower bound).
  const lastX: Float64Array = new Float64Array(joins.length);
  const lastY: Float64Array = new Float64Array(joins.length);
  const lastZ: Float64Array = new Float64Array(joins.length);
  const lastBound: Float64Array = new Float64Array(joins.length).fill(NaN);
  const hit: Float64Array = new Float64Array(3);
  const windOut: Float64Array = new Float64Array(1);
  const searchCursor: {
    solid: ILoftComposition.IPart["solid"];
    root: number | null;
    middle: ILoftComposition.IPart["middle"];
    leaves: Int32Array | undefined;
    reach: number | undefined;
    hint: number | undefined;
  } = {
    solid,
    root: 0,
    middle: undefined,
    leaves: undefined,
    reach: undefined,
    hint: undefined,
  };
  const isWithin = (
    cuts: readonly ILoftComposition[],
    x: number,
    y: number,
    z: number,
  ): boolean =>
    cuts.some(
      (cut) => (readLoftComposition(cut, x, y, z, CUT)?.distance ?? 1) < 0,
    );

  const settle = (
    v: number,
    near: readonly INear[],
    taken: readonly ILoftComposition[],
    exact: boolean = false,
  ): void => {
    if (seen[v] && !exact) return;
    seen[v] = 1;
    const o: number = 3 * v;
    const [x, y, z] = leaveLoftFrame(
      frame,
      positions[o]!,
      positions[o + 1]!,
      positions[o + 2]!,
    );
    const [nx, ny, nz] = turnLoftFrame(
      frame,
      normals[o]!,
      normals[o + 1]!,
      normals[o + 2]!,
    );
    const bare: boolean = isWithin(taken, x, y, z);
    let best: ILoftBeside | null = null;
    let fold: number = 0;
    for (const { order, part: other, width, cell, cuts } of near) {
      const skin: number = best
        ? cell === best.cell ? best.far : (best.far / best.cell) * cell
        : Math.max(cell, width);
      const limit: number = !bare && width > fold
        ? Math.max(skin, width)
        : skin;
      if (limit === -Infinity) continue;
      let reading: Pick<ILoftSolidReading, "distance" | "normal"> | null;
      if (!exact && other.root === null) {
        reading = { distance: -Infinity, normal: [0, 0, 0] };
      } else {
        const [a, b, c] = enterLoftFrame(other.frame, x, y, z);
        const hint: number = hints[order]!;
        // A point inside is deeper than the known depth where no skin lies within that depth.
        const around: number = exact || skin === -Infinity
          ? limit
          : Math.max(cell, width, -skin);
        const req: number = (around > 0 ? around : 0) + other.solid.rise;
        const lb: number = lastBound[order]!;
        let certified: boolean = false;
        reading = null;
        if (!exact && lb === lb) {
          const delta: number = hypotBinary64(
            a - lastX[order]!,
            b - lastY[order]!,
            c - lastZ[order]!,
          );
          if (lb < 0 && lb + delta < -req * (1 + 1e-12)) {
            reading = { distance: -Infinity, normal: [0, 0, 0] };
            certified = true;
          } else if (lb > 0 && lb - delta > req * (1 + 1e-12)) {
            reading = null;
            certified = true;
          }
        }
        if (!certified) {
          // A deeper incumbent can require more than the band retained by visit.
          // Only the original tree certifies a miss beyond that band.
          const search: ILoftComposition.IPart =
            around > Math.max(cell, width) ? all[order]!.part : other;
          searchCursor.solid = search.solid;
          searchCursor.root = search.root;
          searchCursor.middle = search.middle;
          searchCursor.leaves = search.leaves;
          searchCursor.reach = search.reach;
          searchCursor.hint = hint < 0 ? search.hint : hint;
          const nearest: number = nearestLoftTriangle(
            searchCursor,
            a,
            b,
            c,
            around,
            hit,
          );
          if (nearest >= 0) {
            hints[order] = nearest;
            reading = finishLoftSolidReading(
              search,
              a,
              b,
              c,
              nearest,
              hit[0]!,
              hit[1]!,
              hit[2]!,
              undefined,
              windOut,
            );
            const away: number = Math.sqrt(hit[0]!);
            lastX[order] = a;
            lastY[order] = b;
            lastZ[order] = c;
            lastBound[order] = windOut[0]! > 0 ? -away : away;
          } else if (exact) {
            reading = finishLoftSolidReading(
              search,
              a,
              b,
              c,
              nearest,
              hit[0]!,
              hit[1]!,
              hit[2]!,
            );
          } else if (nearest === -2) {
            reading = null;
            lastX[order] = a;
            lastY[order] = b;
            lastZ[order] = c;
            lastBound[order] = req;
          } else {
            const inside: boolean = windLoftSolid(search, a, b, c) > 0;
            reading = inside ? { distance: -Infinity, normal: [0, 0, 0] } : null;
            lastX[order] = a;
            lastY[order] = b;
            lastZ[order] = c;
            lastBound[order] = inside ? -req : req;
          }
        }
      }
      if (!reading || !(reading.distance <
        limit) || isWithin(cuts, x, y, z))
        continue;
      const joined: number = bare ? 0 : width;
      if (Math.abs(reading.distance) < joined && joined > fold) fold = joined;
      if (!(reading.distance < skin)) continue;
      if (reading.distance === -Infinity) {
        best = bare
          ? { far: -Infinity, cell, width: joined, fold, bare: true }
          : { far: -Infinity, cell, width: joined, fold };
        continue;
      }
      const [ox, oy, oz] = turnLoftFrame(other.frame, ...reading.normal);
      const cosine: number = nx * ox + ny * oy + nz * oz;
      if (reading.distance < -1e-6 * cell || cosine > 0)
        best = bare
          ? { far: reading.distance, cell, width: joined, fold, cosine, bare: true }
          : { far: reading.distance, cell, width: joined, fold, cosine };
    }
    if (best) result[v] = { ...best, fold };
    else if (fold > 0) result[v] = { ...open, fold };
  };

  const visit = (
    node: number,
    around: readonly INear[],
    taken: readonly ILoftComposition[],
  ): void => {
    const k: number = 6 * node;
    const spread: number = hypotBinary64(
      bounds[k + 3]! - bounds[k]!, bounds[k + 4]! - bounds[k + 1]!, bounds[k + 5]! - bounds[k + 2]!,
    ) / 2 * (1 + 1e-9);
    const [x, y, z] = leaveLoftFrame(
      frame,
      (bounds[k]! + bounds[k + 3]!) / 2,
      (bounds[k + 1]! + bounds[k + 4]!) / 2,
      (bounds[k + 2]! + bounds[k + 5]!) / 2,
    );
    const reaching = (
      cuts: readonly ILoftComposition[],
    ): readonly ILoftComposition[] => cuts.length === 0
      ? cuts
      : cuts.flatMap(
          (cut) => pruneLoftComposition(cut, x, y, z, spread, CUT) ?? [],
        );
    const near: INear[] = [];
    for (const one of around) {
      const { part, width, cell, cuts } = one;
      if (part.root === null) {
        near.push(cuts.length === 0 ? one : { ...one, cuts: reaching(cuts) });
        continue;
      }
      if (part.leaves && part.leaves.length <= FEW) {
        // Still prune child boxes that fall completely outside all <= FEW leaves without allocating a new leaf list.
        const [px, py, pz] = enterLoftFrame(part.frame, x, y, z);
        const reach: number = spread + Math.max(cell, width) + part.solid.rise;
        const reach2: number = reach * reach;
        const otherBounds: Float64Array = part.solid.bounds;
        let anyInReach: boolean = needsLoftLength(otherBounds, px, py, pz, reach, reach2);
        if (!anyInReach) {
          for (let i: number = 0; i < part.leaves.length; ++i) {
            const leaf: number = part.leaves[i]!;
            if (
              loftBoxInReach(
                otherBounds,
                leaf,
                px,
                py,
                pz,
                reach,
                reach2,
                loftBoxDistance(otherBounds, leaf, px, py, pz),
              )
            ) {
              anyInReach = true;
              break;
            }
          }
        }
        if (anyInReach) {
          near.push(cuts.length === 0 ? one : { ...one, cuts: reaching(cuts) });
        } else {
          const turns: number = windLoftSolid(part, px, py, pz);
          if (turns > 0) {
            near.push({
              ...one,
              part: {
                ...part,
                root: null,
                leaves: undefined,
                reach: undefined,
                hint: undefined,
                middle: { x: px, y: py, z: pz, turns },
              },
              cuts: reaching(cuts),
            });
          }
        }
        continue;
      }
      const kept: ILoftComposition | null = pruneLoftComposition(
        part,
        x,
        y,
        z,
        spread,
        Math.max(cell, width),
      );
      if (kept?.type === "part")
        near.push({ ...one, part: kept, cuts: reaching(cuts) });
    }
    if (near.length === 0) return;
    const own: readonly ILoftComposition[] = reaching(taken);
    const first: number = nodes[2 * node]!;
    const second: number = nodes[2 * node + 1]!;
    if (second >= 0) {
      visit(first, near, own);
      visit(second, near, own);
      return;
    }
    for (let i: number = 3 *
      first; i < 3 * (first -
      second); ++i)
      settle(triangles[i]!, near, own);
  };
  const all: INear[] = joins.map((join, order) => ({ ...join, order }));
  visit(0, all, cutters);

  // A vertex of no triangle lies on the place of another one, which has the same surroundings.
  if (solid.loose !== undefined) {
    for (let i: number = 0; i < solid.loose.length; ++i)
      settle(solid.loose[i]!, all, cutters);
  } else {
    const used: Uint8Array = new Uint8Array(count);
    for (let i: number = 0; i < triangles.length; ++i) used[triangles[i]!] = 1;
    for (let v: number = 0; v < count; ++v) if (!used[v]) settle(v, all, cutters);
  }
  return {
    others: result,
    depth: (v, enough) => {
      const { far, cell, width } = result[v]!;
      if (far > -Infinity || Math.max(cell, width) >= enough) return -far;
      settle(v, all, cutters, true);
      return -result[v]!.far;
    },
  };
}

/** A part that may shape another one, and what is taken away from it. */
interface INear {
  /** Number among all that join. */
  readonly order: number;
  readonly part: ILoftComposition.IPart;
  readonly width: number;
  /** Cell of the finer one of both. */
  readonly cell: number;
  readonly cuts: readonly ILoftComposition[];
}

/** Leaves of a part among which a search needs no shorter list. */
const FEW: number = 4;

/** Distance to a cut below which a point counts as within it. */
const CUT: number = 1e-6;
