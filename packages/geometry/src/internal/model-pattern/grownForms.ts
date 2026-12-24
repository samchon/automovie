import type {
  IAutoMovieMesh,
  IAutoMovieModelShapePattern,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { formCapacityFailure } from "../form-geometry/formCapacityFailure";
import { mergeMeshes } from "../mesh-building/mergeMeshes";
import { transformMesh } from "../mesh-building/transformMesh";
import { FormFailure } from "../model-form/FormFailure";
import type { IModelForm } from "../model-form/IModelForm";
import { convexCell } from "../model-form/convexCell";
import { drawnForm } from "../model-form/drawnForm";
import { formsMesh } from "../model-form/formsMesh";
import type { IGrowthRule } from "../model-vegetation/IGrowthRule";
import type { IGrowthTwigs } from "../model-vegetation/IGrowthTwigs";
import { fitGrowth } from "../model-vegetation/fitGrowth";
import { growthLimbs } from "../model-vegetation/growthLimbs";
import { growthSides } from "../model-vegetation/growthSides";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { add, distance } from "../vectors/vector3";
import { growthLevels } from "./growthLevels";

/**
 * Stretch a copy of the element over every section of every limb.
 *
 * A solid element gives each copy the convex cells of its own, whose corners are
 * stretched with it, since an affine map keeps a convex cell convex. The element's
 * extent along Y meets the section's ends and its farthest corner from the Y axis
 * the limb's radius at the section's start. Copies without a volume are left out
 * and told.
 */
export function grownForms(
  rule: IAutoMovieModelShapePattern.IGrowth, physical: boolean, forms: readonly IModelForm[],
  tell: (field: string, reason: string) => void,
): IModelForm[] {
  const growth: IGrowthRule = { ...rule, levels: growthLevels(rule.levels) };
  const limbs: readonly number[] = growthLimbs(growth);
  const solid: boolean = physical &&
    forms.every((form: IModelForm): boolean => form.solid !== undefined);
  const meshes: readonly IAutoMovieMesh[] = solid
    ? forms.map((form: IModelForm): IAutoMovieMesh => formsMesh([form]))
    : [formsMesh(forms)];
  let low: number = Infinity;
  let high: number = -Infinity;
  let widest: number = 0;
  let vertices: number = 0;
  let indices: number = 0;
  for (const mesh of meshes) {
    vertices += mesh.positions.length / 3;
    indices += mesh.indices!.length;
    for (let i: number = 0; i < mesh.positions.length; i += 3) {
      low = Math.min(low, mesh.positions[i + 1]!);
      high = Math.max(high, mesh.positions[i + 1]!);
      widest =
        Math.max(widest, Math.hypot(mesh.positions[i]!, mesh.positions[i + 2]!));
    }
  }
  if (low >= high || widest <= 0)
    throw new RangeError("An element that grows needs a length along its Y axis and a width across it");
  const sections: number = limbs.reduce((
    sum: number,
    count: number,
    i: number,
  ): number =>
    sum + count * growth.levels[i]!.sections, 0);
  const failure = formCapacityFailure(sections * vertices, sections * indices, {
    vertices: 0xffffffff,
    indices: 0xffffffff,
  });
  if (failure) throw new FormFailure("model.pattern", failure.errors);
  const copies: IAutoMovieMesh[] = [];
  const branches: IAutoMovieTransform[][] = [];
  const grown = fitGrowth(growth, growthSides(growth), tell);
  for (const { level, rows } of grown.wood) {
    const stations: readonly IAutoMovieTransform[] = rows.map(grown.place);
    if (level === growth.levels.length - 1) branches.push([...stations]);
    for (let i: number = 1; i < rows.length; ++i) {
      const { translation, rotation } = stations[i - 1]!;
      const along: number = distance(translation, stations[i]!.translation) /
        (high - low);
      const across: number = rows[i - 1]!.radius * grown.thickness / widest;
      const placed = {
        translation: add(
          translation,
          rotateVector(rotation, { x: 0, y: -low * along, z: 0 }),
        ),
        rotation,
        scale: { x: across, y: along, z: across },
      };
      for (const mesh of meshes) copies.push(transformMesh(mesh, placed));
    }
  }
  const twigs: IGrowthTwigs = { branches, scale: grown.scale };
  if (!solid) return [{ ...drawnForm(mergeMeshes(copies)), twigs }];
  const cells: IModelForm[] = [];
  for (const { positions } of copies) {
    const points: IAutoMovieVector3[] = [];
    for (let k: number = 0; k < positions.length; k += 3)
      points.push({ x: positions[k]!, y: positions[k + 1]!, z: positions[k + 2]! });
    const cell: IModelForm | null = convexCell(points);
    if (cell !== null) cells.push(cells.length ? cell : { ...cell, twigs });
  }
  if (cells.length < copies.length)
    tell("rule", `${copies.length - cells.length} of the ${copies.length} grown copies have no volume`);
  return cells;
}
