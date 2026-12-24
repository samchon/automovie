import type {
  IAutoMovieModelShape,
  IAutoMovieModelShapePattern,
  IAutoMoviePlanarRegion,
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import { refuseGeometry } from "../geometry-result/refuseGeometry";
import { FormFailure } from "../model-form/FormFailure";
import type { IModelForm } from "../model-form/IModelForm";
import { drawnForm } from "../model-form/drawnForm";
import { formsMesh } from "../model-form/formsMesh";
import { outlinePoints } from "../model-form/outlinePoints";
import { pointInPlanarRing } from "../planar-intersection/pointInPlanarRing";
import { inPlanarRegion } from "../planar-region/inPlanarRegion";
import { planarRegionFailure } from "../planar-region/planarRegionFailure";
import { planarRingFailure } from "../planar-region/planarRingFailure";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { compose } from "../rigid-transforms/transform/compose";
import { of } from "../rigid-transforms/transform/of";
import { prepareFromEuler } from "../rotation/quaternion";
import { add, scale } from "../vectors/vector3";
import type { IPatternFace } from "./IPatternFace";
import { joinCells } from "./joinCells";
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
  const loose: IAutoMovieVector2[][] | undefined = rule.loose?.map(outlinePoints);
  for (const [i, ring] of (loose ?? []).entries()) {
    const wrong: string | null = planarRingFailure(ring, `Loose outline ${i}`);
    if (wrong !== null) throw looseFailure(wrong);
  }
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
  const free: IModelForm[] = [];
  for (
    const place of
    latticePlaces(rule, area?.outer ?? [], cut?.corners ?? [{ x: 0, y: 0 }])
  ) {
    let pieces: readonly IModelForm[] = forms;
    if (cut) pieces = cut.at(place)?.flatMap(face!.build) ?? forms;
    else if (area && !inPlanarRegion(place, area)) continue;
    const frame: IAutoMovieTransform = of(place, rotation);
    const laid: IModelForm[] = pieces.map((piece: IModelForm): IModelForm =>
      ({ ...piece, frame: compose(frame, piece.frame) }));
    if (!laid.length || !loose?.some((ring) => pointInPlanarRing(middle(laid), ring))) {
      copies.push(...laid);
      continue;
    }
    if (laid.length > 1)
      throw new RangeError("A copy that breaks off is one convex solid");
    free.push({ ...laid[0]!, loose: true });
  }
  if (!copies.length && !free.length)
    throw new RangeError("No copy of the element lies in the area");
  if (loose && !free.length)
    throw looseFailure("No copy has its middle in the outlines of those that break off");
  if (!solid) return [drawnForm(formsMesh(copies))];
  return loose ? [...joinCells(copies), ...free] : copies;

  function looseFailure(reason: string): FormFailure {
    return new FormFailure("model.pattern", refuseGeometry("measurement", reason, {
      path: "$.rule.loose",
      expected: "Simple outlines around the middle of at least one copy.",
      fix: "Move or resize the loose outlines over the copies that break off.",
    }).errors);
  }
}

/** The centre of volume of the pieces of one copy. */
function middle(pieces: readonly IModelForm[]): IAutoMovieVector3 {
  let volume: number = 0;
  let sum: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  for (const { frame, centroid, volume: own } of pieces) {
    const at = preparePoint({ position: frame.translation, rotation: frame.rotation });
    sum = add(sum, scale(at(centroid), own));
    volume += own;
  }
  return scale(sum, 1 / volume);
}
