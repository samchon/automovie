import { MINIMUM_NORMAL_BINARY64 } from "../binary64/MINIMUM_NORMAL_BINARY64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { ILoftBeside } from "./ILoftBeside";
import type { ILoftComposition } from "./ILoftComposition";
import type { ILoftSolidReading } from "./ILoftSolidReading";
import type { ILoftWindingEvidence } from "./ILoftWindingEvidence";
import { enterLoftFrame } from "./enterLoftFrame";
import { finishLoftSolidReading } from "./finishLoftSolidReading";
import { leaveLoftFrame } from "./leaveLoftFrame";
import { loftBoxDistance } from "./loftBoxDistance";
import { loftBoxInReach } from "./loftBoxInReach";
import { createNearestScratch } from "./createNearestScratch";
import { nearestLoftTriangle } from "./nearestLoftTriangle";
import { needsLoftLength } from "./needsLoftLength";
import { pruneLoftComposition } from "./pruneLoftComposition";
import { readLoftComposition } from "./readLoftComposition";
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
  const lastBound: Float64Array = new Float64Array(joins.length);
  const lastTurns: Int32Array = new Int32Array(joins.length);
  const hit: Float64Array = new Float64Array(3);
  const scratch = createNearestScratch();
  const windOut: Float64Array = new Float64Array(1);
  const visitEvidence: Map<ILoftComposition.IPart, ILoftWindingEvidence> = new Map();
  const searchCursor: {
    solid: ILoftComposition.IPart["solid"];
    root: number | null;
    middle: ILoftComposition.IPart["middle"];
    middleClear: number | undefined;
    leaves: Int32Array | undefined;
    reach: number | undefined;
    hint: number | undefined;
  } = {
    solid,
    root: 0,
    middle: undefined,
    middleClear: undefined,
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
    const px0: number = positions[o]!;
    const py0: number = positions[o + 1]!;
    const pz0: number = positions[o + 2]!;
    const nx0: number = normals[o]!;
    const ny0: number = normals[o + 1]!;
    const nz0: number = normals[o + 2]!;
    let x: number = px0;
    let y: number = py0;
    let z: number = pz0;
    let nx: number = nx0;
    let ny: number = ny0;
    let nz: number = nz0;
    if (frame !== null) {
      const { axes: [fp, fq, fr], origin: fo } = frame;
      x = fo[0] + px0 * fp[0] + py0 * fq[0] + pz0 * fr[0];
      y = fo[1] + px0 * fp[1] + py0 * fq[1] + pz0 * fr[1];
      z = fo[2] + px0 * fp[2] + py0 * fq[2] + pz0 * fr[2];
      nx = nx0 * fp[0] + ny0 * fq[0] + nz0 * fr[0];
      ny = nx0 * fp[1] + ny0 * fq[1] + nz0 * fr[1];
      nz = nx0 * fp[2] + ny0 * fq[2] + nz0 * fr[2];
    }
    const bare: boolean = taken.length > 0 && isWithin(taken, x, y, z);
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
        let a: number = x;
        let b: number = y;
        let c: number = z;
        const otherFrame = other.frame;
        if (otherFrame !== null) {
          const { axes: [op, oq, or], origin: oo } = otherFrame;
          const dx: number = x - oo[0];
          const dy: number = y - oo[1];
          const dz: number = z - oo[2];
          a = op[0] * dx + op[1] * dy + op[2] * dz;
          b = oq[0] * dx + oq[1] * dy + oq[2] * dz;
          c = or[0] * dx + or[1] * dy + or[2] * dz;
        }
        const hint: number = hints[order]!;
        // A point inside is deeper than the known depth where no skin lies within that depth.
        const around: number = exact || skin === -Infinity
          ? limit
          : Math.max(cell, width, -skin);
        const req: number = (around > 0 ? around : 0) + other.solid.rise;
        const lb: number = lastBound[order]!;
        const prevClear: number = lb < 0 ? -lb : lb > 0 ? lb : 0;
        const delta: number =
          prevClear > 0
            ? hypotBinary64(
                a - lastX[order]!,
                b - lastY[order]!,
                c - lastZ[order]!,
              )
            : Infinity;
        let certified: boolean = false;
        reading = null;
        if (!exact && prevClear > 0) {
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
          searchCursor.middleClear = search.middleClear;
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
            searchCursor.solid,
            scratch,
          );
          if (nearest >= 0) {
            hints[order] = nearest;
            const bestSq: number = hit[0]!;
            const away: number =
              bestSq >= MINIMUM_NORMAL_BINARY64 && bestSq < Infinity
                ? Math.sqrt(bestSq)
                : 0;
            const dualCertified: boolean =
              prevClear > 0 &&
              (delta < prevClear * (1 - 1e-12) ||
                (away > 0 && delta < (prevClear + away) * (1 - 1e-11)));
            const knownTurns: number | undefined = dualCertified
              ? lastTurns[order]!
              : undefined;
            reading = finishLoftSolidReading(
              search,
              a,
              b,
              c,
              nearest,
              bestSq,
              hit[1]!,
              hit[2]!,
              knownTurns,
              windOut,
              false,
              scratch,
            );
            const turns: number =
              knownTurns !== undefined ? knownTurns : windOut[0]!;
            lastX[order] = a;
            lastY[order] = b;
            lastZ[order] = c;
            lastBound[order] = turns > 0 ? -away : away;
            lastTurns[order] = turns;
          } else if (exact) {
            const bestSq: number = hit[0]!;
            const curClear: number =
              bestSq >= MINIMUM_NORMAL_BINARY64 && bestSq < Infinity
                ? Math.sqrt(bestSq)
                : 0;
            const dualCertified: boolean =
              prevClear > 0 &&
              (delta < prevClear * (1 - 1e-12) ||
                (curClear > 0 && delta < (prevClear + curClear) * (1 - 1e-11)));
            reading = finishLoftSolidReading(
              search,
              a,
              b,
              c,
              nearest,
              bestSq,
              hit[1]!,
              hit[2]!,
              dualCertified ? lastTurns[order]! : undefined,
              undefined,
              false,
              scratch,
            );
          } else if (nearest === -2) {
            reading = null;
            lastX[order] = a;
            lastY[order] = b;
            lastZ[order] = c;
            lastBound[order] = req;
            lastTurns[order] = 0;
          } else {
            const dualCertified: boolean =
              prevClear > 0 &&
              (delta < prevClear * (1 - 1e-12) ||
                (req > 0 && req < Infinity && delta < (prevClear + req) * (1 - 1e-11)));
            const turns: number = dualCertified
              ? lastTurns[order]!
              : windLoftSolid(search, a, b, c);
            const inside: boolean = turns > 0;
            reading = inside ? { distance: -Infinity, normal: [0, 0, 0] } : null;
            lastX[order] = a;
            lastY[order] = b;
            lastZ[order] = c;
            lastBound[order] = inside ? -req : req;
            lastTurns[order] = turns;
          }
        }
      }
      if (
        !reading ||
        reading.distance >= limit ||
        (cuts.length > 0 && isWithin(cuts, x, y, z))
      )
        continue;
      const joined: number = bare ? 0 : width;
      if (Math.abs(reading.distance) < joined && joined > fold) fold = joined;
      if (reading.distance >= skin) continue;
      if (reading.distance === -Infinity) {
        best = bare
          ? { far: -Infinity, cell, width: joined, fold, bare: true, order }
          : { far: -Infinity, cell, width: joined, fold, order };
        continue;
      }
      const rnx: number = reading.normal[0]!;
      const rny: number = reading.normal[1]!;
      const rnz: number = reading.normal[2]!;
      let ox: number = rnx;
      let oy: number = rny;
      let oz: number = rnz;
      const oFrame = other.frame;
      if (oFrame !== null) {
        const { axes: [op, oq, or] } = oFrame;
        ox = rnx * op[0] + rny * oq[0] + rnz * or[0];
        oy = rnx * op[1] + rny * oq[1] + rnz * or[1];
        oz = rnx * op[2] + rny * oq[2] + rnz * or[2];
      }
      const cosine: number = nx * ox + ny * oy + nz * oz;
      if (reading.distance < -1e-6 * cell || cosine > 0)
        best = bare
          ? { far: reading.distance, cell, width: joined, fold, cosine, bare: true, order }
          : { far: reading.distance, cell, width: joined, fold, cosine, order };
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
          const lb: number = lastBound[one.order]!;
          const prevClear: number = lb < 0 ? -lb : lb > 0 ? lb : 0;
          const dPrev: number =
            prevClear > 0
              ? hypotBinary64(
                  px - lastX[one.order]!,
                  py - lastY[one.order]!,
                  pz - lastZ[one.order]!,
                )
              : Infinity;
          const turns: number =
            prevClear > 0 &&
            (dPrev < prevClear * (1 - 1e-12) ||
              (reach > 0 && reach < Infinity && dPrev < (prevClear + reach) * (1 - 1e-11)))
              ? lastTurns[one.order]!
              : windLoftSolid(part, px, py, pz);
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
      const lb: number = lastBound[one.order]!;
      const prevClear: number = lb < 0 ? -lb : lb > 0 ? lb : 0;
      let evidence: Map<ILoftComposition.IPart, ILoftWindingEvidence> | undefined;
      if (prevClear > 0) {
        const [px, py, pz] = enterLoftFrame(part.frame, x, y, z);
        const dPrev: number = hypotBinary64(
          px - lastX[one.order]!,
          py - lastY[one.order]!,
          pz - lastZ[one.order]!,
        );
        if (dPrev < prevClear * (1 - 1e-12)) {
          visitEvidence.clear();
          visitEvidence.set(part, {
            solid: part.solid,
            root: part.root,
            middle: part.middle,
            leaves: part.leaves,
            reach: part.reach,
            x: px,
            y: py,
            z: pz,
            turns: lastTurns[one.order]!,
            nearest: -1,
            clear: (prevClear - dPrev) * (1 - 1e-12),
          });
          evidence = visitEvidence;
        }
      }
      const kept: ILoftComposition | null = pruneLoftComposition(
        part,
        x,
        y,
        z,
        spread,
        Math.max(cell, width),
        evidence,
      );
      if (evidence !== undefined) visitEvidence.clear();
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
