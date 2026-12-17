import type {
  AutoMovieHumanSide,
  IAutoMovieGarmentDart,
  IAutoMovieGarmentEdge,
  IAutoMovieVector2 as Point,
} from "@automovie/interface";

import type { AutoMovieArchetypeTrousers as Trousers } from "../../garment/AutoMovieArchetypeTrousers";
import type { ITrouserPanel } from "./ITrouserPanel";
import type { ITrouserQuarter } from "./ITrouserQuarter";

/**
 * The centre runs straight from the waist take-up to the full seat, then
 * turns from vertical to horizontal at the fork. The outseam runs straight
 * between the drafted levels from the waist to the seat. A dart opens
 * symmetrically about its vertical axis from the apex to the waist. Below
 * the fork the leg narrows by the same inset on both edges, so a straight
 * crease stays on the grain.
 *
 * Every panel takes the same row drops above the seat, so one row index is
 * one body level in all four quarters.
 */
export function trouserPanel(
  p: Trousers.IParams,
  side: AutoMovieHumanSide,
  face: 1 | -1,
  q: ITrouserQuarter,
  drops: readonly number[],
): ITrouserPanel {
  const sign: number = (side === "left" ? 1 : -1) * face;
  const n: number = p.segments;
  const bottom: number = p.rise - p.depth;
  // The quadratic from the seat through the corner to the tip, sampled at
  // equal drops as the draft measured it.
  const curve: readonly Point[] = Array.from(
    { length: n + 1 },
    (_, k: number): Point => {
      const t: number = 1 - Math.sqrt(1 - k / n);
      return { x: q.tip * t * t, y: bottom * (1 - k / n) };
    },
  );
  const inside = (drop: number): number => q.centre * (1 - drop / p.depth);
  const outline: { drop: number; outer: number }[] = q.outline.map((
    { drop, width },
  ) =>
    ({ drop, outer: inside(drop) + width }));
  outline.push({ drop: p.depth, outer: q.seat });
  // Keep the legs in the same column of every split row, near the axis.
  const k: number | null = q.dart === null
    ? null
    : Math.min(
        n - 1,
        Math.max(
          1,
          Math.round(
            n * (q.dart.axis - q.centre) / (outline[0]!.outer - q.centre - q.dart.intake),
          ),
        ),
      );
  const rows: Point[][] = [];
  function row(
    y: number,
    inner: number,
    outer: number,
    legs?: readonly [number, number],
  ): void {
    const at = (x: number): Point => ({ x: sign * x, y });
    const run = (from: number, to: number, count: number): Point[] => Array.from(
      { length: count + 1 },
      (_, i: number): Point =>
        at(i === 0 ? from : i === count ? to : from + (to - from) * (i / count)),
    );
    if (!legs || k === null) rows.push(run(inner, outer, n));
    // The apex row has one leg vertex on the axis.
    else rows.push([...run(inner, legs[0], k), ...run(legs[1], outer, n - k).slice(legs[0] === legs[1] ? 1 : 0)]);
  }
  for (const drop of drops) {
    const j: number = outline.findIndex(
      (_, i: number): boolean => drop <= outline[i + 1]!.drop,
    );
    const [a, b] = [outline[j]!, outline[j + 1]!];
    const outer: number = a.outer +
      (b.outer -
      a.outer) * (drop -
      a.drop) / (b.drop -
      a.drop);
    const dart = q.dart;
    const half: number = dart === null || drop > dart.depth
      ? -1
      : dart.intake / 2 * (1 - drop / dart.depth);
    row(
      p.rise - drop,
      inside(drop),
      outer,
      half < 0 ? undefined : [dart!.axis - half, dart!.axis + half],
    );
  }
  const seat: number = rows.length;
  for (const point of curve) row(point.y, point.x, q.seat);
  const fork: number = rows.length - 1;
  for (const { drop, inset } of q.legs)
    row(-drop, q.tip + inset, q.seat - inset);
  const inner: Point[] = rows.map((r: Point[]): Point => r[0]!);
  const outer: Point[] = rows.map((r: Point[]): Point => r.at(-1)!);
  const { seam, waist, hem } = p.allowance;
  const top: Point[] = rows[0]!.slice().reverse();
  const edges: IAutoMovieGarmentEdge[] = [
    { id: "waistband", opening: "waist", allowance: waist, points: top },
    { id: "rise", allowance: seam, points: inner.slice(0, fork + 1) },
    {
      id: "inseam", allowance: seam, points: inner.slice(fork),
      // Equal inseam lengths do not identify the mating leg. The cuff end
      // of each inseam carries the same mark after reversing the back.
      notches: [{ id: side + ".innerHem", at: sign > 0 ? 1 : 0 }],
    },
    { id: "hem", opening: side + ".cuff", allowance: hem, points: rows.at(-1)! },
    { id: "outseam", allowance: seam, points: outer.reverse() },
  ];
  const oriented: IAutoMovieGarmentEdge[] = sign > 0
    ? edges
    : edges.reverse().map(
        (edge: IAutoMovieGarmentEdge): IAutoMovieGarmentEdge => ({
          ...edge,
          points: edge.points.slice().reverse(),
        }),
      );
  const darts: IAutoMovieGarmentDart[] = [];
  if (k !== null && q.dart !== null) {
    // Locate both mouth vertices by the same arc fractions the sewing
    // compiler measures, so they become stations rather than new points.
    const band: readonly Point[] = oriented.find(
      (edge) => edge.id === "waistband",
    )!.points;
    const fractions: number[] = [0];
    for (let i: number = 1; i < band.length; ++i)
      fractions.push(fractions[i - 1]! + Math.hypot(band[i]!.x - band[i - 1]!.x, band[i]!.y - band[i - 1]!.y));
    const total: number = fractions.at(-1)!;
    const [from, to] = [rows[0]![k]!, rows[0]![k + 1]!].map((
      mouth: Point,
    ): number =>
      fractions[band.indexOf(mouth)]! / total).sort((
        a: number,
        b: number,
      ): number => a - b);
    darts.push({
      edge: "waistband",
      from: from!,
      to: to!,
      apex: { x: sign * q.dart.axis, y: p.rise - q.dart.depth },
    });
  }
  return {
    id: side + (face === 1 ? "Front" : "Back"),
    side,
    face,
    rows,
    seat,
    fork,
    dart: k,
    grain: { x: 0, y: 1 },
    edges: oriented,
    ...(darts.length ? { darts } : {}),
  };
}
