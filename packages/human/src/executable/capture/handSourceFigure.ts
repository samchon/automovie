import { AutoMovieGeometryConstruction, AutoMovieGeometryViewLoft } from "@automovie/geometry";
import type {
  IAutoMovieHumanParameters,
  IAutoMovieViewLoft,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { AutoMovieHumanBodyLaw } from "../../generation/anatomy/AutoMovieHumanBodyLaw";
import { humanBodyLawSurface } from "../../internal/body-anatomy/body-law/humanBodyLawSurface";
import { HUMAN_CONSTRUCTION_VIEW_METRES } from "../../internal/construction/construction-view/HUMAN_CONSTRUCTION_VIEW_METRES";
import { AutoMovieHumanCaptureFigure } from "./AutoMovieHumanCaptureFigure";
import { sectionMarks } from "./registeredCaptureFigure";

/** Inspect each untrimmed palm and finger in the body lane's own coordinates. */
export function handSourceFigure(
  person: string,
  parameters: IAutoMovieHumanParameters,
  joined = false,
): AutoMovieHumanCaptureFigure.IOutput {
  const body = AutoMovieHumanBodyLaw.define(parameters);
  if (!body.success) throw new Error("Cannot define the body.", { cause: body.errors });
  const { lane } = body.value;
  if (lane.diagnostics.length) throw new Error("Invalid body sources.", { cause: lane.diagnostics });
  if (joined)
    return AutoMovieHumanCaptureFigure.fromPieces(person, [
      { name: "body", ...humanBodyLawSurface(body.value) },
    ], []);
  const lofts = new Map<IAutoMovieViewPart, IAutoMovieViewLoft.IResult>();
  const pieces = [];
  for (const side of ["left", "right"]) {
    for (const name of [
      `arm.${side}`, `thumb.${side}`,
      ...["index", "middle", "ring", "little"].map((digit) => `finger.${side}.${digit}`),
    ]) {
      const part = lane.sourceParts.get(name);
      if (!part) throw new Error(`Missing ${name} source.`);
      lofts.set(part, AutoMovieGeometryViewLoft.create(part));
      const result = AutoMovieGeometryConstruction.realize(
        { name, root: { type: "source", name, source: name } },
        { chord: lane.limits.gap * HUMAN_CONSTRUCTION_VIEW_METRES, sources: lane.sourceParts, lofts },
      );
      if (result.diagnostics.length)
        throw new Error(`Cannot draw ${name}.`, { cause: result.diagnostics });
      pieces.push({ name, ...result.mesh });
    }
  }
  return AutoMovieHumanCaptureFigure.fromPieces(person, pieces, sectionMarks(body.value, person, "left", lofts));
}
