import type {
  IAutoMovieConstraintValidation,
  IAutoMoviePlantingAttachment,
  IAutoMoviePlantingBudget,
  IAutoMoviePlantingChild,
  IAutoMoviePlantingOrgan,
  IAutoMoviePlantingStructure,
  IAutoMovieValidatePlantingDomain,
  IAutoMovieViolationCollector,
} from "@automovie/interface";

import { AutoMovieGeometryViolationCollector } from "../../validation/AutoMovieGeometryViolationCollector";
import { PLANTING_RECORD_BYTES } from "../planting-budget/PLANTING_RECORD_BYTES";
import { plantingBudget } from "../planting-budget/plantingBudget";
import { PLANTING_WOOD } from "../planting-mesh/PLANTING_WOOD";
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

  // The wood takes the first id of the plant's parts.
  const organIds = new Set<string>([PLANTING_WOOD]);
  domain.organs.forEach((organ: IAutoMoviePlantingOrgan, index: number): void => {
    const path: string = `${root}.organs[${index}]`;
    if (organIds.has(organ.id))
      out.push("type", `${path}.id`, `organ id "${organ.id}" is taken by another part`, organ.id);
    organIds.add(organ.id);
    validatePlantingNumeric(out, `${path}.density`, "organ density", organ.density, 0, true, Infinity);
    validatePlantingInteger(out, `${path}.minLevel`, "organ minimum level", organ.minLevel, 0, Infinity);
    for (const axis of ["x", "y", "z"] as const)
      validatePlantingNumeric(out, `${path}.size.${axis}`, `organ size ${axis}`, organ.size[axis], 0, true, Infinity);
    validatePlantingNumeric(out, `${path}.scaleJitter`, "organ scale jitter", organ.scaleJitter, 0, false, 1);
    validatePlantingNumeric(out, `${path}.rollJitter`, "organ roll jitter", organ.rollJitter, 0, false, 1);
    const { mesh }: IAutoMoviePlantingOrgan = organ;
    if (mesh !== undefined) {
      if (mesh.indices === null || mesh.normals === null || mesh.uvs === null)
        out.push("type", `${path}.mesh`, "an organ of a plant needs indices, normals and texture coordinates", null);
      validateMesh(mesh, `${path}.mesh`, new Set(), out);
    }
    const attachment: IAutoMoviePlantingAttachment | undefined = organ.attachment;
    if (attachment !== undefined) {
      const at: string = `${path}.attachment`;
      validatePlantingNumeric(out, `${at}.divergenceDeg`, "organ divergence", attachment.divergenceDeg, 0, false, 360);
      validatePlantingNumeric(out, `${at}.petiole`, "organ petiole", attachment.petiole, 0, false, Infinity);
      validatePlantingNumeric(out, `${at}.insertionDeg`, "organ insertion", attachment.insertionDeg, 0, false, 180);
    }
  });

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
    `${root}.budget.maxOrgans`,
    "organ cap",
    domain.budget.maxOrgans,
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
    const organs: number = Math.min(
      budget.worstCaseOrgans,
      Math.max(0, domain.budget.maxOrgans),
    );
    const bytes: number = (segments + organs) * PLANTING_RECORD_BYTES;
    if (bytes > PROGRAM_HEAP_BYTES)
      out.push(
        "range",
        `${root}.structure`,
        `${segments} segments and ${organs} organs take ${bytes} bytes, but a program holds ${PROGRAM_HEAP_BYTES}`,
        bytes,
        bytes - PROGRAM_HEAP_BYTES,
      );
    // A recipe without organs bears nothing, so there is no emission to bound and
    // the cap is only its own range check's business.
    if (
      domain.organs.length > 0 &&
      budget.worstCaseOrgans > domain.budget.maxOrgans
    )
      out.push(
        "range",
        `${root}.budget.maxOrgans`,
        `the declared organs number ${budget.worstCaseOrgans} on an unpruned structure, which its own cap of ${domain.budget.maxOrgans} cuts off`,
        domain.budget.maxOrgans,
        budget.worstCaseOrgans - domain.budget.maxOrgans,
      );
  }

  return out.toValidation();
}
