import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanLidBoundaries } from "../eye-rig/IHumanLidBoundaries";
import { deriveHumanLidMargins } from "../eye-rig/deriveHumanLidMargins";
import { humanEyelidPortBand } from "../head/eyelid-port/humanEyelidPortBand";
import { HUMAN_LASH_SMOOTHING } from "./HUMAN_LASH_SMOOTHING";
import { HUMAN_LASH_WALL_REACH } from "./HUMAN_LASH_WALL_REACH";
import type { IHumanLashDiagnostic } from "./IHumanLashDiagnostic";
import type { IHumanLashMargin } from "./IHumanLashMargin";
import type { IHumanLashMargins } from "./IHumanLashMargins";
import type { IHumanLashSurface } from "./IHumanLashSurface";
import { measureHumanLashLine } from "./measureHumanLashLine";

/**
 * Recover each lid's ciliary line and posterior edge from the eyelid ports.
 *
 * The port strip runs from the outer skin to the orbital lining. An edge of a
 * strip triangle whose two corners both belong to neither the strip nor the
 * lining lies on the strip's skin side; together those edges close one cycle
 * round each eye, the anterior lid margin. Split it at the canthi, its
 * lateral extrema, as `deriveHumanLidMargins` splits the posterior cycle it
 * recovers from the lining's side. The path crossing the eye centre's
 * sagittal plane higher is the upper lid's.
 *
 * A generated lid is one continuous chart without strip or lining names. Its
 * published stations stand in for them: the skin reaches up to the anterior
 * station, the lining starts at the posterior one and the strip lies between.
 *
 * A pocket cut straight from the skin has no strip. The skin's last vertices
 * before the pocket then form the anterior margin, and the pocket's first ones
 * the posterior. The two lie one arbitrary edge of the mesh apart, which is no
 * depth of a margin, so such a lid also gives the pocket's wall and the skin
 * beside the line.
 *
 * @param surface Rest skin and its charts.
 * @param centres Rest globe centre of each eye, or undefined without an eye.
 * @returns Each eye's margins, medial to lateral, or its located faults.
 */
export function deriveHumanLashMargins(
  surface: IHumanLashSurface,
  centres: Readonly<Record<"left" | "right", AutoMovieVector3Tuple | undefined>>,
): IHumanLashMargins {
  const { positions, indices, coordinates, owners, lidMargins }: IHumanLashSurface = surface;
  const pockets: ReadonlySet<string> = new Set([
    "eye.pocket",
    "eye.pocket.mirror",
  ]);
  const strips: ReadonlySet<string> = new Set(
    [...pockets].map((pocket: string): string => humanEyelidPortBand(pocket)),
  );
  const stations: ({ readonly anterior: number; readonly posterior: number } | undefined)[] = owners.map(
    (owner: string): (typeof stations)[number] => lidMargins?.[owner],
  );
  const cut: boolean = owners.every((owner: string, index: number): boolean =>
    !strips.has(owner) && stations[index] === undefined);
  // Owner kind: 0 outer skin, 1 lining, 2 strip or a pocket without one.
  const kinds: Uint8Array = Uint8Array.from(owners, (owner: string): number =>
    strips.has(owner) || (cut && pockets.has(owner)) ? 2 : pockets.has(owner) ? 1 : 0,
  );
  const count: number = positions.length / 3;
  function kind(vertex: number): number {
    const owner: number = coordinates[3 * vertex]!;
    const margin: (typeof stations)[number] = stations[owner];
    if (margin === undefined) return kinds[owner]!;
    const station: number = coordinates[3 * vertex + 1]!;
    return station >= margin.posterior ? 1 : station > margin.anterior ? 2 : 0;
  }
  function key(a: number, b: number): number {
    return a < b ? a * count + b : b * count + a;
  }
  // The strip triangle on each ciliary edge and the edge's neighbours.
  const shelves: Map<number, [number, number, number]> = new Map();
  const links: Map<number, number[]> = new Map();
  const doubled: Set<number> = new Set();
  for (let offset: number = 0; offset + 2 < indices.length; offset += 3) {
    const c0: number = indices[offset]!;
    const c1: number = indices[offset + 1]!;
    const c2: number = indices[offset + 2]!;
    const k0: number = kind(c0);
    const k1: number = kind(c1);
    const k2: number = kind(c2);
    if (k0 !== 2 && k1 !== 2 && k2 !== 2) continue;
    for (let corner: number = 0; corner < 3; ++corner) {
      const a: number = corner === 0 ? c0 : corner === 1 ? c1 : c2;
      const b: number = corner === 0 ? c1 : corner === 1 ? c2 : c0;
      const ka: number = corner === 0 ? k0 : corner === 1 ? k1 : k2;
      const kb: number = corner === 0 ? k1 : corner === 1 ? k2 : k0;
      if (ka !== 0 || kb !== 0) continue;
      const edge: number = key(a, b);
      if (shelves.has(edge)) {
        doubled.add(Math.min(a, b));
        continue;
      }
      const opp: number = corner === 0 ? c2 : corner === 1 ? c0 : c1;
      shelves.set(edge, [a, b, opp]);
      const linksA: number[] | undefined = links.get(a);
      if (linksA === undefined) links.set(a, [b]);
      else linksA.push(b);
      const linksB: number[] | undefined = links.get(b);
      if (linksB === undefined) links.set(b, [a]);
      else linksB.push(a);
    }
  }
  const boundaries: IHumanLidBoundaries = deriveHumanLidMargins(
    surface,
    lidMargins,
  );
  return {
    left: side("left", -1),
    right: side("right", 1),
  };

  function side(name: "left" | "right", sign: number): IHumanLashMargins.ISide {
    const diagnostics: IHumanLashDiagnostic[] = [];
    function fault(
      row: "upper" | "lower" | null,
      path: string,
      vertex: number | null,
      reason: string,
    ): IHumanLashMargins.IFailure {
      diagnostics.push({ side: name, row, path, vertex, reason });
      return { success: false, diagnostics };
    }
    const centre: AutoMovieVector3Tuple | undefined = centres[name];
    if (centre === undefined)
      return fault(null, `$skin.restBones.${name}Eye`, null, "the eye has no rest frame");
    const cycle: number[] = [...links.keys()]
      .filter((vertex: number): boolean => Math.sign(positions[3 * vertex + 2]!) === sign)
      .sort((a: number, b: number): number => a - b);
    const anteriorPath: string = `$skin.eyelid.${name}.anterior`;
    if (cycle.length === 0)
      return fault(null, anteriorPath, null, "the eye has no eyelid port");
    for (const vertex of cycle) {
      if (doubled.has(vertex))
        return fault(null, anteriorPath, vertex, "a ciliary edge borders two strip triangles");
      if (links.get(vertex)!.length !== 2)
        return fault(null, anteriorPath, vertex, "the ciliary line branches or ends");
    }
    function z(vertex: number): number {
      return positions[3 * vertex + 2]!;
    }
    const start: number = cycle.reduce(
      (a: number, b: number): number => (z(b) < z(a) ? b : a),
    );
    const end: number = cycle.reduce(
      (a: number, b: number): number => (z(b) > z(a) ? b : a),
    );
    function walk(next: number): number[] | number {
      const path: number[] = [start, next];
      while (next !== end) {
        if (path.length > cycle.length) return next;
        const pair: number[] = links.get(next)!;
        next = pair[0] === path.at(-2) ? pair[1]! : pair[0]!;
        path.push(next);
      }
      return path;
    }
    const first: number[] | number = walk(links.get(start)![0]!);
    const second: number[] | number = walk(links.get(start)![1]!);
    if (typeof first === "number")
      return fault(null, anteriorPath, first, "the ciliary line does not join its canthi");
    if (typeof second === "number")
      return fault(null, anteriorPath, second, "the ciliary line does not join its canthi");
    if (first.length + second.length !== cycle.length + 2)
      return fault(null, anteriorPath, start, "the ciliary line is disconnected");
    const anterior: [number[], number[]] | null = order(first, second);
    if (anterior === null)
      return fault(null, anteriorPath, start, "the ciliary line misses the eye's sagittal plane");
    const pair: [number[], number[]] | undefined = boundaries.margins.get(sign);
    const posteriorPath: string = `$skin.eyelid.${name}.posterior`;
    if (pair === undefined)
      return fault(null, posteriorPath, null, "the eye has no posterior lid margin");
    const posterior: [number[], number[]] | null = order(pair[0], pair[1]);
    if (posterior === null)
      return fault(null, posteriorPath, pair[0][0] ?? null, "the posterior margin misses the eye's sagittal plane");
    const upper: IHumanLashMargin | null = margin(
      "upper",
      anterior[0],
      posterior[0],
    );
    const lower: IHumanLashMargin | null = margin(
      "lower",
      anterior[1],
      posterior[1],
    );
    if (upper === null || lower === null)
      return { success: false, diagnostics };
    return { success: true, upper, lower };

    // The path crossing the sagittal plane through the centre higher first.
    function order(a: number[], b: number[]): [number[], number[]] | null {
      const ya: number | null = height(a);
      const yb: number | null = height(b);
      if (ya === null || yb === null || ya === yb) return null;
      return ya > yb ? [a, b] : [b, a];
    }
    function height(path: readonly number[]): number | null {
      for (let i: number = 1; i < path.length; ++i) {
        const a: number = 3 * path[i - 1]!;
        const b: number = 3 * path[i]!;
        const from: number = positions[a + 2]! - centre![2];
        const to: number = positions[b + 2]! - centre![2];
        if (from === to || from * to > 0) continue;
        const t: number = from / (from - to);
        return positions[a + 1]! + t * (positions[b + 1]! - positions[a + 1]!);
      }
      return null;
    }
    function margin(
      row: "upper" | "lower",
      front: number[],
      back: number[],
    ): IHumanLashMargin | null {
      // Both walks run towards +Z; the medial canthus is nearer the midline.
      function medial(path: number[]): number[] {
        return sign < 0 ? path.slice().reverse() : path;
      }
      const ciliary: number[] = medial(front);
      const arc: Float64Array = measureHumanLashLine(positions, ciliary, cut ? HUMAN_LASH_SMOOTHING : 0);
      const shelf: Uint32Array = new Uint32Array(3 * (ciliary.length - 1));
      for (let i: number = 1; i < ciliary.length; ++i) {
        const a: number = ciliary[i - 1]!;
        const b: number = ciliary[i]!;
        const triangle: [number, number, number] = shelves.get(key(a, b))!;
        shelf[3 * i - 3] = a;
        shelf[3 * i - 2] = b;
        shelf[3 * i - 1] = triangle[2];
      }
      const length: number = arc[arc.length - 1]!;
      // Detect overflow from accumulating ciliary edge lengths.
      if (length <= 0 || length === Infinity) {
        fault(
          row,
          `$skin.eyelid.${name}.${row}.anterior`,
          ciliary[0]!,
          "the ciliary line has no finite length",
        );
        return null;
      }
      return {
        side: name,
        row,
        anterior: Uint32Array.from(ciliary),
        arc,
        posterior: Uint32Array.from(medial(back)),
        shelf,
        ...(cut
          ? {
              wall: besides(2, front, row === "upper" ? anterior![1] : anterior![0]),
              skin: besides(0, front, row === "upper" ? anterior![1] : anterior![0]),
            }
          : {}),
      };
    }

    // Edges of the skin (0) or the pocket's wall (2) beside one lid's line,
    // nearer to it than to the other lid's.
    function besides(surfaced: 0 | 2, own: readonly number[], other: readonly number[]): Uint32Array {
      function reach(vertex: number, line: readonly number[]): number {
        let best: number = Infinity;
        for (const at of line)
          best = Math.min(best, Math.hypot(
            positions[3 * vertex]! - positions[3 * at]!,
            positions[3 * vertex + 1]! - positions[3 * at + 1]!,
            positions[3 * vertex + 2]! - positions[3 * at + 2]!,
          ));
        return best;
      }
      const belongs: Map<number, boolean> = new Map();
      function near(vertex: number): boolean {
        let found: boolean | undefined = belongs.get(vertex);
        if (found === undefined) {
          const distance: number = kind(vertex) === surfaced && Math.sign(positions[3 * vertex + 2]!) === sign
            ? reach(vertex, own)
            : Infinity;
          found = distance <= BESIDE && distance <= reach(vertex, other);
          belongs.set(vertex, found);
        }
        return found;
      }
      const edges: number[] = [];
      for (let offset: number = 0; offset + 2 < indices.length; offset += 3)
        for (let corner: number = 0; corner < 3; ++corner) {
          const a: number = indices[offset + corner]!;
          const b: number = indices[offset + (corner + 1) % 3]!;
          // The triangle on the other side of the edge lists it the other way.
          if (a < b && near(a) && near(b)) edges.push(a, b);
        }
      return Uint32Array.from(edges);
    }
  }
}

/** How far from a cut lid margin the wall and the skin are read, metres. */
const BESIDE: number = 4 * HUMAN_LASH_WALL_REACH;
