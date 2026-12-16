import type {
  AutoMovieHumanSide,
  IAutoMovieGarmentEdge,
  IAutoMovieVector2 as Point,
} from "@automovie/interface";

import { AutoMovieArchetypePattern } from "../../garment/AutoMovieArchetypePattern";
import type { AutoMovieArchetypeTrousers as Trousers } from "../../garment/AutoMovieArchetypeTrousers";
import type { ITrouserPanel } from "./ITrouserPanel";

/** The crotch turns from vertical at full seat to horizontal at the fork. */
export function trouserPanel(
  p: Trousers.IParams,
  side: AutoMovieHumanSide,
  face: 1 | -1,
  seat: number,
  extension: number,
): ITrouserPanel {
  const sign: number = (side === "left" ? 1 : -1) * face;
  const n: number = p.segments;
  const leg: Trousers.ILeg = p[side];
  const tip: number = -extension * (face === 1 ? p.frontShare : 1 - p.frontShare);
  const curve: readonly Point[] = AutoMovieArchetypePattern.quadratic(
    { x: 0, y: p.rise - p.depth }, { x: 0, y: 0 }, { x: tip, y: 0 }, n,
  );
  const rows: Point[][] = [];
  function row(y: number, inner: number, outer: number): void {
    rows.push(Array.from({ length: n + 1 }, (_, i: number): Point => ({
      x: sign * (i === n ? outer : inner + (outer - inner) * (i / n)), y,
    })));
  }
  row(p.rise, 0, p.waist / 4);
  row(p.rise - p.band, 0, p.waist / 4);
  for (const point of curve) row(point.y, point.x, seat);
  const fork: number = rows.length - 1;
  if (leg.knee < leg.inseam) row(-leg.knee, tip, seat);
  row(-leg.inseam, tip, seat);
  const inner: Point[] = rows.map((r: Point[]): Point => r[0]!);
  const outer: Point[] = rows.map((r: Point[]): Point => r[n]!);
  const edges: IAutoMovieGarmentEdge[] = [
    { id: "waistband", opening: "waist", allowance: 0, points: rows[0]!.slice().reverse() },
    { id: "rise", allowance: 0, points: inner.slice(0, fork + 1) },
    {
      id: "inseam", allowance: 0, points: inner.slice(fork),
      // Equal inseam lengths do not identify the mating leg. The cuff end
      // of each inseam carries the same mark after reversing the back.
      notches: [{ id: side + ".innerHem", at: sign > 0 ? 1 : 0 }],
    },
    { id: "hem", opening: side + ".cuff", allowance: 0, points: rows.at(-1)! },
    { id: "outseam", allowance: 0, points: outer.reverse() },
  ];
  return {
    id: side + (face === 1 ? "Front" : "Back"), side, face, rows, grain: { x: 0, y: 1 },
    edges: sign > 0 ? edges : edges.reverse().map((edge: IAutoMovieGarmentEdge): IAutoMovieGarmentEdge =>
      ({ ...edge, points: edge.points.slice().reverse() })),
  };
}
