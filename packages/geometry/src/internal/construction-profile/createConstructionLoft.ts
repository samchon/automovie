import type {
  IAutoMovieConstructionLoft,
  IAutoMovieConstructionProfileGuide,
  IAutoMovieConstructionProfileLoop,
  IAutoMovieConstructionProfilePiece,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieConstructionProfileSource } from "../../geometry/construction/IAutoMovieConstructionProfileSource";
import type { IAutoMovieViewAxis } from "../../geometry/loft/IAutoMovieViewAxis";
import { refuseGeometry } from "../geometry-result/refuseGeometry";
import { frameConstructionViews } from "../solid-construction/frameConstructionViews";
import type { ILoftLoopCurve } from "./ILoftLoopCurve";
import type { IPreparedLoftLoop } from "./IPreparedLoftLoop";
import { prepareLoftLoop } from "./prepareLoftLoop";

/**
 * Turn a loft through closed outlines into the profile its surfaces are drawn
 * from: one piece between every two corner phases, or one closed piece.
 */
export function createConstructionLoft(
  loft: IAutoMovieConstructionLoft,
): IAutoMovieResult<IAutoMovieConstructionProfileSource, IAutoMovieGeometryError, null> {
  const refuse = (
    reason: string,
    path: string,
    value: unknown,
  ): IAutoMovieResult.IFailure<null, IAutoMovieGeometryError> =>
    refuseGeometry("construction", `Loft ${loft.name}: ${reason}.`, {
      path,
      value,
    });
  if (loft.loops.length === 0)
    return refuse("at least one loop required", "loops", 0);
  if (new Set(loft.loops.map((loop) => loop.name)).size !== loft.loops.length)
    return refuse("loop names are unique", "loops", loft.loops.map((loop) => loop.name));
  const axis: IAutoMovieResult<IAutoMovieViewAxis.IAxis, IAutoMovieGeometryError, null> =
    frameConstructionViews(loft.axis);
  if (!axis.success) return axis;
  const curves: Map<string, IAutoMovieConstructionProfileSource.ICurve> = new Map();
  const loops: IAutoMovieConstructionProfileLoop[] = [];
  const guides: IAutoMovieConstructionProfileGuide[] = [];
  for (const loop of loft.loops) {
    const turns: Set<number> = new Set(
      loop.sections
        .filter((section) => section.outline.length > 2)
        .map((section): number => outlineTurn(section.outline)),
    );
    if (turns.size > 1 || turns.has(0))
      return refuse("all outlines of a loop enclose an area the same way round", `loops.${loop.name}`, [...turns]);
    const prepared: IPreparedLoftLoop | string = prepareLoftLoop(loop);
    if (typeof prepared === "string")
      return refuse(prepared, `loops.${loop.name}`, loop);
    const first: IAutoMovieConstructionLoft.ISection = loop.sections[0]!;
    const last: IAutoMovieConstructionLoft.ISection = loop.sections.at(-1)!;
    const cuts: number[] = prepared.corners;
    const count: number = Math.max(1, cuts.length);
    const pieces: IAutoMovieConstructionProfilePiece[] = Array.from(
      { length: count },
      (_: unknown, i: number): IAutoMovieConstructionProfilePiece => {
        const id: string = `${loop.name}.${i}`;
        const start: number = cuts[i] ?? 0;
        const end: number = cuts[i + 1] ?? (cuts[0] ?? 0) + 1;
        // A corner has two sides, so each piece reads its outlines from within.
        const middle: number = (start + end) / 2;
        const read = (station: number, clock: number): ILoftLoopCurve => {
          const within: number = cuts.length === 0 ? clock : middle;
          const turn: number = Math.floor(within);
          return prepared.at(station, clock - turn, within - turn);
        };
        const vector = (
          value: readonly [number, number],
        ): IAutoMovieConstructionProfileSource.ILocalVector => ({
          u: value[0],
          v: value[1],
        });
        curves.set(id, {
          domain: { start: 1000 * first.station, end: 1000 * last.station },
          clock: { start, end },
          ...(cuts.length === 0 ? { period: 1 } : {}),
          point: (station, clock) => ({
            success: true,
            value: vector(read(station, clock).p),
          }),
          jet: (station, clock) => {
            const jet: ILoftLoopCurve = read(station, clock);
            return {
              success: true,
              value: {
                p: vector(jet.p),
                s: vector(jet.s),
                t: vector(jet.t),
                ss: vector(jet.ss),
                st: vector(jet.st),
                tt: vector(jet.tt),
              },
            };
          },
        });
        for (const [k, knot] of prepared.knots.entries())
          for (const clock of [knot, knot + 1])
            if (clock > start && clock < end)
              guides.push({ id: `${id}.knot.${k}`, piece: id, clock });
        return { id, source: id, clock: { start, end }, direction: 1, branch: loop.name };
      },
    );
    const turn: 1 | -1 = turns.has(1) ? 1 : -1;
    const pole: "bottom" | "top" | "both" | undefined =
      first.outline.length === 1
        ? last.outline.length === 1
          ? "both"
          : "bottom"
        : last.outline.length === 1
          ? "top"
          : undefined;
    loops.push({
      id: loop.name,
      kind: loop.hole === true ? "hole" : "outer",
      orientation: turn,
      surfaceOrientation: loop.hole === true ? (turn === 1 ? -1 : 1) : turn,
      domain: { start: first.station, end: last.station },
      ...(pole === undefined ? {} : { pole }),
      stations: [
        ...loop.sections.map((section): number => section.station),
        ...(loop.guides ?? []).flatMap((guide) =>
          guide.points.map((point): number => point.station),
        ),
      ],
      pieces,
    });
  }
  return {
    success: true,
    value: {
      definition: {
        name: loft.name,
        domain: {
          start: Math.min(...loops.map((loop) => loop.domain.start)),
          end: Math.max(...loops.map((loop) => loop.domain.end)),
        },
        plane: "axis",
        loops,
        guides,
        regions: [],
        revisions: { source: "loft", constraints: "loft", topology: "loft" },
      },
      plane: { id: "axis", axis: axis.value },
      curves,
    },
  };
}

/** Sign of the area an outline encloses from `u` towards `v`. */
function outlineTurn(
  outline: readonly IAutoMovieConstructionLoft.IKnot[],
): number {
  const [x, y] = outline[0]!.point;
  let area: number = 0;
  for (let i: number = 1; i + 1 < outline.length; i++) {
    const [a, b] = [outline[i]!.point, outline[i + 1]!.point];
    area += (a[0] - x) * (b[1] - y) - (a[1] - y) * (b[0] - x);
  }
  return Math.sign(area);
}
