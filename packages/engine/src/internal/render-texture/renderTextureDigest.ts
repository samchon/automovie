import type { AutoMovieBuiltinTexturePurpose, IAutoMovieMaterial, IAutoMovieMaterialTextureSlotsMaterialTextureSlot, IAutoMovieRenderTextureResidency, IAutoMovieRenderTextureResident, IAutoMovieRenderTextureSource, IAutoMovieRenderTextureTarget } from "@automovie/interface";
import { AutoMovieEngineRenderTarget } from "../../render/AutoMovieEngineRenderTarget";
import { AutoMovieEngineModelValidation } from "../../validation/AutoMovieEngineModelValidation";
import { addGroup } from "./addGroup";
import type { IRenderTextureDigestPrevious } from "./IRenderTextureDigestPrevious";
import type { IRenderTextureDigestSampler } from "./IRenderTextureDigestSampler";
import type { IRenderTextureDigestScope } from "./IRenderTextureDigestScope";
import type { IRenderTextureDigestScopedEntry } from "./IRenderTextureDigestScopedEntry";

export function renderTextureDigest(
  sources: readonly IAutoMovieRenderTextureSource[],
  residency?: IAutoMovieRenderTextureResidency,
): string {
  const scopes: IRenderTextureDigestScope[] = [
    {
      owner: residency?.owner ?? "current",
      sources,
      environmentTexture: residency?.environmentTexture,
    },
    ...(residency?.residents ?? []).map(
      (
        resident: IAutoMovieRenderTextureResident,
      ): {
        owner: string;
        sources: IAutoMovieRenderTextureSource[];
        environmentTexture: IAutoMovieRenderTextureSource | undefined;
      } => {
        const assets: Set<string> = new Set(
          resident.materials.flatMap((material: IAutoMovieMaterial): string[] =>
            AutoMovieEngineModelValidation.materialTextureSlots(material).map(
              (
                slot: IAutoMovieMaterialTextureSlotsMaterialTextureSlot[][number],
              ): string => slot.reference.asset,
            ),
          ),
        );
        if (resident.environment !== null) assets.add(resident.environment);
        return {
          owner: resident.owner,
          sources: resident.sources.filter(
            (source: IAutoMovieRenderTextureSource): boolean =>
              assets.has(source.asset),
          ),
          environmentTexture: resident.environmentTexture,
        };
      },
    ),
  ];
  const records: string[] = [];
  const sourceGroups: Map<string, Set<string>> = new Map<string, Set<string>>();
  const textureGroups: Map<string, Set<string>> = new Map<
    string,
    Set<string>
  >();
  const owners: Set<string> = new Set<string>();
  const scoped: Map<string, IRenderTextureDigestScopedEntry> = new Map<
    string,
    { record: string; identity: string | undefined }
  >();
  function record(
    owner: string,
    source: IAutoMovieRenderTextureSource,
    role: "source" | "environment" | "runtime",
  ): void {
    const sampler: IRenderTextureDigestSampler | undefined = source.sampler;
    const facts: string = JSON.stringify([
      source.asset,
      String(source.width),
      String(source.height),
      source.format ?? null,
      source.mipmapped,
      source.allocationStateKnown ?? null,
      source.generateMipmaps ?? null,
      source.explicitMipmaps ?? null,
      source.uploadState ?? null,
      source.samplerState === undefined
        ? ["legacy-unreported"]
        : source.samplerState,
      source.environmentColorSpace ?? null,
      source.environmentBackgroundFormat ?? null,
      source.environmentSampler === undefined
        ? null
        : [
            source.environmentSampler.wrapS,
            source.environmentSampler.wrapT,
            source.environmentSampler.minFilter,
            source.environmentSampler.magFilter,
          ],
      source.environmentSamplerState === undefined
        ? ["legacy-unreported-factory"]
        : source.environmentSamplerState,
      role === "runtime" ? (source.colorSpace ?? null) : null,
      source.sourceIdentity !== undefined,
      role === "environment" && source.textureIdentity !== undefined,
      sampler === undefined
        ? null
        : [sampler.wrapS, sampler.wrapT, sampler.minFilter, sampler.magFilter],
    ]);
    const position: string = JSON.stringify([owner, role, source.asset]);
    const previous: IRenderTextureDigestPrevious | undefined =
      scoped.get(position);
    if (
      previous !== undefined &&
      (previous.record !== facts || previous.identity !== source.sourceIdentity)
    )
      throw new Error(
        `Texture asset "${source.asset}" has conflicting decoded upload facts.`,
      );
    if (previous === undefined) {
      scoped.set(position, {
        record: facts,
        identity: source.sourceIdentity,
      });
      records.push(JSON.stringify([owner, role, facts]));
    }
    addGroup(
      sourceGroups,
      JSON.stringify([
        source.sourceIdentity === undefined ? "legacy" : "object",
        source.sourceIdentity ?? position,
      ]),
      position,
    );
    if (role === "environment")
      addGroup(
        textureGroups,
        JSON.stringify([
          source.textureIdentity === undefined ? "legacy" : "object",
          source.textureIdentity ?? position,
        ]),
        position,
      );
  }
  for (const scope of scopes) {
    if (owners.has(scope.owner))
      throw new Error(
        `Texture resident owner "${scope.owner}" must be unique.`,
      );
    owners.add(scope.owner);
    for (const source of scope.sources) record(scope.owner, source, "source");
    if (scope.environmentTexture !== undefined)
      record(scope.owner, scope.environmentTexture, "environment");
  }
  const runtimeOwners: Set<string> = new Set<string>();
  for (const runtime of residency?.runtimeTextures ?? []) {
    if (runtimeOwners.has(runtime.owner))
      throw new Error(
        `Runtime texture owner "${runtime.owner}" must be unique.`,
      );
    runtimeOwners.add(runtime.owner);
    record(
      runtime.owner,
      { ...runtime.texture, asset: runtime.owner },
      "runtime",
    );
  }
  function canonicalGroups(groups: Map<string, Set<string>>): string[][] {
    return [...groups.values()]
      .map((positions: Set<string>): string[] =>
        [...positions].sort(AutoMovieEngineRenderTarget.compareAutoMovieRenderIds),
      )
      .sort((a: string[], b: string[]): number =>
        AutoMovieEngineRenderTarget.compareAutoMovieRenderIds(JSON.stringify(a), JSON.stringify(b)),
      );
  }
  return AutoMovieEngineRenderTarget.autoMovieRenderDigest(
    JSON.stringify([
      "automovie.texture-upload.v3",
      records.sort(AutoMovieEngineRenderTarget.compareAutoMovieRenderIds),
      canonicalGroups(sourceGroups),
      canonicalGroups(textureGroups),
      (residency?.residents ?? [])
        .map((resident: IAutoMovieRenderTextureResident): string =>
          JSON.stringify([
            resident.owner,
            resident.areaLights ?? null,
            resident.shadowCasters === undefined
              ? null
              : resident.shadowCasters
                  .map(
                    (caster: {
                      light: string;
                      filterDraws: number;
                    }): (string | number)[] => [
                      caster.light,
                      caster.filterDraws,
                    ],
                  )
                  .sort(
                    (a: (string | number)[], b: (string | number)[]): number =>
                      AutoMovieEngineRenderTarget.compareAutoMovieRenderIds(JSON.stringify(a), JSON.stringify(b)),
                  ),
          ]),
        )
        .sort(AutoMovieEngineRenderTarget.compareAutoMovieRenderIds),
      (residency?.runtimeTextures ?? [])
        .map(
          (runtime: {
            owner: string;
            texture: Omit<IAutoMovieRenderTextureSource, "asset">;
            purpose?: AutoMovieBuiltinTexturePurpose;
            residents?: readonly string[];
          }): string =>
            JSON.stringify([
              runtime.owner,
              runtime.purpose ?? null,
              [...(runtime.residents ?? [])].sort(AutoMovieEngineRenderTarget.compareAutoMovieRenderIds),
            ]),
        )
        .sort(AutoMovieEngineRenderTarget.compareAutoMovieRenderIds),
      residency?.dfgRetained ?? false,
      residency?.pmremRetained === null ||
      residency?.pmremRetained === undefined
        ? null
        : [
            String(residency.pmremRetained.width),
            String(residency.pmremRetained.height),
          ],
      (residency?.displayCompositors ?? [])
        .map((row: { owner: string; width: number; height: number }): string =>
          JSON.stringify([row.owner, String(row.width), String(row.height)]),
        )
        .sort(AutoMovieEngineRenderTarget.compareAutoMovieRenderIds),
      (residency?.renderTargets ?? [])
        .map((target: IAutoMovieRenderTextureTarget): string =>
          JSON.stringify([
            target.owner,
            target.transmissionScope ?? null,
            String(target.width),
            String(target.height),
            target.formats.map(
              (
                format:
                  | "r16f"
                  | "rgba8"
                  | "rg16f"
                  | "rgba16f"
                  | "rgba32f"
                  | undefined,
              ): "r16f" | "rgba8" | "rg16f" | "rgba16f" | "rgba32f" | null =>
                format ?? null,
            ),
            target.mipmapped,
            String(target.samples),
            target.depthBytesPerTexel === null
              ? null
              : String(target.depthBytesPerTexel),
            target.depthTexture ?? false,
            target.faces ?? 1,
            target.shadow === undefined
              ? null
              : [target.shadow.scope, target.shadow.light, target.shadow.role],
          ]),
        )
        .sort(AutoMovieEngineRenderTarget.compareAutoMovieRenderIds),
    ]),
  );
}
