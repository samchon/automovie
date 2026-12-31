import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieEnvironmentBuilding,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { faceRectangle } from "./faceRectangle";

/**
 * Give each part slot its opening's dimensions before resolving the model.
 * The slot checks the mounted extent once per axis and retains the original
 * filling on failure. Installed parts have a void here and use their own rim.
 */
export function bindOpeningSizes(
  building: IAutoMovieCompilerQueryContext.IData<IAutoMovieEnvironmentBuilding>,
): IAutoMovieCompilerQueryContext.IData<IAutoMovieEnvironmentBuilding> {
  type Length = IAutoMovieCompilerQueryContext.IData<IAutoMovieModelDeclaration.IExpression<string>>;
  function limit(value: Length | undefined, span: number): Length {
    if (value === undefined) return span;
    return typeof value === "number" ? Math.min(value, span) : { operator: "min", left: value, right: span };
  }
  let changed = false;
  const levels = building.levels.map((level) => {
    if (!level.openings?.length) return level;
    let cut = false;
    const openings = level.openings.map((opening) => {
      const { fill, outline } = opening;
      if (fill.type !== "model" || !fill.model || !("part" in fill.model) || !outline?.length) return opening;
      const { left, right, bottom, top } = faceRectangle(outline);
      if (right <= left || top <= bottom) return opening;
      const { slot } = fill.model;
      const demand = slot?.demand;
      const own = demand?.maxSize;
      const maxSize = { ...own, x: limit(own?.x, right - left), y: limit(own?.y, top - bottom) };
      const model = { ...fill.model, slot: { ...slot, demand: { ...demand, maxSize } } };
      cut = true;
      changed = true;
      return { ...opening, fill: { ...fill, model } };
    });
    return cut ? { ...level, openings } : level;
  });
  return changed ? { ...building, levels } : building;
}
