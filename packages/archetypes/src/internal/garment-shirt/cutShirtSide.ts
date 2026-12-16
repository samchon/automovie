import type {
  IAutoMovieArchetypeError,
  IAutoMovieGarmentEdge,
  IAutoMovieGarmentPanel,
  IAutoMovieGarmentSeam,
  IAutoMovieVector2,
} from "@automovie/interface";

import { AutoMovieArchetypePattern } from "../../garment/AutoMovieArchetypePattern";
import type { AutoMovieArchetypeShirt as Shirt } from "../../garment/AutoMovieArchetypeShirt";
import { shirtError } from "./shirtError";
import { shirtSeam } from "./shirtSeam";

/** Cut one side in a centre-outward chart and reflect its opposite faces. */
export function cutShirtSide(
  p: Shirt.IParams,
  side: "left" | "right",
  panels: IAutoMovieGarmentPanel[],
  seams: IAutoMovieGarmentSeam[],
): IAutoMovieArchetypeError | null {
  const s: Shirt.ISide = p[side] ?? p.left;
  const w: number = (s.arm + s.ease) / 2;
  const dx: number = s.chest - s.shoulder;
  const chord: number = Math.hypot(dx, p.depth);
  if (!(Number.isFinite(chord) && w < chord))
    return shirtError(`${side}.ease`, s.ease, "a half sleeve narrower than the armhole chord");
  const rise: number = Math.sqrt((chord - w) * (chord + w));
  const base: number = s.length - rise;
  if (!(Number.isFinite(base) && base > p.band))
    return shirtError(`${side}.length`, s.length, "room for the cap and cuff above and below the underarm seam");

  function point(x: number, y: number): IAutoMovieVector2 {
    return { x, y };
  }
  function edge(id: string, points: readonly IAutoMovieVector2[], opening?: string): IAutoMovieGarmentEdge {
    return { id, points, allowance: 0, ...(opening === undefined ? {} : { opening }) };
  }
  function panel(id: string, mirror: boolean, edges: IAutoMovieGarmentEdge[]): void {
    panels.push({
      id,
      grain: point(0, 1),
      edges: mirror ? edges.reverse().map((e: IAutoMovieGarmentEdge) => ({
        ...e,
        points: e.points.map((v: IAutoMovieVector2) => point(-v.x, v.y)).reverse(),
        ...(e.notches && { notches: e.notches.map((n) => ({ id: n.id, at: 1 - n.at })).reverse() }),
      })) : edges,
    });
  }
  const tip: IAutoMovieVector2 = point(s.shoulder, p.torso);
  const pit: IAutoMovieVector2 = point(s.chest, p.torso - p.depth);
  const armhole: readonly IAutoMovieVector2[] = AutoMovieArchetypePattern.quadratic(
    pit, point((pit.x + tip.x) / 2 - p.scoop, p.torso - p.depth / 2), tip, p.segments,
  );
  // Reflect the armhole chord (dx, -depth) onto (w, -rise). The control
  // offset (-scoop, 0) follows the same isometry, preserving every stitch
  // interval at any subdivision while turning the hollow into a convex cap.
  const offset: number = p.scoop / (chord * chord);
  const control: IAutoMovieVector2 = point(
    w / 2 + offset * (p.depth * rise - dx * w),
    base + rise / 2 + offset * (dx * rise + p.depth * w),
  );
  if (!(control.x > 0 && control.x < w && control.y <= s.length && control.y > base))
    return shirtError(`${side}.cap`, control, "a cap rising monotonically to the shoulder");
  const cap: readonly IAutoMovieVector2[] = AutoMovieArchetypePattern.quadratic(
    point(w, base), control, point(0, s.length), p.segments,
  );
  const placket: string = `${side}.placket`;
  const opening: number = p.torso - p.frontDrop;
  panel(placket, side === "right", [
    edge("hem", [point(0, 0), point(p.placket, 0)], "hem"),
    edge("join", [point(p.placket, 0), point(p.placket, opening)]),
    edge("neck", [point(p.placket, opening), point(0, opening)], "neck"),
    edge("front", [opening, ...p.stations.slice().reverse(), 0].map((y: number) => point(0, y)), placket),
  ]);
  seams.push(shirtSeam(placket, placket, `${side}.front`, "join", "centre"));
  const half: number = s.cuff / 2;
  function course(y: number): IAutoMovieVector2[] {
    return Array.from({ length: p.segments + 1 }, (_, i: number) => point(half * (i / p.segments), y));
  }
  const join: IAutoMovieVector2[] = course(p.band);
  const rim: IAutoMovieVector2[] = course(0);
  for (const face of ["front", "back"] as const) {
    const front: boolean = face === "front";
    const mirror: boolean = front !== (side === "left");
    const id: string = `${side}.${face}`;
    const sleeve: string = `${id}.sleeve`;
    const cuff: string = `${id}.cuff`;
    const centre: number = front ? p.placket : 0;
    const y: number = front ? opening : p.torso - p.backDrop;
    // Distinct balance marks measured from the underarm in sewing order.
    const notches = [{ id: `${id}.balance`, at: front ? 1 / 3 : 2 / 3 }];
    panel(id, mirror, [
      edge("hem", [point(centre, 0), point(s.chest, 0)], "hem"),
      edge("side", [point(s.chest, 0), pit]),
      { ...edge("armhole", armhole), notches },
      edge("shoulder", [tip, point(p.halfNeck, p.torso)]),
      edge("neck", AutoMovieArchetypePattern.quadratic(
        point(p.halfNeck, p.torso), point(p.halfNeck, y), point(centre, y), p.segments,
      ), "neck"),
      edge("centre", [point(centre, y), point(centre, 0)]),
    ]);
    panel(sleeve, !mirror, [
      edge("band", join),
      edge("inner", [point(half, p.band), point(w, base)]),
      { ...edge("cap", cap), notches },
      edge("outer", [point(0, s.length), point(0, p.band)]),
    ]);
    panel(cuff, !mirror, [
      edge("rim", rim, `${side}.cuff`),
      edge("inner", [point(half, 0), point(half, p.band)]),
      edge("band", join.slice().reverse()),
      edge("outer", [point(0, p.band), point(0, 0)]),
    ]);
    seams.push(
      shirtSeam(`${id}.armhole`, id, sleeve, "armhole", "cap"),
      shirtSeam(`${id}.band`, sleeve, cuff, "band"),
    );
  }
  for (const part of ["", ".sleeve", ".cuff"])
    for (const name of part ? ["inner", "outer"] : ["side", "shoulder"])
      seams.push(shirtSeam(`${side}${part}.${name}`, `${side}.front${part}`, `${side}.back${part}`, name));
  return null;
}
