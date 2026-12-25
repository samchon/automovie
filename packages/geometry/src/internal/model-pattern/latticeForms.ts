import type {
  IAutoMovieModelShape,
  IAutoMovieModelShapePattern,
  IAutoMoviePlanarRegion,
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import { FormFailure } from "../model-form/FormFailure";
import type { IModelForm } from "../model-form/IModelForm";
import { drawnForm } from "../model-form/drawnForm";
import { formsMesh } from "../model-form/formsMesh";
import { outlinePoints } from "../model-form/outlinePoints";
import { placeInRing } from "../planar-outline/placeInRing";
import { inPlanarRegion } from "../planar-region/inPlanarRegion";
import { planarRegionFailure } from "../planar-region/planarRegionFailure";
import { planarRingFailure } from "../planar-region/planarRingFailure";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { compose } from "../rigid-transforms/transform/compose";
import { of } from "../rigid-transforms/transform/of";
import { turnXYZ } from "../rotation/quaternion";
import { add, scale } from "../vectors/vector3";
import type { IPatternFace } from "./IPatternFace";
import { joinCells } from "./joinCells";
import { latticePlaces } from "./latticePlaces";
import { patternFace } from "./patternFace";
import { prepareAreaCut } from "./prepareAreaCut";

/**
 * Lay copies of one element in rows. Solids stay the cells they are, and surfaces are merged into one drawing.
 *
 * A copy that cannot break off as the rule asks is told and holds together with the others.
 */
export function latticeForms(
  element: IAutoMovieModelShape, rule: IAutoMovieModelShapePattern.ILattice,
  physical: boolean, forms: readonly IModelForm[],
  tell: (field: string, reason: string) => void,
): IModelForm[] {
  const { fill } = rule;
  const solid: boolean = physical &&
    forms.every((form: IModelForm): boolean => form.solid !== undefined);
  if (rule.loose && !solid)
    tell("rule", "Only copies of a solid element break off, so none does");
  const loose: IAutoMovieVector2[][] | undefined = solid
    ? rule.loose?.map(outlinePoints).filter((ring, i) => {
        const wrong: string | null = planarRingFailure(ring, `Loose outline ${i}`);
        if (wrong !== null) tell("rule", `${wrong}, so no copy breaks off in it`);
        return wrong === null;
      })
    : undefined;
  const rotation: IAutoMovieQuaternion = turnXYZ(rule.turn ?? {});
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
  let joined: number = 0;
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
    if (!laid.length || !loose?.some((ring) => placeInRing(middle(laid), ring) > 0)) copies.push(...laid);
    else if (laid.length === 1) free.push({ ...laid[0]!, loose: true });
    else {
      copies.push(...laid);
      ++joined;
    }
  }
  if (!copies.length && !free.length)
    throw new RangeError("No copy of the element lies in the area");
  if (joined)
    tell("rule", `Only a copy of one convex solid breaks off, so ${joined} in the loose outlines hold together with the rest`);
  else if (loose?.length && !free.length)
    tell("rule", "No copy has its middle in the outlines of those that break off");
  if (!solid) return [drawnForm(formsMesh(copies))];
  return loose ? [...joinCells(copies), ...free] : copies;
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
