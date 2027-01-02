import { AutoMovieGeometrySkinKeys } from "@automovie/geometry";
import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRecords,
  IAutoMovieModelProducts,
  IAutoMovieSkinRig,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import type { AutoMovieKinematicsStepPlaying } from "@automovie/kinematics";

import type { IAutoMovieCompilerJobRequest } from "../../session";
import { boundTrial } from "../job/boundTrial";
import type { IWorkspaceContext } from "../records/IWorkspaceContext";
import { WORKSPACE } from "../records/WORKSPACE";
import type { IDeclarationKey } from "../rig-reading/IDeclarationKey";
import type { IRigFinding } from "../rig-reading/IRigFinding";
import { queryFindings } from "../rig-reading/queryFindings";

type FitLayer = NonNullable<AutoMovieKinematicsStepPlaying.IPasses["fitLayer"]>;

/** Keep the reader and the surfaces it owns together in the session. */
interface IFitting {
  readonly products: IAutoMovieModelProducts["fittedLayers"];
  readonly rig: IAutoMovieSkinRig;
  readonly skins: AutoMovieGeometrySkinKeys.IModel;
  readonly read: NonNullable<ReturnType<typeof AutoMovieGeometrySkinKeys.prepareGarmentFit>>;
}

/** Bind a dressing once for all its sheets. A pose belongs to the current solve only. */
export function registerFitting(
  records: IAutoMovieCompilerRecords,
): (context: IAutoMovieCompilerQueryContext, trial?: IAutoMovieCompilerJobRequest.ITrial) => FitLayer {
  const prepare = records.record<
    IDeclarationKey<"dressing">, IFitting, AutoMovieStagingFindingKind
  >({
    name: "stagingCompilation.fitting",
    opaque: true,
    compute(context, key) {
      const models = context.request?.model;
      if (!models) return refuse(key.id, "No model request is available for this dressing.");
      const fitted = models.product(key, { type: "fittedLayers" });
      const { errors, warnings } = queryFindings([fitted]);
      if (!fitted.success)
        return { success: false, value: null, errors, warnings };
      const { scene, fit } = fitted.value;
      const rig = scene.rig;
      if (!rig || !fit.wearer)
        return refuse(key.id, "The dressing has no rigged wearer.", warnings);
      const skins = AutoMovieGeometrySkinKeys.prepareModel(scene);
      const read = AutoMovieGeometrySkinKeys.prepareGarmentFit(scene, skins, fit);
      if (!read) return refuse(key.id, "The wearer's posed surfaces are unavailable.", warnings);
      return {
        success: true,
        value: { products: fitted.value, rig, skins, read },
        warnings,
      };
    },
  });
  return (context: IWorkspaceContext, trial) => ({ target, id, scope }, name) => {
    const prepared = prepare(context, { target, id, ...(scope && { scope }) });
    if (!prepared.success) return prepared;
    const { products: { layers, fit }, rig, read } = prepared.value;
    const layer = layers.find((one) => one.id === name);
    const index = fit.layers.findIndex((one) => one.name === name);
    if (!layer?.cut.topology || index < 0)
      return refuse(name, "The requested layer has no sewn fit.", prepared.warnings);
    // Geometry draws all layers together, even when only one drives this sheet.
    // Keep the charge local to the caller, outside the retained pose reader.
    const coordinates = trial ? fit.layers.reduce((sum, row) => sum + row.positions.length, 0) : 0;
    const track = context[WORKSPACE];
    let releaseLayers: (() => void) | undefined;
    const release = (): void => {
      const drop = releaseLayers;
      releaseLayers = undefined;
      drop?.();
    };
    const draw: typeof read = !trial && !track ? read : (posed) => {
      const bytes = coordinates * Float32Array.BYTES_PER_ELEMENT;
      const work = trial?.checkpoint ? boundTrial(trial, "fitting a layer") : trial;
      work?.debit("operations", coordinates);
      work?.debit("traversed", bytes);
      releaseLayers = work?.reserve(bytes);
      try {
        return read(posed, work);
      } finally {
        // A failed first pose can still leave placement storage for a later request.
        if (track && read.placementBytes) track(prepared, read.placementBytes);
      }
    };
    return {
      success: true,
      warnings: prepared.warnings,
      value: {
        layer,
        rig,
        ...(trial && { release }),
        read(posed) {
          const result = context.service("stagingCompilation.fitPose", draw, posed);
          const { report } = result;
          const warnings = (report.warnings ?? []).map((reason) => finding(name, reason, "warning"));
          const errors = [
            ...(report.findings ?? []).map((reason) => finding(name, reason)),
            ...report.regions.filter((region) => !region.success).map((region) =>
              finding(name, region.reason ??
                `${region.name} has ${region.uncovered} square metres uncovered and ${region.unresolved} unresolved.`),
            ),
          ];
          if (errors.length) return { success: false, value: null, errors, warnings };
          if (!report.success) return refuse(name, "The posed fit was refused.", warnings);
          const points = result.layers[index];
          if (!points || points.length !== layer.surface.mesh.positions.length)
            return refuse(name, "The posed vertices do not match the fitted surface.", warnings);
          return { success: true, value: points, warnings };
        },
      },
    };
  };
}

function refuse(
  name: string,
  reason: string,
  warnings: readonly IRigFinding[] = [],
): IAutoMovieStagingResult<never> & { readonly success: false } {
  return { success: false, value: null, errors: [finding(name, reason)], warnings };
}

function finding(name: string, reason: string, severity: "error" | "warning" = "error"): IRigFinding {
  return {
    domain: "compiler", producer: "stagingCompilation.fitting", kind: "conflict", severity,
    segments: [], path: "", sources: [], iterations: [], value: name,
    expected: "A sewn layer fitted to the posed wearer",
    reason,
    fix: "Check the dressing, the selected layer and the carrier's skin and obstacles.",
  };
}
