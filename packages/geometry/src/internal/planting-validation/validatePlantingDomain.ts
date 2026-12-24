import type {
  IAutoMovieConstraintValidation,
  IAutoMoviePlantingAttachment,
  IAutoMoviePlantingBudget,
  IAutoMoviePlantingOrgan,
  IAutoMovieValidatePlantingDomain,
  IAutoMovieViolationCollector,
} from "@automovie/interface";

import { AutoMovieGeometryViolationCollector } from "../../validation/AutoMovieGeometryViolationCollector";
import { growthFaults } from "../model-vegetation/growthFaults";
import { footingFaults } from "../plant-footing/footingFaults";
import { PLANTING_RECORD_BYTES } from "../planting-budget/PLANTING_RECORD_BYTES";
import { plantingBudget } from "../planting-budget/plantingBudget";
import { PLANTING_WOOD } from "../planting-mesh/PLANTING_WOOD";
import { PROGRAM_HEAP_BYTES } from "../program-memory/PROGRAM_HEAP_BYTES";
import { validateMesh } from "../shape-validation/validateMesh";
import { validatePlantingInteger } from "./validatePlantingInteger";
import { validatePlantingNumeric } from "./validatePlantingNumeric";

/**
 * Validate a typed planting recipe's growth, organs and emission budgets.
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

  const { growth, budget: caps } = domain;
  const faults: readonly growthFaults.IFault[] = growthFaults(growth);
  for (const { path, value, reason } of faults)
    out.push("range", `${root}.growth${path}`, reason, value);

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

  for (const { field, value, reason } of footingFaults(domain.footing ?? {}))
    out.push("range", `${root}.footing.${field}`, reason, value);

  validatePlantingInteger(
    out,
    `${root}.budget.maxBranches`,
    "branch cap",
    caps.maxBranches,
    1,
    Infinity,
  );
  validatePlantingInteger(
    out,
    `${root}.budget.maxOrgans`,
    "organ cap",
    caps.maxOrgans,
    0,
    Infinity,
  );
  // Every round that is reached bears a branch, so one round more than the cap has
  // branches tells enough and no absurd number of them is walked.
  const branchCap: number = caps.maxBranches;
  if (faults.length === 0 && Number.isSafeInteger(branchCap) && branchCap >= 1) {
    const deep: boolean = growth.rounds > branchCap + 1;
    const budget: IAutoMoviePlantingBudget = plantingBudget({
      domain: deep ? { ...domain, growth: { ...growth, rounds: branchCap + 1 } } : domain,
    });
    if (budget.worstCaseBranches > branchCap)
      out.push(
        "range",
        `${root}.budget.maxBranches`,
        `the declared growth has up to ${budget.worstCaseBranches} straight sections${deep ? " or more" : ""}, which its own cap of ${branchCap} cuts off`,
        branchCap,
        budget.worstCaseBranches - branchCap,
      );
    // Growth stops at the caps, so no more than they admit is ever held.
    const segments: number = Math.min(budget.worstCaseBranches, branchCap);
    const organs: number = Math.min(
      budget.worstCaseOrgans,
      Math.max(0, caps.maxOrgans),
    );
    const bytes: number = (segments + organs) * PLANTING_RECORD_BYTES;
    if (bytes > PROGRAM_HEAP_BYTES)
      out.push(
        "range",
        `${root}.growth`,
        `${segments} branches and ${organs} organs take ${bytes} bytes, but a program holds ${PROGRAM_HEAP_BYTES}`,
        bytes,
        bytes - PROGRAM_HEAP_BYTES,
      );
    // A recipe without organs bears nothing, so there is no emission to bound and
    // the cap is only its own range check's business.
    if (domain.organs.length > 0 && budget.worstCaseOrgans > caps.maxOrgans)
      out.push(
        "range",
        `${root}.budget.maxOrgans`,
        `the declared organs number up to ${budget.worstCaseOrgans}, which the recipe's own cap of ${caps.maxOrgans} cuts off`,
        caps.maxOrgans,
        budget.worstCaseOrgans - caps.maxOrgans,
      );
  }

  return out.toValidation();
}
