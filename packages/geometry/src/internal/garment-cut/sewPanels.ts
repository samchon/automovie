import type {
  IAutoMovieGarmentClosure,
  IAutoMovieGarmentCut,
  IAutoMovieGarmentEdge,
  IAutoMovieGarmentFinish,
  IAutoMovieGarmentPanel,
  IAutoMovieGarmentSeam,
  IAutoMovieGarmentStitch,
  IAutoMovieGarmentTopology,
  IAutoMovieVector2,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations";
import { labelDisjointSet } from "../disjoint-set/labelDisjointSet";
import { measureDoubledPlanarArea } from "../planar-area/measureDoubledPlanarArea";
import { CutFault } from "./CutFault";
import type { ICutRun } from "./ICutRun";
import type { ICutStitch } from "./ICutStitch";
import { cutEdges } from "./cutEdges";
import { cutInnerDarts } from "./cutInnerDarts";
import { cutLay } from "./cutLay";
import { cutLips } from "./cutLips";
import { cutMark } from "./cutMark";
import { cutMarks } from "./cutMarks";
import { cutNear } from "./cutNear";
import { cutNearest } from "./cutNearest";
import { cutOpening } from "./cutOpening";
import { cutPlies } from "./cutPlies";
import { cutRims } from "./cutRims";
import { cutRing } from "./cutRing";
import { cutRun } from "./cutRun";
import { cutStitch } from "./cutStitch";
import { cutTriangles } from "./cutTriangles";
import { splitSharedChords } from "./splitSharedChords";

/**
 * Prepare the sewing of one garment.
 *
 * A garment that is sewn again without some of its statements keeps the faces of each piece
 * whose stations and drawn lines are still the same.
 *
 * @returns A function that sews the drawn pieces together and divides their cloth into faces. It
 *   throws a `CutFault` that names the fold, overlay, seam or closure that the cloth cannot have.
 */
export function sewPanels(): (...garment: Garment) => ISewn {
  const divide: ReturnType<typeof cutTriangles> = cutTriangles();
  return (...garment) => sew(divide, ...garment);
}

/** What a garment is sewn from. Metres and kilograms per square metre. */
type Garment = [
  pieces: readonly IAutoMovieGarmentPanel[],
  seams: readonly IAutoMovieGarmentSeam[],
  overlays: readonly IAutoMovieGarmentCut.IOverlay[],
  folds: readonly IAutoMovieGarmentCut.IFold[],
  closures: readonly IAutoMovieGarmentClosure[],
  finishes: readonly IAutoMovieGarmentFinish[],
  density: number | null,
  spacing?: number,
  near?: number,
];

interface ISewn {
  readonly panels: IAutoMovieGarmentPanel[];

  /** Null for a garment without a density, which is drawn flat. */
  readonly topology: IAutoMovieGarmentTopology | null;
}

function sew(
  divide: ReturnType<typeof cutTriangles>,
  pieces: readonly IAutoMovieGarmentPanel[],
  seams: readonly IAutoMovieGarmentSeam[],
  overlays: readonly IAutoMovieGarmentCut.IOverlay[],
  folds: readonly IAutoMovieGarmentCut.IFold[],
  closures: readonly IAutoMovieGarmentClosure[],
  finishes: readonly IAutoMovieGarmentFinish[],
  density: number | null,
  spacing?: number,
  near: number = cutNear(pieces),
): ISewn {
  const runs: Map<string, Map<string, ICutRun>> = new Map();
  /** Lines drawn on each piece: a fold, a stretch of an overlay with its stations, or a button inside the piece. */
  const lines: Map<string, {
    points: IAutoMovieVector2[];
    fold?: IAutoMovieGarmentCut.IFold;
    stations?: { index: number }[];
  }[]> = new Map();
  for (const piece of pieces) {
    const edges: Map<string, ICutRun> = new Map();
    const drawn = folds.filter((fold) => fold.panel === piece.id && !fold.runs)
      .map((fold) => ({ fold, ...CutFault.of(fold, () => cutMarks(`Fold ${fold.id}`, fold.points, piece, near)) }));
    lines.set(piece.id, drawn);
    for (const edge of piece.edges)
      edges.set(edge.id, cutRun(piece, edge, near, piece.spacing ?? spacing, drawn.flatMap((
        { marks },
      ) => marks.get(edge.id) ?? [])));
    // An opening can be smaller than the spacing, so its lips keep the points they are drawn with.
    for (const lip of (piece.openings ?? []).flatMap(({ lips }) => lips))
      edges.set(lip.id, {
        ...cutRun(piece, { ...lip, sampled: false }, near, piece.spacing ?? spacing),
        edge: lip,
      });
    for (const { points } of drawn) cutLips(piece, points, edges, near);
    runs.set(piece.id, edges);
  }
  // Stitches onto another panel's face hold a run as a seam does, and weld no edge.
  // A line can set stations on the runs of the piece it lies on, so an overlay
  // waits for those that lie on its own piece.
  const laid: Map<string, ICutStitch> = new Map();
  const waiting: IAutoMovieGarmentCut.IOverlay[] = [...overlays];
  while (waiting.length) {
    const next: number = waiting.findIndex(({ runs: sewn }) =>
      !waiting.some(({ panel }) => sewn.some((span) => span.panel === panel)));
    if (next < 0)
      throw new CutFault(waiting.at(-1)!, `Overlays ${waiting.map(({ id }) => id).join(", ")} lie on each other in a circle`);
    const [overlay] = waiting.splice(next, 1);
    const piece = pieces.find(({ id }) => id === overlay!.panel)!;
    const { pairs, lines: drawn } = CutFault.of(overlay!, () =>
      cutLay(overlay!, piece, runs, near),
    );
    for (const { points } of drawn)
      cutLips(piece, points, runs.get(piece.id)!, near);
    laid.set(overlay!.id, pairs);
    lines.get(overlay!.panel)!.push(...drawn);
  }
  for (const { left, right } of closures)
    for (const { panel, point } of [left, right]) {
      const piece = pieces.find(({ id }) => id === panel);
      if (!piece) continue;
      const { gap, run, share } = cutNearest(
        { edges: cutEdges(piece) },
        point,
        near,
      );
      if (gap > 2 * near) lines.get(panel)!.push({ points: [point] });
      else cutMark(runs.get(panel)!.get(run)!, share);
    }
  const pairs: ICutStitch[] = seams.map(
    (seam: IAutoMovieGarmentSeam): ICutStitch =>
      CutFault.of(seam, () => cutStitch(seam, runs)),
  );
  for (const piece of runs.values())
    for (const run of piece.values()) cutOpening(run);
  const marked: IAutoMovieGarmentPanel[] = pieces.map(
    (p: IAutoMovieGarmentPanel): IAutoMovieGarmentPanel => {
      const mark = (edge: IAutoMovieGarmentEdge): IAutoMovieGarmentEdge => {
        const run: ICutRun = runs.get(p.id)!.get(edge.id)!;
        return run.notches.length ? { ...edge, notches: run.notches } : edge;
      };
      return {
        ...p,
        edges: p.edges.map(mark),
        ...(p.openings && {
          openings: p.openings.map(({ id, lips: [a, b] }) => ({ id, lips: [mark(a), mark(b)] as const })),
        }),
      };
    },
  );
  if (density === null) return { panels: marked, topology: null };
  const flat: IAutoMovieVector2[] = [];
  const panels: string[] = [];
  const indices: number[] = [];
  const open: [number, number, string][] = [];
  const edging: [number, number, string][] = [];
  const bends: number[] = [];
  const creases: Map<string, [number, number][]> = new Map();
  const loose: Set<string> = new Set();
  let looseOpenIndex: number = 0;
  let looseEdgingIndex: number = 0;
  for (const [id, piece] of runs) {
    const step: number | undefined = piece.values().next().value!.spacing;
    const drawn = lines.get(id)!;
    const points = drawn.map((line) => line.points);
    const panel = pieces.find((one) => one.id === id)!;
    const rim = (edges: readonly IAutoMovieGarmentEdge[]): number[] => cutRing(new Map(
      edges.map(({ id: name }) => [name, piece.get(name)!]),
    ), flat, panels, pairs, open, edging, bends, (
      edge,
      at,
    ) => overlays.find(
      ({ runs: sewn }) => sewn.some((span) => span.panel === id && span.edge === edge &&
        Math.min(span.from, span.to) < at && at < Math.max(span.from, span.to)))?.id, step, points);
    const ring: number[] = rim(panel.edges);
    const holes: number[][] = cutInnerDarts(
      panel,
      ring,
      flat,
      panels,
      pairs,
      points,
      near,
      step,
    );
    for (const { lips } of panel.openings ?? []) holes.push(rim(lips));
    const { edges, places } = divide(
      [ring, ...holes],
      flat,
      panels,
      indices,
      near,
      step,
      points,
    );
    // A fold on the outline bends the seam there. An edge without a seam has no
    // cloth beyond it to turn. Incrementally index newly appended boundary edges.
    for (; looseOpenIndex < open.length; ++looseOpenIndex) {
      const [a, b] = open[looseOpenIndex]!;
      loose.add(`${a}:${b}`);
      loose.add(`${b}:${a}`);
    }
    for (; looseEdgingIndex < edging.length; ++looseEdgingIndex) {
      const [a, b] = edging[looseEdgingIndex]!;
      loose.add(`${a}:${b}`);
      loose.add(`${b}:${a}`);
    }
    const fold = (
      one: IAutoMovieGarmentCut.IFold,
      line: readonly [number, number][],
    ): void => {
      const crease: [number, number][] = line.filter(
        ([a, b]) => !loose.has(`${a}:${b}`),
      );
      if (!crease.length)
        throw new CutFault(one, `Fold ${one.id} has no cloth on both sides`);
      creases.set(one.id, crease);
    };
    for (const [i, line] of drawn.entries()) {
      if (line.stations)
        for (const [j, station] of line.stations.entries())
        station.index =
        places[i]![j]!;
      if (line.fold) fold(line.fold, edges[i]!);
    }
    for (const one of folds) if (one.panel === id && one.runs) fold(one, one.runs.flatMap((
      name,
    ) => {
      const { stations, darts } = piece.get(name)!;
      const stops: number[] = [...stations.keys()].sort((a, b) => a - b).filter((
        t,
      ) => !darts.some((
        { from, to },
      ) => from < t && t < to));
      return stops.slice(1).flatMap((t, i): [number, number][] => darts.some((
        { to },
      ) => to === t)
        ? [] : [[stations.get(stops[i]!)!.index, stations.get(t)!.index]]);
    }));
  }

  const shut: IAutoMovieGarmentTopology.IClosure[] = closures.map((closure) => {
    const find = (site: IAutoMovieGarmentClosure.ISite): number => {
      const index: number = flat.findIndex((p, i) =>
        panels[i] === site.panel && hypotBinary64(p.x - site.point.x, p.y - site.point.y) <= 2 * near);
      if (index < 0)
        throw new CutFault(closure, `Missing material site for closure ${closure.id}`);
      return index;
    };
    return { id: closure.id, left: find(closure.left), right: find(closure.right) };
  });
  const links: [number, number][] = [];
  const stitches: IAutoMovieGarmentStitch[] = [];
  const names: Set<string> = new Set();
  for (const [i, pair] of pairs.entries()) {
    // The stitches after the seams are those of the darts.
    const fault = (message: string): RangeError =>
      seams[i] ? new CutFault(seams[i], message) : new RangeError(message);
    if (!pair.id || names.has(pair.id))
      throw fault(`Repeated stitch ${pair.id}`);
    names.add(pair.id);
    const a: number[] = pair.a.map((v: { index: number }): number => v.index);
    const b: number[] = pair.b.map((v: { index: number }): number => v.index);
    for (const [k, v] of a.entries()) {
      if (v < 0 || b[k]! < 0)
        throw fault(`A stitch crosses a dart on ${pair.id}`);
      links.push([v, b[k]!]);
    }
    stitches.push({ id: pair.id, a, b, notches: pair.notches });
  }
  const labels: readonly number[] = labelDisjointSet(flat.length, links);
  const ids: Map<number, number> = new Map();
  const particles: number[] = labels.map((label: number): number => {
    if (!ids.has(label)) ids.set(label, ids.size);
    return ids.get(label)!;
  });
  const sewn: IAutoMovieGarmentTopology.IOverlay[] = overlays.map((overlay) => {
    const { id, side } = overlay;
    const { a, b } = laid.get(id)!;
    if ([...a, ...b].some(({ index }) => index < 0))
      throw new CutFault(overlay, `Overlay ${id} crosses a dart of its own piece`);
    // Where a seam joins the two places already, as at the end of a lip from which a bag
    // hangs, they are one particle and nothing is left to hold.
    const pairs: [number, number][] = a.map(({ index }, i): [number, number] => [index, b[i]!.index])
      .filter(([above, below]) => particles[above] !== particles[below]);
    return { id, side, above: pairs.map(([above]) => above), below: pairs.map((
      [, below],
    ) => below) };
  }).filter(({ above }) => above.length > 0);
  splitSharedChords({ flat, panels, indices }, particles, [
    ...creases.values(),
  ]);
  // A bend is a corner of the garment only where the cloth beside it is free on both sides.
  const [starts, stops] = [0, 1].map(
    (end) => new Set([...open, ...edging].map((line) => line[end] as number)),
  );
  const corners: number[] = bends.filter((v) => starts!.has(v) && stops!.has(v)).map(
    (v) => particles[v]!,
  );
  let count: number = ids.size;
  while (particles.length < flat.length) particles.push(count++);
  const plies: number[] | null = cutPlies(
    pieces,
    finishes,
    seams,
    overlays,
    flat,
    panels,
    near,
  );
  const weights: ReadonlyMap<string, number> = new Map(
    pieces.map(({ id, fabric }) => [id, fabric?.density ?? density]),
  );
  const masses: number[] = new Array<number>(count).fill(0);
  // Each corner takes a third of its triangle's mass, a welded one from every panel it joins.
  for (let i: number = 0; i < indices.length; i += 3) {
    const a: number = indices[i]!;
    const b: number = indices[i + 1]!;
    const c: number = indices[i + 2]!;
    // The faces were admitted by exact signs, so a rounded product may not refuse a narrow one.
    const share: number = weights.get(panels[a]!)! * (plies ? (plies[a]! + plies[b]! + plies[c]!) / 3 : 1) *
      measureDoubledPlanarArea([flat[a]!, flat[b]!, flat[c]!]) / 6;
    // Own triangle mass product can overflow binary64.
    if (share <= 0 || share === Infinity)
      throw new RangeError("Invalid material triangle");
    for (const v of [a, b, c]) masses[particles[v]!]! += share;
  }
  return { panels: marked, topology: {
    flat, panels, particles, indices, masses, seams: stitches, rims: cutRims(open, edging, particles),
    ...(corners.length && { corners }),
    ...(finishes.length && { finishes }),
    ...(plies && { plies }),
    ...(folds.length && { folds: folds.map(({ id, degrees }) => ({ id, degrees, edges: creases.get(id)! })) }),
    ...(sewn.length && { overlays: sewn }),
    ...(shut.length && { closures: shut }),
  } };
}
