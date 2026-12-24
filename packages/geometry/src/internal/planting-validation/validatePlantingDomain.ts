import type {
  IAutoMovieConstraintValidation,
  IAutoMoviePlantingBudget,
  IAutoMoviePlantingChild,
  IAutoMoviePlantingFoliage,
  IAutoMoviePlantingLeafAttachment,
  IAutoMoviePlantingStructure,
  IAutoMovieValidatePlantingDomain,
  IAutoMovieViolationCollector,
} from "@automovie/interface";

import { AutoMovieGeometryViolationCollector } from "../../validation/AutoMovieGeometryViolationCollector";
import { PLANTING_RECORD_BYTES } from "../planting-budget/PLANTING_RECORD_BYTES";
import { plantingBudget } from "../planting-budget/plantingBudget";
import { PROGRAM_HEAP_BYTES } from "../program-memory/PROGRAM_HEAP_BYTES";
import { validateMesh } from "../shape-validation/validateMesh";
import { direction } from "./direction";
import { validatePlantingInteger } from "./validatePlantingInteger";
import { validatePlantingNumeric } from "./validatePlantingNumeric";

/**
 * Validate a typed planting recipe's scalar law, child identities, pruning
 * and emission budgets.
 */
export function validatePlantingDomain(
  props: IAutoMovieValidatePlantingDomain.IProps,
): IAutoMovieConstraintValidation {
  const { domain }: typeof props = props;
  const out: IAutoMovieViolationCollector = new AutoMovieGeometryViolationCollector();
  const root: string = "$input";

  if (domain.version !== 1)
    out.push(
      "type",
      `${root}.version`,
      `planting schema version must be 1, but was ${String(domain.version)}`,
      domain.version,
    );
  if (domain.units !== "meter")
    out.push(
      "type",
      `${root}.units`,
      `planting units must be "meter", but was ${String(domain.units)}`,
      domain.units,
    );

  const seed: number = Math.trunc(domain.seed);
  if (seed !== domain.seed || Math.abs(seed) > Number.MAX_SAFE_INTEGER)
    out.push(
      "type",
      `${root}.seed`,
      "planting seed must be a safe integer",
      domain.seed,
    );

  const structure: IAutoMoviePlantingStructure = domain.structure;
  validatePlantingInteger(
    out,
    `${root}.structure.levels`,
    "branching levels",
    structure.levels,
    1,
    Infinity,
  );
  direction(out, `${root}.structure.axis`, "trunk axis", structure.axis);
  validatePlantingNumeric(
    out,
    `${root}.structure.length`,
    "trunk length",
    structure.length,
    0,
    true,
    Infinity,
  );
  validatePlantingNumeric(
    out,
    `${root}.structure.radius`,
    "trunk radius",
    structure.radius,
    0,
    true,
    Infinity,
  );
  validatePlantingNumeric(
    out,
    `${root}.structure.lengthRatio`,
    "length ratio",
    structure.lengthRatio,
    0,
    true,
    1,
  );
  validatePlantingNumeric(
    out,
    `${root}.structure.radiusRatio`,
    "radius ratio",
    structure.radiusRatio,
    0,
    true,
    1,
  );
  if (structure.forkRadiusRatio !== undefined)
    validatePlantingNumeric(
      out,
      `${root}.structure.forkRadiusRatio`,
      "fork radius ratio",
      structure.forkRadiusRatio,
      0,
      true,
      1,
    );
  validatePlantingNumeric(
    out,
    `${root}.structure.directionJitter`,
    "direction jitter",
    structure.directionJitter,
    0,
    false,
    1,
  );
  validatePlantingNumeric(
    out,
    `${root}.structure.lengthJitter`,
    "length jitter",
    structure.lengthJitter,
    0,
    false,
    1,
  );
  validatePlantingNumeric(
    out,
    `${root}.structure.gravitropism`,
    "gravitropism",
    structure.gravitropism,
    -1,
    false,
    1,
  );
  if (structure.children.length === 0)
    out.push(
      "type",
      `${root}.structure.children`,
      "a branching law must declare at least one child, or the recursion has nothing to do",
      structure.children.length,
    );
  const childIds = new Set<string>();
  structure.children.forEach(
    (child: IAutoMoviePlantingChild, index: number): void => {
      const path: string = `${root}.structure.children[${index}]`;
      if (childIds.has(child.id))
        out.push("type", `${path}.id`, `child id "${child.id}" is duplicated`, child.id);
      childIds.add(child.id);
      direction(out, `${path}.direction`, "child direction", child.direction);
      validatePlantingNumeric(
        out,
        `${path}.offset`,
        "child offset",
        child.offset,
        0,
        false,
        1,
      );
    },
  );

  validatePlantingNumeric(
    out,
    `${root}.growth.stage`,
    "growth stage",
    domain.growth.stage,
    0,
    false,
    1,
  );
  validatePlantingNumeric(
    out,
    `${root}.growth.onset`,
    "growth onset",
    domain.growth.onset,
    0,
    false,
    1,
  );
  const spanned: number = domain.growth.onset * (structure.levels - 1);
  if (spanned >= 1)
    out.push(
      "range",
      `${root}.growth.onset`,
      `onset * (levels - 1) must stay below 1, or the deepest level could never emerge, but it is ${spanned}`,
      domain.growth.onset,
      spanned - 1,
    );

  if (domain.pruning.kind === "box") {
    for (const axis of ["x", "y", "z"] as const)
      if (domain.pruning.max[axis] <= domain.pruning.min[axis])
        out.push(
          "range",
          `${root}.pruning.max.${axis}`,
          `pruning box max ${axis} must be strictly above its min (${domain.pruning.min[axis]})`,
          domain.pruning.max[axis],
        );
  } else if (domain.pruning.kind === "sphere") {
    validatePlantingNumeric(
      out,
      `${root}.pruning.radius`,
      "pruning radius",
      domain.pruning.radius,
      0,
      true,
      Infinity,
    );
  }

  if (domain.foliage !== null) {
    validatePlantingNumeric(
      out,
      `${root}.foliage.density`,
      "foliage density",
      domain.foliage.density,
      0,
      true,
      Infinity,
    );
    validatePlantingInteger(
      out,
      `${root}.foliage.minLevel`,
      "foliage minimum level",
      domain.foliage.minLevel,
      0,
      Infinity,
    );
    for (const axis of ["x", "y", "z"] as const)
      validatePlantingNumeric(
        out,
        `${root}.foliage.size.${axis}`,
        `leaf size ${axis}`,
        domain.foliage.size[axis],
        0,
        true,
        Infinity,
      );
    validatePlantingNumeric(
      out,
      `${root}.foliage.scaleJitter`,
      "leaf scale jitter",
      domain.foliage.scaleJitter,
      0,
      false,
      1,
    );
    validatePlantingNumeric(
      out,
      `${root}.foliage.rollJitter`,
      "leaf roll jitter",
      domain.foliage.rollJitter,
      0,
      false,
      1,
    );
    const { leaf }: IAutoMoviePlantingFoliage = domain.foliage;
    if (leaf !== undefined) {
      if (leaf.indices === null || leaf.normals === null || leaf.uvs === null)
        out.push(
          "type",
          `${root}.foliage.leaf`,
          "a plant's leaf needs indices, normals and texture coordinates",
          null,
        );
      validateMesh(leaf, `${root}.foliage.leaf`, new Set(), out);
    }
    const attachment: IAutoMoviePlantingLeafAttachment | undefined =
      domain.foliage.attachment;
    if (attachment !== undefined) {
      validatePlantingNumeric(
        out,
        `${root}.foliage.attachment.divergenceDeg`,
        "leaf divergence",
        attachment.divergenceDeg,
        0,
        false,
        360,
      );
      validatePlantingNumeric(
        out,
        `${root}.foliage.attachment.petiole`,
        "leaf petiole",
        attachment.petiole,
        0,
        false,
        Infinity,
      );
      validatePlantingNumeric(
        out,
        `${root}.foliage.attachment.insertionDeg`,
        "leaf insertion",
        attachment.insertionDeg,
        0,
        false,
        180,
      );
    }
  }

  validatePlantingInteger(
    out,
    `${root}.budget.maxBranches`,
    "branch cap",
    domain.budget.maxBranches,
    1,
    Infinity,
  );
  validatePlantingInteger(
    out,
    `${root}.budget.maxLeaves`,
    "leaf cap",
    domain.budget.maxLeaves,
    0,
    Infinity,
  );
  // The worst case is counted by walking the levels, and every level bears a
  // branch, so more levels than the cap has branches are told without a walk.
  if (structure.levels > domain.budget.maxBranches) {
    if (
      Number.isSafeInteger(domain.budget.maxBranches) &&
      domain.budget.maxBranches >= 1
    )
      out.push(
        "range",
        `${root}.budget.maxBranches`,
        `${structure.levels} levels grow at least as many segments, which the recipe's own cap of ${domain.budget.maxBranches} cuts off`,
        domain.budget.maxBranches,
        structure.levels - domain.budget.maxBranches,
      );
  } else if (
    structure.levels >= 1 &&
    Math.floor(structure.levels) === structure.levels
  ) {
    const budget: IAutoMoviePlantingBudget = plantingBudget({ domain });
    const branchCap: number = domain.budget.maxBranches;
    if (
      Math.floor(branchCap) === branchCap &&
      Math.abs(branchCap) <= Number.MAX_SAFE_INTEGER &&
      budget.worstCaseBranches > branchCap
    )
      out.push(
        "range",
        `${root}.budget.maxBranches`,
        `the declared branching law grows ${budget.worstCaseBranches} segments unpruned, which its own cap of ${domain.budget.maxBranches} cuts off`,
        branchCap,
        budget.worstCaseBranches - branchCap,
      );
    // Growth stops at the caps, so no more than they admit is ever held.
    const segments: number = Math.min(
      budget.worstCaseBranches,
      Math.max(0, branchCap),
    );
    const blades: number = Math.min(
      budget.worstCaseLeaves,
      Math.max(0, domain.budget.maxLeaves),
    );
    const bytes: number = (segments + blades) * PLANTING_RECORD_BYTES;
    if (bytes > PROGRAM_HEAP_BYTES)
      out.push(
        "range",
        `${root}.structure`,
        `${segments} segments and ${blades} blades take ${bytes} bytes, but a program holds ${PROGRAM_HEAP_BYTES}`,
        bytes,
        bytes - PROGRAM_HEAP_BYTES,
      );
    // A recipe with no foliage rule bears nothing, so there is no emission to
    // bound and the cap is only its own range check's business.
    if (
      domain.foliage !== null &&
      budget.worstCaseLeaves > domain.budget.maxLeaves
    )
      out.push(
        "range",
        `${root}.budget.maxLeaves`,
        `the declared foliage rule bears ${budget.worstCaseLeaves} blades on an unpruned structure, which its own cap of ${domain.budget.maxLeaves} cuts off`,
        domain.budget.maxLeaves,
        budget.worstCaseLeaves - domain.budget.maxLeaves,
      );
  }

  return out.toValidation();
}
