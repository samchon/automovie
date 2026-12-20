import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieHumanFeatureTemplate } from "../../../generation/head/face/AutoMovieHumanFeatureTemplate";
import type { IHumanFeatureTemplateLine } from "./IHumanFeatureTemplateLine";
import { humanFeatureTemplateLine } from "./humanFeatureTemplateLine";

/**
 * Refuse a template whose numbers the laws cannot read.
 */
export function humanFeatureTemplateAdmit(
  template: AutoMovieHumanFeatureTemplate.ITemplate,
): void {
  const { along, across }: AutoMovieHumanFeatureTemplate.ITemplate = template;
  if (
    Math.abs(AutoMovieGeometrySolidVector.dot(along, along) - 1) > 1e-9 ||
    Math.abs(AutoMovieGeometrySolidVector.dot(across, across) - 1) > 1e-9 ||
    Math.abs(AutoMovieGeometrySolidVector.dot(along, across)) > 1e-9
  )
    throw new Error("feature template: the directions of " + template.name + " must be unit and square");
  if (template.extent.along <= 0 || template.extent.across <= 0)
    throw new Error("feature template: the extents of " + template.name + " must be positive");
  const n: number = template.squareness ?? 2;
  if (n < 2)
    throw new Error("feature template: the squareness of " + template.name + " must be at least 2");
  if (template.flat !== undefined && (template.flat < 0 ||
    template.flat >= 1))
    throw new Error("feature template: the plateau of " + template.name + " must lie in [0, 1)");
  if (n !== 2 && template.flat === undefined)
    throw new Error("feature template: the squared footprint of " + template.name + " takes a plateau");
  if (template.sides !== undefined) {
    const [toward, away]: [number, number] = template.sides;
    if (toward <= 0 || away <= 0)
      throw new Error("feature template: the sides of " + template.name + " must be positive");
    if (template.extent.across !== toward)
      throw new Error("feature template: the across extent of " + template.name + " must be its first side");
    if (toward !== away && template.flat === undefined)
      throw new Error("feature template: the unequal sides of " + template.name + " would crease the bump along its centre line; they take a plateau");
  }
  if (template.through !== undefined) {
    const centre: IHumanFeatureTemplateLine = humanFeatureTemplateLine(
      template.through,
    );
    if (
      Math.abs(template.extent.along - centre.length / 2) >
      1e-9 * centre.length
    )
      throw new Error("feature template: the along extent of " + template.name + " must be half its centre line's arc length");
  }
  if (template.varying !== undefined) {
    const { heights, sides }: AutoMovieHumanFeatureTemplate.IVarying = template.varying;
    const count: number = template.through?.length ?? 0;
    if (count === 0)
      throw new Error("feature template: only a ridge (a curved centre line) varies along its line");
    if (heights.length !== count || sides.length !== count)
      throw new Error("feature template: " + template.name + " needs one height and one pair of sides a landmark");
    if (heights.some((h: number): boolean => h * template.height < 0))
      throw new Error("feature template: the heights along " + template.name + " stand to one side, the sign of its height");
    if (
      sides.some(([toward, away]: [number, number]): boolean => toward <= 0 || away <= 0)
    )
      throw new Error("feature template: the sides along " + template.name + " must be positive");
    if (
      template.flat === undefined &&
      sides.some((
      [toward, away]: [number, number],
    ): boolean => toward !== away)
    )
      throw new Error("feature template: the unequal sides along " + template.name + " would crease the bump along its centre line; they take a plateau");
  }
  if (template.joins !== undefined) {
    if (template.through === undefined)
      throw new Error("feature template: only a ridge (a curved centre line) joins another template");
    if (template.joins.blend <= 0)
      throw new Error("feature template: the blend of " + template.name + "'s junction must be positive");
  }
}
