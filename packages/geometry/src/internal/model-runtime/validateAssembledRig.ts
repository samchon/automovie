import type {
  IAutoMovieBody,
  IAutoMovieConstraintError,
  IAutoMovieModelPart,
  IAutoMovieModelPlace,
  IAutoMovieSkinRig,
} from "@automovie/interface";

import { AutoMovieGeometryViolationCollector } from "../../validation/AutoMovieGeometryViolationCollector";
import { validateAffordance } from "../affordance-admission/validateAffordance";
import { familyFinding } from "../family/familyFinding";
import { findingSegments } from "../family/findingSegments";
import { weldDistance } from "../mesh-topology/weldDistance";
import { validateAffordanceArticulation } from "../model-validation/validateAffordanceArticulation";
import { validatePartSkin } from "../model-validation/validatePartSkin";
import { validateSkinRig } from "../model-validation/validateSkinRig";
import { validateBody } from "../shape-validation/validateBody";
import { validateBufferLength } from "../shape-validation/validateBufferLength";
import { validateMeshSkin } from "../shape-validation/validateMeshSkin";
import { validateMeshTargets } from "../shape-validation/validateMeshTargets";
import { validateSkinInfluences } from "../shape-validation/validateSkinInfluences";
import { validateSkinWidth } from "../shape-validation/validateSkinWidth";
import { validateTupleBuffer } from "../shape-validation/validateTupleBuffer";
import type { ModelIssues } from "./ModelIssues";

/**
 * Validate a model's assembled drawing rig, part bone attachments, mesh skin/morph/color/UV
 * attributes and supplied body or affordances, reporting every finding without discarding
 * usable partial geometry.
 */
export function validateAssembledRig(
  parts: IAutoMovieModelPart[],
  rig: IAutoMovieSkinRig | null,
  body: IAutoMovieBody | null,
  suppliedAffordances: readonly IAutoMovieModelPlace[] | null,
  partPath: (index: number) => readonly (string | number)[],
  jointOwners: ReadonlyMap<string, string>,
  issues: ModelIssues,
): void {
  const boneNames: ReadonlySet<string> = new Set(
    rig?.rig.links.map(({ id }) => id) ?? [],
  );
  const collector: AutoMovieGeometryViolationCollector =
    new AutoMovieGeometryViolationCollector();

  if (rig !== null) {
    collector.unitQuaternion(
      "$input.rig.root.rotation",
      rig.root.rotation,
      "rig root rotation",
    );
    validateSkinRig({ rig, parts }, "$input", collector);
  } else if (
    parts.some(
      (part) =>
        part.geometry.type === "mesh" &&
        part.geometry.mesh.targets?.some((target) => target.weight !== undefined),
    )
  ) {
    validateSkinRig({ parts }, "$input", collector);
  }

  for (let i: number = 0; i < parts.length; ++i) {
    const part: IAutoMovieModelPart = parts[i]!;
    const at: readonly (string | number)[] = partPath(i);
    if (part.attachedBone !== null) {
      const isPartSkinned: boolean =
        part.geometry.type === "mesh" && part.geometry.mesh.skin?.binds !== undefined;
      const ownedByJoint: boolean =
        jointOwners.has(part.id) ||
        (part.name !== null && jointOwners.has(part.name));
      if (isPartSkinned) {
        issues.tell(
          "model.assembly",
          "conflict",
          [...at, "attachedBone"],
          "A part-skinned part follows its joint parts and attaches to no bone.",
          part.attachedBone,
        );
        parts[i] = { ...part, attachedBone: null };
      } else if (ownedByJoint) {
        issues.tell(
          "model.assembly",
          "conflict",
          [...at, "attachedBone"],
          `Part "${part.id}" is already carried by a declared joint and cannot also attach to bone "${part.attachedBone}".`,
          part.attachedBone,
        );
        parts[i] = { ...part, attachedBone: null };
      } else if (!boneNames.has(part.attachedBone)) {
        issues.tell(
          "model.assembly",
          "reference",
          [...at, "attachedBone"],
          `attachedBone "${part.attachedBone}" is not a link of this model's rig.`,
          part.attachedBone,
        );
        parts[i] = { ...part, attachedBone: null };
      }
    }

    const active: IAutoMovieModelPart = parts[i]!;
    if (active.geometry.type === "mesh") {
      const mesh = active.geometry.mesh;
      const pp: string = `$input.parts[${i}]`;
      const vertexCount: number = mesh.positions.length / 3;
      if (mesh.moreUvs !== undefined) {
        mesh.moreUvs.forEach((uvs: ArrayLike<number>, index: number): void => {
          const uvPath: string = `${pp}.geometry.mesh.moreUvs[${index}]`;
          if (index >= 3)
            collector.push(
              "range",
              uvPath,
              "a mesh carries at most three coordinate sets beside uvs",
              index,
            );
          validateTupleBuffer(uvs, 2, uvPath, collector);
          validateBufferLength(
            uvs,
            vertexCount * 2,
            uvPath,
            "a coordinate set must contain one uv pair per position vertex",
            collector,
          );
        });
      }
      if (mesh.colors !== undefined) {
        validateTupleBuffer(mesh.colors, 3, `${pp}.geometry.mesh.colors`, collector);
        validateBufferLength(
          mesh.colors,
          vertexCount * 3,
          `${pp}.geometry.mesh.colors`,
          "colors must contain one linear RGB triple per position vertex",
          collector,
        );
        for (let k: number = 0; k < mesh.colors.length; ++k) {
          const value: number = mesh.colors[k]!;
          if (value < 0 || value > 1)
            collector.push(
              "range",
              `${pp}.geometry.mesh.colors[${k}]`,
              "vertex colour components must be in [0, 1]",
              value,
            );
        }
      }
      if (mesh.reliefWeights !== undefined) {
        validateBufferLength(
          mesh.reliefWeights,
          vertexCount,
          `${pp}.geometry.mesh.reliefWeights`,
          "reliefWeights must contain one factor per position vertex",
          collector,
        );
        for (let k: number = 0; k < mesh.reliefWeights.length; ++k) {
          const value: number = mesh.reliefWeights[k]!;
          if (value < 0)
            collector.push(
              "range",
              `${pp}.geometry.mesh.reliefWeights[${k}]`,
              "relief weights must be nonnegative",
              value,
            );
        }
      }
      if (mesh.skin !== null) {
        if (!mesh.skin.binds) {
          validateMeshSkin(
            mesh.skin,
            vertexCount,
            `${pp}.geometry.mesh.skin`,
            boneNames,
            collector,
          );
        } else {
          const width: number | null = validateSkinWidth(
            mesh.skin.influences,
            `${pp}.geometry.mesh.skin`,
            collector,
          );
          if (width !== null)
            validateSkinInfluences(
              mesh.skin,
              mesh.skin.joints.length,
              vertexCount,
              `${pp}.geometry.mesh.skin`,
              collector,
              width,
            );
          validatePartSkin(
            active,
            mesh.skin,
            mesh.skin.binds,
            parts,
            pp,
            collector,
          );
        }
      }
      if (mesh.targets !== undefined) {
        validateMeshTargets(
          mesh.targets,
          vertexCount,
          `${pp}.geometry.mesh.targets`,
          collector,
        );
      }
      if (
        active.transform !== null &&
        active.attachedBone === null &&
        mesh.skin?.method === "dual-quaternion"
      ) {
        const { x, y, z } = active.transform.scale;
        const tolerance: number = weldDistance(
          Math.max(Math.abs(x), Math.abs(y), Math.abs(z)),
        );
        if (Math.abs(x - y) > tolerance || Math.abs(x - z) > tolerance)
          collector.push(
            "range",
            `${pp}.transform.scale`,
            "a dual-quaternion skinned part must scale uniformly",
            active.transform.scale,
          );
      }
    }
  }

  if (body !== null) validateBody(body, "$input.body", collector);

  if (suppliedAffordances !== null && suppliedAffordances.length > 0) {
    suppliedAffordances.forEach((affordance, index): void =>
      validateAffordance(affordance, `$input.affordances[${index}]`, collector),
    );
    validateAffordanceArticulation(
      suppliedAffordances,
      new Set(parts.map((part) => part.id)),
      "$input.affordances",
      collector,
    );
  }

  const report = collector.toValidation();
  for (const warning of report.warnings ?? []) record(warning);
  if (!report.success) for (const error of report.errors) record(error);

  function record(item: IAutoMovieConstraintError): void {
    const raw: (string | number)[] = findingSegments(item.path);
    const segments: readonly (string | number)[] =
      raw[0] === "parts" && typeof raw[1] === "number"
        ? [...partPath(raw[1]), ...raw.slice(2)]
        : raw;
    const value: string | number | null =
      typeof item.value === "string" || typeof item.value === "number"
        ? item.value
        : null;
    const result = familyFinding(
      "model.assembly",
      item.kind === "type"
        ? "reference"
        : item.kind === "topology"
          ? "closure"
          : "range",
      segments,
      value,
      item.reason,
      item.fix,
      item.expected,
    );
    if (item.severity === "warning")
      issues.warnings.push({ ...result, severity: "warning" });
    else issues.errors.push(result);
  }
}
