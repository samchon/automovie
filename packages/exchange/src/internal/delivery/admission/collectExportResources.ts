import {
  AutoMovieGeometryModelValidationOperations,
  AutoMovieGeometrySha256DigestPattern,
  AutoMovieGeometryText,
} from "@automovie/geometry";
import type {
  IAutoMovieExportError,
  IAutoMovieExportOptions,
  IAutoMovieExportResource,
  IAutoMovieImage,
  IAutoMovieImportedModelLod,
  IAutoMovieMaterial,
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMoviePropSpec,
} from "@automovie/interface";

import type { IExportCatalog } from "./IExportCatalog";
import type { IExportSelection } from "./IExportSelection";
import { chooseImportedLevel } from "./chooseImportedLevel";
import { exportError } from "./exportError";
import { indexExportRecords } from "./indexExportRecords";

/**
 * Visit geometry and material bindings once per selected model and part. The
 * catalog keeps only the external resources that may be delivered.
 */
export function collectExportResources(
  models: ReadonlyMap<IAutoMovieModel, IExportSelection>,
  props: ReadonlyMap<string, IAutoMoviePropSpec>,
  external: Set<string>,
  resources: readonly IAutoMovieExportResource[],
  errors: IAutoMovieExportError[],
  catalog: IExportCatalog,
  detail?: IAutoMovieExportOptions.Detail,
): IAutoMovieExportResource[] {
  const available: Map<string, IAutoMovieExportResource> = indexExportRecords(
    resources,
    (resource: IAutoMovieExportResource): string => resource.id,
    "resources",
    errors,
    catalog.resources,
  );
  const embedded: Map<string, string> = new Map();
  for (const [model, { selection, parts }] of models) {
    const path: string = JSON.stringify(["model", model.id]);
    const materials: Map<string, IAutoMovieMaterial> = indexExportRecords(
      model.materials,
      (material: IAutoMovieMaterial): string => material.id,
      path + ".materials",
      errors,
    );
    const images: Map<string, IAutoMovieImage> = indexExportRecords(
      model.images ?? [],
      (image: IAutoMovieImage): string => image.id,
      path + ".images",
      errors,
    );
    const selectedParts: IAutoMovieModelPart[] | undefined =
      selection && selection.size < parts.size ? [] : undefined;
    const levels: readonly IAutoMovieImportedModelLod[] =
      model.imported?.lod ?? [];
    const choice: ReturnType<typeof chooseImportedLevel> | null =
      detail === undefined || levels.length === 0
        ? null
        : chooseImportedLevel(levels, detail);
    const level: IAutoMovieImportedModelLod | null = choice && choice.level;
    if (detail !== undefined && choice?.asked === false)
      errors.push(exportError("resource", "detail",
        detail.type === "level" ? detail.level : detail.maximum,
        detail.type === "level" ? "A level that the model has." : "A limit that a level of the model keeps.",
        `The model "${model.id}" has the levels ${levels.map((entry: IAutoMovieImportedModelLod): string =>
          `${entry.level} (${entry.triangles ?? "uncounted"} triangles)`).join(", ")}. "${choice.level.level}" is taken.`,
        "Choose one of them or ingest a further level."));
    const externalAsset: string | null | undefined = level?.asset ?? model.asset ?? props.get(model.id)?.modelRef
      ?? model.imported?.lod[0]?.asset
      ?? (model.origin === "imported" || model.imported ? null : undefined);
    catalog.appearances.set(model, {
      materials,
      images,
      selectedParts,
      externalAsset,
    });
    if (typeof externalAsset === "string") {
      external.add(externalAsset);
      for (const member of model.imported?.assets ?? [])
        external.add(member.path);
    }
    if (model.origin === "imported") {
      // A collision proxy cannot stand in for the sealed appearance. Until
      // decoding, the ledger is the only complete source of sidecar identities.
      const sealed: Map<string, string> = new Map();
      for (const member of [
        ...(model.imported?.assets ?? []),
        ...(level === null ? [] : [{ path: level.asset, digest: level.digest }]),
      ]) {
        sealed.set(member.path, member.digest);
        external.add(member.path);
        if (
          available.has(member.path) &&
          available.get(member.path)!.digest !== member.digest
        )
          errors.push(exportError("resource", path + ".imported", member.path,
            "The digest sealed by ingest", "The registered bytes differ from this appearance.",
            "Restore the original asset or ingest the updated appearance."));
      }
      if (model.asset === null || !sealed.has(model.asset))
        errors.push(exportError("resource", path + ".asset", model.asset,
          "A sealed imported appearance", "No sealed entry identifies the selected model.",
          "Ingest the appearance and bind its full byte closure."));
      continue;
    }
    const used: Set<string> = new Set();
    for (const [partId, part] of parts) {
      if (selection !== null && !selection.has(partId)) continue;
      selectedParts?.push(part);
      if (part.geometry.type === "mesh") {
        if (part.geometry.mesh.skin !== null && part.attachedBone !== null)
          errors.push(exportError("binding", path + ".parts", partId, "One deformation binding",
            "Rigid attachment and skinning compete. The skin is delivered.", "Choose the attachment or the skin."));
      }
      if (part.material !== null) used.add(part.material);
    }
    for (const id of used) {
      const material: IAutoMovieMaterial | undefined = materials.get(id);
      if (material === undefined) {
        errors.push(
          exportError(
            "binding",
            path + ".materials",
            id,
            "An admitted material",
            "The selected geometry references a missing material. It gets the default surface.",
            "Supply its material definition.",
          ),
        );
        continue;
      }
      for (
        const { reference } of
        AutoMovieGeometryModelValidationOperations.materialTextureSlots(
          material,
        )
      ) {
        const asset: string = reference.asset;
        const image: IAutoMovieImage | undefined = images.get(asset);
        if (image === undefined) external.add(asset);
        else if (embedded.has(asset) && embedded.get(asset) !== image.data)
          errors.push(exportError("resource", path + ".images", asset, "One image per ID",
            "Two embedded images disagree. Each model keeps its own.", "Give different images distinct IDs."));
        else embedded.set(asset, image.data);
      }
    }
  }
  const required: IAutoMovieExportResource[] = [];
  for (
    const id of
    Array.from(external).sort(AutoMovieGeometryText.compareCodeUnits)
  ) {
    const resource: IAutoMovieExportResource | undefined = available.get(id);
    if (embedded.has(id))
      errors.push(exportError("resource", "resources", id, "One owner of an image ID",
        "An embedded image and an external one share the ID. Each model keeps its own.",
        "Give different images distinct IDs."));
    if (resource === undefined || !resource.distributable
      || !AutoMovieGeometrySha256DigestPattern.test(resource.digest) || resource.mimeType.length === 0
      || !Number.isSafeInteger(resource.bytes) || resource.bytes <= 0) {
      available.delete(id);
      errors.push(exportError("resource", "resources", id, "One permitted, pinned external asset",
        "The resource identity is missing, conflicting, incomplete or restricted. The delivery goes without it.",
        "Supply a unique authorized asset with its byte length, media type and digest."));
    } else required.push(resource);
  }
  return required;
}
