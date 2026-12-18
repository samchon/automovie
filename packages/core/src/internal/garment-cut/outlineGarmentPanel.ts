import type {
  IAutoMovieArchetypeError,
  IAutoMovieGarmentCut,
  IAutoMovieGarmentDart,
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentPanel,
  IAutoMovieVector2,
} from "@automovie/interface";

import { measureDoubledPlanarArea } from "../planar-area/measureDoubledPlanarArea";
import { pointInPolygon } from "../planar-outline/pointInPolygon";
import { pointOnSegment } from "../planar-outline/pointOnSegment";
import { polygonIsSimple } from "../planar-outline/polygonIsSimple";
import { createGarmentError } from "./createGarmentError";
import { offsetGarmentOutline } from "./offsetGarmentOutline";

/** Admit one panel's stitch loop and offset its cut line, or refuse it. */
export function outlineGarmentPanel(
  declaration: Pick<IAutoMovieGarmentDeclaration, "name">,
  panel: IAutoMovieGarmentPanel,
  errors: IAutoMovieArchetypeError[],
): IAutoMovieGarmentCut.IOutline | null {
  const axis: string = `pieces[${panel.id}]`;
  const begin: number = errors.length;
  function refuse(field: string, value: unknown, reason: string): void {
    errors.push(createGarmentError(declaration, `${axis}.${field}`, value, reason));
  }
  const warp: number = Math.hypot(panel.grain.x, panel.grain.y);
  if (!(warp > 0 && Number.isFinite(warp)))
    refuse("grain", panel.grain, "the warp needs a finite direction");
  const loop: IAutoMovieVector2[] = [];
  const widths: number[] = [];
  for (const { id, points, allowance, opening, notches } of panel.edges) {
    const path: string = `runs[${id}]`;
    if (!(allowance >= 0 && Number.isFinite(allowance)))
      refuse(`${path}.allowance`, allowance, "a cut line lies outside its stitch line");
    if (opening !== undefined && !opening.trim())
      refuse(`${path}.opening`, opening, "an opening has a name");
    const marks: Set<string> = new Set();
    for (const mark of notches ?? []) {
      if (!mark.id.trim() || marks.has(mark.id) || !(mark.at >= 0 && mark.at <= 1))
        refuse(`${path}.notches`, mark, "a notch has a name of its own and lies on its run");
      marks.add(mark.id);
    }
    for (let i: number = 1; i < points.length; ++i) {
      const a: IAutoMovieVector2 = points[i - 1]!;
      const b: IAutoMovieVector2 = points[i]!;
      const length: number = Math.hypot(b.x - a.x, b.y - a.y);
      if (!(length > 0 && Number.isFinite(length)))
        refuse(path, [a, b], "a run has finite steps of some length");
      loop.push(a);
      widths.push(allowance);
    }
  }
  if (errors.length !== begin) return null;
  const grossArea: number = measureDoubledPlanarArea(loop) / 2;
  if (!(grossArea > 0 && Number.isFinite(grossArea)) || !polygonIsSimple(loop)) {
    refuse("runs", loop, "the stitch loop crosses itself or runs clockwise");
    return null;
  }
  const folds: IAutoMovieGarmentDart[] = [];
  for (const dart of panel.darts ?? []) {
    if (folds.some((d) => d.edge === dart.edge && d.from < dart.to && dart.from < d.to))
      refuse("darts", dart, "two darts take the same cloth");
    folds.push(dart);
    if (!pointInPolygon(dart.apex, loop) || loop.some((a, i) =>
      pointOnSegment(dart.apex, a, loop[(i + 1) % loop.length]!)))
      refuse("darts", dart, "a dart ends inside its piece");
  }
  const points: readonly IAutoMovieVector2[] | null =
    offsetGarmentOutline(loop, widths);
  if (!points)
    refuse("runs", widths, "the allowances make the cut line lose a run or cross itself");
  return errors.length === begin
    ? {
        panel: panel.id,
        points: points!,
        grossArea,
        cutArea: measureDoubledPlanarArea(points!) / 2,
      }
    : null;
}
