import type {
  IAutoMovieAssetProvenance,
  IAutoMovieAssetUse,
  IAutoMovieConstraintValidation,
  IAutoMovieMaterial,
  IAutoMovieSceneEnvironmentUse,
  IAutoMovieSurfaceGraphicImageUse,
  IAutoMovieTextureClosureInput,
  IAutoMovieTextureImageFacts,
  IAutoMovieViolationCollector,
} from "@automovie/interface";

import { AutoMovieGeometryText } from "../../text/AutoMovieGeometryText";
import { AutoMovieGeometryViolationCollector } from "../../validation/AutoMovieGeometryViolationCollector";
import { ENVIRONMENT_MEDIA } from "./ENVIRONMENT_MEDIA";
import type { ICheckAssetProps } from "./ICheckAssetProps";
import { MATERIAL_MEDIA } from "./MATERIAL_MEDIA";
import { checkAsset } from "./checkAsset";
import { environmentIntent } from "./environmentIntent";
import { materialImageSlots } from "./materialImageSlots";

const compareCodeUnits = AutoMovieGeometryText.compareCodeUnits;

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
): IAutoMovieConstraintValidation;
/** Check an entire edit against a shared ledger without judging other edits' uses. */
export function validateTextureAssets(
  props: IAutoMovieTextureClosureInput.ISequence,
): Promise<IAutoMovieConstraintValidation>;
export function validateTextureAssets(
  props: IAutoMovieTextureClosureInput | IAutoMovieTextureClosureInput.ISequence,
): IAutoMovieConstraintValidation | Promise<IAutoMovieConstraintValidation> {
  const out: IAutoMovieViolationCollector =
    new AutoMovieGeometryViolationCollector();
  const records: Map<string, IAutoMovieAssetProvenance> = new Map(
    props.assets.map(
      (
        asset: IAutoMovieAssetProvenance,
      ): [string, IAutoMovieAssetProvenance] => [asset.path, asset],
    ),
  );

  type Slot = Omit<ICheckAssetProps, "input" | "records" | "out" | "refusal">;
  const pending: Slot[] = [];
  function check(slot: Slot): void {
    if ("facts" in props) checkAsset({ ...slot, input: props, records, out });
    else pending.push(slot);
  }

  // Only a complete production can establish that a use is stale.
  const declared: Map<string, Set<string>> = new Map<string, Set<string>>();
  function claim(kind: string, id: string, asset: string): void {
    if (!("facts" in props)) return;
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
  const carriedBy: Set<string>[] = [];
  const indices: Map<string, number> = new Map();
  props.models.forEach((model, modelIndex): void => {
    const carried: Set<string> = new Set((model.images ?? []).map((image) => image.id));
    carriedBy.push(carried);
    indices.set(model.id, modelIndex);
    model.materials.forEach(
      (material: IAutoMovieMaterial, materialIndex: number): void => {
        const path: string = `$input.models[${modelIndex}].materials[${materialIndex}]`;
        for (const slot of materialImageSlots(material)) {
          const asset: string = slot.reference.asset;
          const intent: string = slot.reference.colorSpace;
          // A carried image is resolved before project assets and has no
          // ledger row; its bytes still take one decoding.
          if (carried.has(asset)) {
            intend(
              `image "${asset}" of model "${model.id}" at $input.models[${modelIndex}]`,
              `${path}${slot.path}`,
              intent,
            );
            continue;
          }
          claim("material-texture", model.id, asset);
          intend(`texture asset "${asset}"`, `${path}${slot.path}`, intent);
          check({
            asset,
            path: `${path}${slot.path}`,
            consumer: { kind: "material-texture", id: model.id },
            media: MATERIAL_MEDIA,
          });
        }
      },
    );
  });

  // An unavailable header already has a finding at the citing slot.
  function sceneIntent(
    scene: IAutoMovieSceneEnvironmentUse,
    path: string,
    image: string,
    input: IAutoMovieTextureClosureInput,
  ): void {
    const facts: IAutoMovieTextureImageFacts | undefined = input.facts(image);
    if (facts !== undefined)
      intend(
        `texture asset "${image}"`,
        path,
        scene.environment?.imageColorSpace ?? environmentIntent(facts),
      );
  }

  props.scenes.forEach(
    (scene: IAutoMovieSceneEnvironmentUse, sceneIndex: number): void => {
      const image: string | null = scene.environment?.image ?? null;
      if (image === null) return;
      const path: string = `$input.scenes[${sceneIndex}].environment.image`;
      claim("scene-environment", scene.shot, image);
      check({
        asset: image,
        path,
        consumer: { kind: "scene-environment", id: scene.shot },
        media: ENVIRONMENT_MEDIA,
      });
      if ("facts" in props) sceneIntent(scene, path, image, props);
    },
  );

  // A surface graphic's image is a colour picture: a carried image of the
  // prop's model needs no ledger row, and any other id is a project file.
  (props.surfaceImages ?? []).forEach(
    (use: IAutoMovieSurfaceGraphicImageUse, useIndex: number): void => {
      const path: string = `$input.surfaceImages[${useIndex}].asset`;
      const index: number | undefined = use.modelIndex ?? indices.get(use.model);
      if (index !== undefined && props.models[index]?.id === use.model && carriedBy[index]?.has(use.asset)) {
        intend(`image "${use.asset}" of model "${use.model}" at $input.models[${index}]`, path, "srgb");
        return;
      }
      claim("surface-graphic", use.shot, use.asset);
      intend(`texture asset "${use.asset}"`, path, "srgb");
      check({
        asset: use.asset,
        path,
        consumer: { kind: "surface-graphic", id: use.shot },
        media: MATERIAL_MEDIA,
      });
    },
  );

  const conflicts: Set<string> = new Set();
  if ("facts" in props) return finish(props, true);
  return readEdit(props);

  async function readEdit(
    edit: IAutoMovieTextureClosureInput.ISequence,
  ): Promise<IAutoMovieConstraintValidation> {
    const facts: Map<string, IAutoMovieTextureImageFacts | undefined> = new Map();
    const refused: Map<string, string> = new Map();
    const graphics: Slot[] = [];
    const input: IAutoMovieTextureClosureInput = {
      ...edit,
      facts: (asset) => facts.get(asset),
    };
    for (const slot of pending) {
      const { asset } = slot;
      if (records.has(asset) && !facts.has(asset)) {
        try {
          facts.set(asset, await edit.readFacts(asset));
        } catch (error) {
          refused.set(asset, error instanceof Error ? error.message : String(error));
          facts.set(asset, undefined);
        }
      }
      const refusal: string | undefined = refused.get(asset);
      const before: number = out.items.length;
      checkAsset({
        ...slot,
        input,
        records,
        out,
        ...(refusal === undefined ? {} : { refusal }),
      });
      if (slot.consumer.kind === "surface-graphic" && before === out.items.length)
        graphics.push(slot);
    }
    const result: IAutoMovieConstraintValidation = finish(input, false);
    for (const { consumer, asset } of graphics)
      if (!conflicts.has(`texture asset "${asset}"`))
        edit.admitGraphic?.(consumer.id, asset);
    return result;
  }

  function finish(
    input: IAutoMovieTextureClosureInput,
    complete: boolean,
  ): IAutoMovieConstraintValidation {
    if (!complete)
      input.scenes.forEach((scene, index): void => {
        const image: string | null = scene.environment?.image ?? null;
        if (image !== null)
          sceneIntent(scene, `$input.scenes[${index}].environment.image`, image, input);
      });

    // The same bytes cannot be both a colour and a measurement.
    for (const [subject, slots] of intents) {
      const distinct: Set<string> = new Set(slots.values());
      if (distinct.size < 2) continue;
      conflicts.add(subject);
      for (const [path, intent] of slots)
        out.push(
          "type",
          path,
          `${subject} is bound with contradictory color-space intent (${[...distinct].sort(compareCodeUnits).join(" and ")}); register one image per decoding`,
          intent,
        );
    }

    if (!complete) return out.toValidation();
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
}
