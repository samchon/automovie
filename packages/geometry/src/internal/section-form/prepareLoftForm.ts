import type {
  IAutoMovieConstructionLoft,
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieVector2,
} from "@automovie/interface";

import { refuseGeometry } from "../geometry-result/refuseGeometry";
import { measurePlanarArea } from "../planar-area/measurePlanarArea";
import { mergeAxisMarks } from "../view-loft-inputs/mergeAxisMarks";
import type { IDrawnLoop } from "./IDrawnLoop";
import type { ISectionForm } from "./ISectionForm";
import type { ISectionWall } from "./ISectionWall";
import { divideLoftColumns } from "./divideLoftColumns";
import { frameLoftAxis } from "./frameLoftAxis";
import { prepareDrawnLoop } from "./prepareDrawnLoop";
import { readSectionFrame } from "./readSectionFrame";

/** Read a loft as walls through its outlines, or tell which statement gives no form. */
export function prepareLoftForm(
  loft: IAutoMovieConstructionLoft,
  deviation: number,
): IAutoMovieResult<ISectionForm, IAutoMovieGeometryError, null> {
  const refuse = (
    reason: string,
    path: string,
    value: unknown,
  ): IAutoMovieResult.IFailure<null, IAutoMovieGeometryError> =>
    refuseGeometry("construction", `Loft ${loft.name}: ${reason}.`, {
      path: `$input.${path}`,
      value,
    });
  if (loft.loops.length === 0)
    return refuse("at least one loop required", "loops", 0);
  if (new Set(loft.loops.map((loop) => loop.name)).size !== loft.loops.length)
    return refuse("loop names are unique", "loops", loft.loops.map((loop) => loop.name));
  const axis = frameLoftAxis(
    loft.axis,
    loft.loops.flatMap(({ sections }) => sections.map(({ station }) => station)),
  );
  if (!axis.success) return axis;
  const walls: ISectionWall[] = [];
  for (const [l, loop] of loft.loops.entries()) {
    const path: string = `loops[${l}]`;
    const turns: Set<number> = new Set(loop.sections
      .filter(({ outline }) => outline.length > 2)
      .map(({ outline }) => Math.sign(measurePlanarArea(outline.map((
        { point: [x, y] },
      ) => ({ x, y }))))));
    if (turns.size > 1 || turns.has(0))
      return refuse("all outlines of a loop enclose an area the same way round", path, [...turns]);
    const drawn: IDrawnLoop | string = prepareDrawnLoop(loop);
    if (typeof drawn === "string") return refuse(drawn, path, loop);
    const { marks } = drawn;
    // A single knot closes the wall in that place.
    const tips: Map<number, IAutoMovieVector2> = new Map(
      loop.sections.flatMap(({ station, outline }) =>
        outline.length === 1
          ? [
              [station, { x: outline[0]!.point[0], y: outline[0]!.point[1] }] as const,
            ]
          : [],
      ),
    );
    const lines: ((station: number) => IAutoMovieVector2)[] = [];
    divideLoftColumns(
      drawn,
      marks.flatMap((at, mark) => (tips.has(at) ? [] : [mark])),
      deviation,
      (_, column) => {
        lines.push(column.line);
      },
    );
    walls.push({
      marks: mergeAxisMarks(axis.value, marks, deviation),
      hole: loop.hole === true,
      turn: turns.has(1) ? 1 : -1,
      outline: (at) => lines.map((line) => tips.get(at) ?? line(at)),
    });
  }
  return {
    success: true,
    value: {
      walls,
      round: loft.axis.type === "curved" || loft.axis.type === "jointed",
      frame: (at) => readSectionFrame(axis.value, at),
    },
    ...(axis.warnings && { warnings: axis.warnings }),
  };
}
