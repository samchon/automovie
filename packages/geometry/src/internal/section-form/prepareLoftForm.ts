import type {
  IAutoMovieConstructionLoft,
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieVector2,
} from "@automovie/interface";

import type { IPreparedLoftLoop } from "../construction-profile/IPreparedLoftLoop";
import { prepareLoftLoop } from "../construction-profile/prepareLoftLoop";
import { refuseGeometry } from "../geometry-result/refuseGeometry";
import { measurePlanarArea } from "../planar-area/measurePlanarArea";
import { frameConstructionViews } from "../solid-construction/frameConstructionViews";
import type { ISectionForm } from "./ISectionForm";
import type { ISectionWall } from "./ISectionWall";
import { divideLoftColumns } from "./divideLoftColumns";
import { readSectionFrame } from "./readSectionFrame";

/** Read a loft as walls through its outlines, or tell which statement gives no form. */
export function prepareLoftForm(
  loft: IAutoMovieConstructionLoft,
  deviation: number,
): IAutoMovieResult<ISectionForm, IAutoMovieGeometryError, null> {
  const refuse = (reason: string, path: string, value: unknown): IAutoMovieResult.IFailure<null, IAutoMovieGeometryError> =>
    refuseGeometry("construction", `Loft ${loft.name}: ${reason}.`, { path: `$input.${path}`, value });
  if (loft.loops.length === 0) return refuse("at least one loop required", "loops", 0);
  if (new Set(loft.loops.map((loop) => loop.name)).size !== loft.loops.length)
    return refuse("loop names are unique", "loops", loft.loops.map((loop) => loop.name));
  const axis = frameConstructionViews(loft.axis);
  if (!axis.success) return axis;
  const walls: ISectionWall[] = [];
  for (const [l, loop] of loft.loops.entries()) {
    const path: string = `loops[${l}]`;
    const turns: Set<number> = new Set(loop.sections
      .filter(({ outline }) => outline.length > 2)
      .map(({ outline }) => Math.sign(measurePlanarArea(outline.map(({ point: [x, y] }) => ({ x, y }))))));
    if (turns.size > 1 || turns.has(0))
      return refuse("all outlines of a loop enclose an area the same way round", path, [...turns]);
    const prepared: IPreparedLoftLoop | string = prepareLoftLoop(loop);
    if (typeof prepared === "string") return refuse(prepared, path, loop);
    const { sections, guides = [] } = loop;
    // A single knot closes the wall in that place.
    const tips: Map<number, IAutoMovieVector2> = new Map(sections.flatMap(({ station, outline }) =>
      outline.length === 1 ? [[station, { x: outline[0]!.point[0], y: outline[0]!.point[1] }] as const] : []));
    const marks: number[] = [...new Set([
      ...sections.map(({ station }) => station),
      ...guides.flatMap(({ points }) => points.map(({ station }) => station)),
    ])].sort((a, b) => a - b);
    const columns: number[] = divideLoftColumns(
      prepared, marks.filter((at) => !tips.has(at)).map((at) => 1000 * at), 1000 * deviation);
    walls.push({
      marks,
      hole: loop.hole === true,
      turn: turns.has(1) ? 1 : -1,
      outline: (at) => columns.map((phase) => {
        const tip: IAutoMovieVector2 | undefined = tips.get(at);
        if (tip) return tip;
        const [x, y] = prepared.at(1000 * at, phase, phase).p;
        return { x: x / 1000, y: y / 1000 };
      }),
    });
  }
  return { success: true, value: {
    walls,
    round: loft.axis.type === "curved" || loft.axis.type === "jointed",
    frame: (at) => readSectionFrame(axis.value, at),
  } };
}
