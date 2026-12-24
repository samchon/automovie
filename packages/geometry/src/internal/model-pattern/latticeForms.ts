import type {
  IAutoMovieModelShape,
  IAutoMovieModelShapePattern,
  IAutoMoviePlanarRegion,
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector2,
} from "@automovie/interface";

import { FormFailure } from "../model-form/FormFailure";
import type { IModelForm } from "../model-form/IModelForm";
import { drawnForm } from "../model-form/drawnForm";
import { formsMesh } from "../model-form/formsMesh";
import { outlinePoints } from "../model-form/outlinePoints";
import { pointInPlanarRing } from "../planar-intersection/pointInPlanarRing";
import { inPlanarRegion } from "../planar-region/inPlanarRegion";
import { planarRegionFailure } from "../planar-region/planarRegionFailure";
import { compose } from "../rigid-transforms/transform/compose";
import { of } from "../rigid-transforms/transform/of";
import { prepareFromEuler } from "../rotation/quaternion";
import type { IPatternFace } from "./IPatternFace";
import { latticePlaces } from "./latticePlaces";
import { patternFace } from "./patternFace";
import { prepareAreaCut } from "./prepareAreaCut";

/** Lay copies of one element in rows. Solids stay the cells they are, and surfaces are merged into one drawing. */
export function latticeForms(
  element: IAutoMovieModelShape, rule: IAutoMovieModelShapePattern.ILattice,
  physical: boolean, forms: readonly IModelForm[],
): IModelForm[] {
  const { fill } = rule;
  const solid: boolean = physical &&
    forms.every((form: IModelForm): boolean => form.solid !== undefined);
  const loose: IAutoMovieVector2[] | undefined = rule.loose &&
    outlinePoints(rule.loose);
  if (loose && !solid)
    throw new RangeError("Copies that break off need a solid element");
  const rotation: IAutoMovieQuaternion = prepareFromEuler()({
    x: 0,
    y: 0,
    z: 0,
    ...rule.turn,
    order: "XYZ",
  });
  const area: IAutoMoviePlanarRegion | undefined = "outline" in fill
    ? {
        outer: outlinePoints(fill.outline),
        holes: (fill.holes ?? []).map(outlinePoints),
      }
    : undefined;
  const failure = area && planarRegionFailure(area, "area");
  if (failure) throw new FormFailure("model.pattern", failure.errors);
  const face: IPatternFace | undefined = "outline" in fill && fill.edge !== "whole"
    ? patternFace(element)
    : undefined;
  const cut: ReturnType<typeof prepareAreaCut> | undefined = area &&
    face &&
    prepareAreaCut(face.region, rotation, area);
  const copies: IModelForm[] = [];
  let detached: number = 0;
  for (
    const place of
    latticePlaces(rule, area?.outer ?? [], cut?.corners ?? [{ x: 0, y: 0 }])
  ) {
    let pieces: readonly IModelForm[] = forms;
    if (cut) pieces = cut.at(place)?.flatMap(face!.build) ?? forms;
    else if (area && !inPlanarRegion(place, area)) continue;
    const free: boolean = loose !== undefined &&
      pieces.length > 0 &&
      pointInPlanarRing(place, loose);
    if (free && pieces.length > 1)
      throw new RangeError("A copy that breaks off is one convex solid");
    detached += Number(free);
    const frame: IAutoMovieTransform = of(place, rotation);
    for (const piece of pieces)
      copies.push({ ...piece, frame: compose(frame, piece.frame), ...(free && { loose: true }) });
  }
  if (!copies.length)
    throw new RangeError("No copy of the element lies in the area");
  if (loose && !detached)
    throw new RangeError("No copy stands in the outline of those that break off");
  return solid ? copies : [drawnForm(formsMesh(copies))];
}
