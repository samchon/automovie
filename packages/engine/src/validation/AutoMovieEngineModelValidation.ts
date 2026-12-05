import {
  AutoMovieHumanoidBone,
  AutoMovieTextureBinding,
  IAutoMovieAffordance,
  IAutoMovieAssetProvenance,
  IAutoMovieAssetUse,
  IAutoMovieBone,
  IAutoMovieImage,
  IAutoMovieMaterial,
  IAutoMovieMaterialOverlay,
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMovieValidation,
  type IAutoMovieMaterialTextureSlotsMaterialTextureSlot,
  type IAutoMovieSceneEnvironmentUse,
  type IAutoMovieSurfaceGraphicImageUse,
  type IAutoMovieTextureClosureInput,
  type IAutoMovieTextureImageFacts,
  type IAutoMovieValidateModel,
  type IAutoMovieValidateProfileCapabilities,
  type IAutoMovieValidateTextureScale,
  type IAutoMovieViolationCollector,
} from "@automovie/interface";

import { AutoMovieEngineGeometry } from "../geometry/AutoMovieEngineGeometry";
import { AutoMovieEngineKinematics } from "../kinematics/AutoMovieEngineKinematics";
import { AutoMovieEngineRenderTexture } from "../render/AutoMovieEngineRenderTexture";
import { AutoMovieEngineText } from "../text/AutoMovieEngineText";
import { AutoMovieEngineAffordanceValidation } from "./AutoMovieEngineAffordanceValidation";
import { AutoMovieEngineShapeValidation } from "./AutoMovieEngineShapeValidation";
import { AutoMovieEngineValidation } from "./AutoMovieEngineValidation";
import { validateColor } from "../internal/validation-diagnostics/validateColor";
import { AutoMovieEngineViolationCollector } from "./AutoMovieEngineViolationCollector";
import { ENVIRONMENT_MEDIA } from "../internal/model-validation/ENVIRONMENT_MEDIA";
import type { ISurfaceSpan } from "../internal/model-validation/ISurfaceSpan";
import { MATERIAL_MEDIA } from "../internal/model-validation/MATERIAL_MEDIA";
import { MATERIAL_SEGMENTS } from "../internal/model-validation/MATERIAL_SEGMENTS";
import { OWN_SLOTS } from "../internal/model-validation/OWN_SLOTS";
import { bounded } from "../internal/model-validation/bounded";
import { checkAsset } from "../internal/model-validation/checkAsset";
import { checkBinding } from "../internal/model-validation/checkBinding";
import { environmentIntent } from "../internal/model-validation/environmentIntent";
import { nonBlank } from "../internal/model-validation/nonBlank";
import { positive } from "../internal/model-validation/positive";
import { readHdr } from "../internal/texture-admission/readHdr";
import { readJpeg } from "../internal/texture-admission/readJpeg";
import { readPng } from "../internal/texture-admission/readPng";
import { readWebp } from "../internal/texture-admission/readWebp";
import { surfaceSpan } from "../internal/model-validation/surfaceSpan";
import { unique } from "../internal/model-validation/unique";
import { unitPositive } from "../internal/model-validation/unitPositive";
import { validateAffordanceArticulation } from "../internal/model-validation/validateAffordanceArticulation";
import { validateExtents } from "../internal/model-validation/validateExtents";
import { validateJointConstraint } from "../internal/model-validation/validateJointConstraint";
import { validateLookAt } from "../internal/model-validation/validateLookAt";
import { validateMaterialLobes } from "../internal/model-validation/validateMaterialLobes";
import { validateMaterialOverlays } from "../internal/model-validation/validateMaterialOverlays";
import { validateMaterialProcedural } from "../internal/model-validation/validateMaterialProcedural";
import { validateMaterialWear } from "../internal/model-validation/validateMaterialWear";
import { validateModelImages } from "../internal/model-validation/validateModelImages";
import { validateSkeletonGraph } from "../internal/model-validation/validateSkeletonGraph";
import { validateTextureReference } from "../internal/model-validation/validateTextureReference";

/** Validate models, their materials, textures and profile capabilities. */
export namespace AutoMovieEngineModelValidation {
  /**
   * Assemble id/reference, primitive/mesh, skeleton (with declared joint axes),
   * gaze, transform, body/profile/affordance and material checks in stable
   * order.
   */
  export function validateModel(
    props: IAutoMovieValidateModel.IProps,
  ): IAutoMovieValidation {
    const path: string = "$input";
    const collector: IAutoMovieViolationCollector =
      new AutoMovieEngineViolationCollector();
    const { model }: { model: IAutoMovieModel } = props;

    const materialIds: Set<string> = new Set(
      model.materials.map((m: IAutoMovieMaterial): string => m.id),
    );
    const boneNames: Set<AutoMovieHumanoidBone> = new Set(
      (model.skeleton?.bones ?? []).map(
        (b: IAutoMovieBone): AutoMovieHumanoidBone => b.bone,
      ),
    );

    AutoMovieEngineValidation.validateUniqueValues(
      model.materials.map(
        (m: IAutoMovieMaterial, i: number): [string, string] => [
          m.id,
          `${path}.materials[${i}].id`,
        ],
      ),
      "material id",
      collector,
    );
    AutoMovieEngineValidation.validateUniqueValues(
      model.parts.map((p: IAutoMovieModelPart, i: number): [string, string] => [
        p.id,
        `${path}.parts[${i}].id`,
      ]),
      "part id",
      collector,
    );
    AutoMovieEngineValidation.validateUniqueValues(
      (model.skeleton?.bones ?? []).map(
        (b: IAutoMovieBone, i: number): [AutoMovieHumanoidBone, string] => [
          b.bone,
          `${path}.skeleton.bones[${i}].bone`,
        ],
      ),
      "skeleton bone",
      collector,
    );
    if (model.skeleton !== null)
      validateSkeletonGraph(model.skeleton, `${path}.skeleton`, collector);

    if (model.parts.length === 0)
      collector.push(
        "type",
        `${path}.parts`,
        "a model needs at least one part",
        model.parts,
      );

    model.parts.forEach((part: IAutoMovieModelPart, i: number): void => {
      const pp: string = `${path}.parts[${i}]`;
      if (part.material !== null && !materialIds.has(part.material))
        collector.push(
          "type",
          `${pp}.material`,
          `material id "${part.material}" does not resolve to any of the model's materials`,
          part.material,
        );
      if (part.attachedBone !== null && !boneNames.has(part.attachedBone))
        collector.push(
          "type",
          `${pp}.attachedBone`,
          `attachedBone "${part.attachedBone}" is not a bone of this model's skeleton`,
          part.attachedBone,
        );
      switch (part.geometry.type) {
        case "primitive":
          validateExtents(part.geometry.shape, `${pp}.geometry.shape`, collector);
          break;
        case "mesh":
          AutoMovieEngineShapeValidation.validateMesh(
            part.geometry.mesh,
            `${pp}.geometry.mesh`,
            boneNames,
            collector,
          );
          break;
        case "bicubic-atlas":
          try {
            for (const diagnostic of AutoMovieEngineGeometry.admitBicubicAtlas(part.geometry).diagnostics)
              collector.push(
                "type",
                `${pp}.geometry`,
                diagnostic,
                part.geometry,
                undefined,
                "warning",
              );
          } catch (cause: unknown) {
            collector.push(
              "type",
              `${pp}.geometry`,
              cause instanceof Error ? cause.message : String(cause),
              part.geometry,
            );
          }
          break;
      }
      if (part.transform !== null)
        AutoMovieEngineValidation.validateTransformScalars({
          transform: part.transform,
          path: `${pp}.transform`,
          label: "model part transform",
          collector,
        });
      if (
        part.transform !== null &&
        part.attachedBone === null &&
        part.geometry.type === "mesh" &&
        part.geometry.mesh.skin?.method === "dual-quaternion"
      ) {
        // The shader conjugates each joint transform by the part transform, which
        // stays rigid only under a uniform scale.
        const { x, y, z }: { x: number; y: number; z: number } =
          part.transform.scale;
        const tolerance: number =
          1e-9 * Math.max(Math.abs(x), Math.abs(y), Math.abs(z));
        if (Math.abs(x - y) > tolerance || Math.abs(x - z) > tolerance)
          collector.push(
            "range",
            `${pp}.transform.scale`,
            "a dual-quaternion skinned part must scale uniformly",
            part.transform.scale,
          );
      }
    });

    model.skeleton?.bones.forEach((bone: IAutoMovieBone, i: number): void => {
      const bp: string = `${path}.skeleton.bones[${i}]`;
      AutoMovieEngineValidation.validateTransformScalars({
        transform: bone.rest,
        path: `${bp}.rest`,
        label: "skeleton bone rest transform",
        collector,
      });
      if (bone.constraint !== null)
        validateJointConstraint(bone.constraint, `${bp}.constraint`, collector);
      if (bone.axes !== undefined)
        for (const issue of AutoMovieEngineKinematics.validateJointAxesBasis(
          bone.axes,
          `${bp}.axes`,
        ))
          collector.push("range", issue.path, issue.expected, issue.value);
    });

    if (model.lookAt !== undefined)
      validateLookAt(model.lookAt, model.skeleton, `${path}.lookAt`, collector);

    if (model.body !== null) AutoMovieEngineShapeValidation.validateBody(model.body, `${path}.body`, collector);

    const profileValidation: IAutoMovieValidation = validateProfileCapabilities(
      {
        profiles: model.profiles ?? [],
      },
    );
    collector.items.push(
      ...(profileValidation.success
        ? (profileValidation.warnings ?? [])
        : profileValidation.violations),
    );

    const affordances: IAutoMovieAffordance[] | null = model.affordances ?? null;
    if (affordances !== null) {
      AutoMovieEngineValidation.validateUniqueValues(
        affordances.map(
          (a: IAutoMovieAffordance, i: number): [string, string] => [
            a.id,
            `${path}.affordances[${i}].id`,
          ],
        ),
        "affordance id",
        collector,
      );
      affordances.forEach((affordance: IAutoMovieAffordance, i: number): void =>
        AutoMovieEngineAffordanceValidation.validateAffordance(
          affordance,
          `${path}.affordances[${i}]`,
          collector,
        ),
      );
      validateAffordanceArticulation(
        affordances,
        new Set(model.parts.map((p: IAutoMovieModelPart): string => p.id)),
        `${path}.affordances`,
        collector,
      );
    }

    validateModelImages(model.images, `${path}.images`, collector);

    model.materials.forEach((m: IAutoMovieMaterial, i: number): void => {
      const mp: string = `${path}.materials[${i}]`;
      for (const slot of materialTextureSlots(m))
        validateTextureReference(
          slot.reference,
          `${mp}${slot.path}`,
          slot.colorSpace,
          collector,
        );
      if (m.detailNormalScale !== undefined)
        collector.range(
          `${mp}.detailNormalScale`,
          m.detailNormalScale,
          0,
          Infinity,
          "detail normal scale",
        );
      validateMaterialOverlays(m.overlays, `${mp}.overlays`, collector);
      validateMaterialLobes({
        material: m,
        path: mp,
        parts: model.parts,
        partsPath: `${path}.parts`,
        collector,
      });
      validateMaterialProcedural({
        material: m,
        path: mp,
        parts: model.parts,
        partsPath: `${path}.parts`,
        collector,
      });
      validateMaterialWear(m.wear, `${mp}.wear`, collector);
      collector.range(`${mp}.metallic`, m.metallic, 0, 1, "metallic");
      collector.range(`${mp}.roughness`, m.roughness, 0, 1, "roughness");
      collector.range(`${mp}.opacity`, m.opacity, 0, 1, "opacity");
      if (m.occlusionStrength !== undefined)
        collector.range(
          `${mp}.occlusionStrength`,
          m.occlusionStrength,
          0,
          1,
          "occlusion strength",
        );
      if (m.transmission !== undefined)
        collector.range(
          `${mp}.transmission`,
          m.transmission,
          0,
          1,
          "transmission",
        );
      if (m.ior !== undefined)
        collector.range(`${mp}.ior`, m.ior, 1, Infinity, "index of refraction");
      if (m.thickness !== undefined)
        collector.range(`${mp}.thickness`, m.thickness, 0, Infinity, "thickness");
      if (m.clearcoat !== undefined)
        collector.range(`${mp}.clearcoat`, m.clearcoat, 0, 1, "clearcoat");
      if (m.subsurfaceRadius !== undefined)
        for (const channel of ["r", "g", "b"] as const)
          collector.range(
            `${mp}.subsurfaceRadius.${channel}`,
            m.subsurfaceRadius[channel],
            0,
            Infinity,
            "subsurface radius",
          );
      if (m.alphaCutoff !== undefined) {
        collector.range(`${mp}.alphaCutoff`, m.alphaCutoff, 0, 1, "alpha cutoff");
        if (m.alphaMode !== "mask")
          collector.push(
            "type",
            `${mp}.alphaCutoff`,
            'alpha cutoff is only meaningful when alphaMode is "mask"',
            m.alphaCutoff,
          );
      }
      if (m.alphaMode === "opaque" && m.opacity < 1)
        collector.push(
          "type",
          `${mp}.opacity`,
          "an opaque material must have opacity 1",
          m.opacity,
        );
      const effectiveAlphaMode: "opaque" | "mask" | "blend" =
        m.alphaMode ?? (m.opacity < 1 ? "blend" : "opaque");
      if ((m.transmission ?? 0) > 0 && effectiveAlphaMode !== "opaque")
        collector.push(
          "type",
          `${mp}.transmission`,
          "a transmissive material must use opaque alpha coverage",
          m.transmission,
        );
      validateColor(m.baseColor, `${mp}.baseColor`, collector);
      if (m.emissive !== null)
        validateColor(m.emissive, `${mp}.emissive`, collector);
    });

    return collector.toValidation();
  }

  /**
   * Measure mesh UV bounding spans, reject normalized spans over1+1e-9 and warn
   * when repeating surface-metre tile size exceeds the span.
   */
  export function validateTextureScale(
    props: IAutoMovieValidateTextureScale.IProps,
  ): IAutoMovieValidation {
    const out: IAutoMovieViolationCollector =
      new AutoMovieEngineViolationCollector();
    props.models.forEach((model: IAutoMovieModel, modelIndex: number): void => {
      const materials: Map<string, IAutoMovieMaterial> = new Map(
        model.materials.map(
          (material: IAutoMovieMaterial): [string, IAutoMovieMaterial] => [
            material.id,
            material,
          ],
        ),
      );
      model.parts.forEach(
        (part: IAutoMovieModelPart, partIndex: number): void => {
          const span: ISurfaceSpan | null = surfaceSpan(part);
          if (span === null) return;
          if (part.material === null) return;
          const material: IAutoMovieMaterial | undefined = materials.get(
            part.material,
          );
          if (material === undefined) return;
          for (const { path: slot, reference } of materialTextureSlots(
            material,
          )) {
            checkBinding({
              binding: reference,
              slot: slot.slice(1),
              span,
              part,
              material,
              path: `$input.models[${modelIndex}].parts[${partIndex}]`,
              out,
            });
          }
        },
      );
    });
    return out.toValidation();
  }

  /**
   * Cross-check every sampled material, environment and surface-graphic image
   * with manifest registration, production consumer authorization, media/edge
   * facts and consistent color intent. A binding or surface image that names an
   * image its model carries skips the ledger, which holds project files only,
   * and joins the colour-intent check under that model; a surface image that
   * resolves nowhere is refused as unregistered.
   */
  export function validateTextureAssets(
    props: IAutoMovieTextureClosureInput,
  ): IAutoMovieValidation {
    const out: IAutoMovieViolationCollector =
      new AutoMovieEngineViolationCollector();
    const records: Map<string, IAutoMovieAssetProvenance> = new Map(
      props.assets.map(
        (
          asset: IAutoMovieAssetProvenance,
        ): [string, IAutoMovieAssetProvenance] => [asset.path, asset],
      ),
    );

    // What the compiled production actually samples, per consumer.
    const declared: Map<string, Set<string>> = new Map<string, Set<string>>();
    function claim(kind: string, id: string, asset: string): void {
      const key: string = `${kind}\0${id}`;
      const existing: Set<string> | undefined = declared.get(key);
      if (existing === undefined) declared.set(key, new Set([asset]));
      else existing.add(asset);
    }

    const intents: Map<string, Map<string, string>> = new Map<
      string,
      Map<string, string>
    >();
    // Keyed by the subject the diagnostic names: a project asset, or one model's
    // carried image, whose id is scoped to that model.
    function intend(subject: string, path: string, intent: string): void {
      const seen: Map<string, string> =
        intents.get(subject) ?? new Map<string, string>();
      seen.set(path, intent);
      intents.set(subject, seen);
    }
    props.models.forEach((model: IAutoMovieModel, modelIndex: number): void => {
      const carried: Set<string> = new Set(
        (model.images ?? []).map((image: IAutoMovieImage): string => image.id),
      );
      model.materials.forEach(
        (material: IAutoMovieMaterial, materialIndex: number): void => {
          const path: string = `$input.models[${modelIndex}].materials[${materialIndex}]`;
          for (const slot of materialTextureSlots(material)) {
            const asset: string = slot.reference.asset;
            const intent: string = slot.reference.colorSpace;
            // A carried image is resolved before project assets and has no
            // ledger row; its bytes still take one decoding.
            if (carried.has(asset)) {
              intend(
                `image "${asset}" of model "${model.id}"`,
                `${path}${slot.path}`,
                intent,
              );
              continue;
            }
            claim("material-texture", model.id, asset);
            intend(`texture asset "${asset}"`, `${path}${slot.path}`, intent);
            checkAsset({
              asset,
              path: `${path}${slot.path}`,
              consumer: { kind: "material-texture", id: model.id },
              media: MATERIAL_MEDIA,
              out,
              input: props,
              records,
            });
          }
        },
      );
    });

    props.scenes.forEach(
      (scene: IAutoMovieSceneEnvironmentUse, sceneIndex: number): void => {
        const image: string | null = scene.environment?.image ?? null;
        if (image === null) return;
        const path: string = `$input.scenes[${sceneIndex}].environment.image`;
        claim("scene-environment", scene.shot, image);
        checkAsset({
          asset: image,
          path,
          consumer: { kind: "scene-environment", id: scene.shot },
          media: ENVIRONMENT_MEDIA,
          out,
          input: props,
          records,
        });
        // An environment image declares no intent of its own, so the media its own
        // bytes prove decides one, and that intent joins the same contradiction
        // rule the material slots answer to. Bytes that read as no image at all are
        // already reported above; inventing a decoding for them would only add a
        // second complaint about the same file.
        const facts: IAutoMovieTextureImageFacts | undefined = props.facts(image);
        if (facts !== undefined)
          intend(`texture asset "${image}"`, path, environmentIntent(facts));
      },
    );

    // A surface graphic's image is a colour picture: a carried image of the
    // prop's model needs no ledger row, and any other id is a project file.
    const carriedBy: Map<string, Set<string>> = new Map(
      props.models.map((model: IAutoMovieModel): [string, Set<string>] => [
        model.id,
        new Set(
          (model.images ?? []).map((image: IAutoMovieImage): string => image.id),
        ),
      ]),
    );
    (props.surfaceImages ?? []).forEach(
      (use: IAutoMovieSurfaceGraphicImageUse, useIndex: number): void => {
        const path: string = `$input.surfaceImages[${useIndex}].asset`;
        if (carriedBy.get(use.model)?.has(use.asset) === true) {
          intend(`image "${use.asset}" of model "${use.model}"`, path, "srgb");
          return;
        }
        claim("surface-graphic", use.shot, use.asset);
        intend(`texture asset "${use.asset}"`, path, "srgb");
        checkAsset({
          asset: use.asset,
          path,
          consumer: { kind: "surface-graphic", id: use.shot },
          media: MATERIAL_MEDIA,
          out,
          input: props,
          records,
        });
      },
    );

    // The same bytes cannot be both a colour and a measurement.
    for (const [subject, slots] of intents) {
      const distinct: Set<string> = new Set(slots.values());
      if (distinct.size < 2) continue;
      for (const [path, intent] of slots)
        out.push(
          "type",
          path,
          `${subject} is bound with contradictory color-space intent (${[...distinct].sort(AutoMovieEngineText.compareCodeUnits).join(" and ")}); register one image per decoding`,
          intent,
        );
    }

    // A ledger entry for a consumer that no longer samples it.
    props.assets.forEach(
      (asset: IAutoMovieAssetProvenance, assetIndex: number): void => {
        asset.uses.forEach((use: IAutoMovieAssetUse, useIndex: number): void => {
          if (use.production !== props.production) return;
          if (
            use.consumer.kind !== "material-texture" &&
            use.consumer.kind !== "scene-environment" &&
            use.consumer.kind !== "surface-graphic"
          )
            return;
          const key: string = `${use.consumer.kind}\0${use.consumer.id}`;
          if (declared.get(key)?.has(asset.path) === true) return;
          out.push(
            "type",
            `$input.assets[${assetIndex}].uses[${useIndex}]`,
            `asset "${asset.path}" is authorized as a ${use.consumer.kind} of "${use.consumer.id}", which no longer binds it; drop the stale use`,
            use.consumer,
          );
        });
      },
    );

    return out.toValidation();
  }

  /**
   * Split an extension name on underscores and recognize
   * material/materials/texture/textures segments case-insensitively.
   */
  export function isAutoMovieMaterialExtension(name: string): boolean {
    return name
      .split("_")
      .some((segment: string): boolean =>
        MATERIAL_SEGMENTS.has(segment.toLowerCase()),
      );
  }

  /**
   * Enumerate present baseColor, metalRough, normal, detailNormal, occlusion,
   * emissive and thickness bindings, the anisotropy direction binding, then
   * overlay color/normal bindings, carrying exact suffixes and decoding
   * intent.
   */
  export function materialTextureSlots(
    material: IAutoMovieMaterial,
  ): IAutoMovieMaterialTextureSlotsMaterialTextureSlot[] {
    const slots: IAutoMovieMaterialTextureSlotsMaterialTextureSlot[] = [];
    // The one place a bare id meets its slot, so the one place it is normalized.
    function add(
      path: string,
      binding: AutoMovieTextureBinding | null | undefined,
      colorSpace: "srgb" | "linear",
    ): void {
      if (binding !== null && binding !== undefined)
        slots.push({
          path,
          reference: AutoMovieEngineRenderTexture.normalizeBinding(binding, colorSpace),
          colorSpace,
        });
    }
    for (const slot of OWN_SLOTS)
      add(`.${slot.field}`, material[slot.field], slot.colorSpace);
    if (material.anisotropy !== undefined)
      add(".anisotropy.texture", material.anisotropy.texture, "linear");
    material.overlays?.forEach(
      (overlay: IAutoMovieMaterialOverlay, index: number): void => {
        add(
          `.overlays[${index}].baseColorTexture`,
          overlay.baseColorTexture,
          "srgb",
        );
        add(
          `.overlays[${index}].normalTexture`,
          overlay.normalTexture,
          "linear",
        );
      },
    );
    return slots;
  }

  /**
   * Probe PNG, JPEG, WebP and Radiance dimension headers in order, returning
   * media/edge facts or null.
   */
  export function readAutoMovieImageFacts(
    bytes: Uint8Array | null | undefined,
  ): IAutoMovieTextureImageFacts | null {
    if (bytes === null || bytes === undefined) return null;
    return readPng(bytes) ?? readJpeg(bytes) ?? readWebp(bytes) ?? readHdr(bytes);
  }

  /**
   * Admit profile id/name uniqueness and mountable/destructible trait fields:
   * seats/payload, durability and impact-body coefficients.
   */
  export function validateProfileCapabilities(
    props: IAutoMovieValidateProfileCapabilities.IProps,
  ): IAutoMovieValidation {
    const collector: IAutoMovieViolationCollector =
      new AutoMovieEngineViolationCollector();
    const profileIds: Set<string> = new Set<string>();
    for (const [profileIndex, profile] of props.profiles.entries()) {
      const path: string = `$input.profiles[${profileIndex}]`;
      nonBlank(profile.name, `${path}.name`, "profile name", collector);
      unique(profileIds, profile.id, `${path}.id`, "profile id", collector);
      const traitKinds: Set<string> = new Set<string>();
      for (const [traitIndex, trait] of (profile.traits ?? []).entries()) {
        const traitPath: string = `${path}.traits[${traitIndex}]`;
        unique(
          traitKinds,
          trait.kind,
          `${traitPath}.kind`,
          "profile trait kind",
          collector,
        );

        positive(
          trait.durability,
          `${traitPath}.durability`,
          "destructible durability",
          collector,
        );
        positive(
          trait.impactBody.mass,
          `${traitPath}.impactBody.mass`,
          "impact body mass",
          collector,
        );
        bounded(
          trait.impactBody.restitution,
          0,
          1,
          `${traitPath}.impactBody.restitution`,
          "impact body restitution",
          collector,
        );
        unitPositive(
          trait.impactBody.hardness,
          `${traitPath}.impactBody.hardness`,
          "impact body hardness",
          collector,
        );
        unitPositive(
          trait.impactBody.penetrability,
          `${traitPath}.impactBody.penetrability`,
          "impact body penetrability",
          collector,
        );
      }
    }
    return collector.toValidation();
  }
}
