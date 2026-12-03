import type {
  AutoMovieBuiltinTexturePurpose,
  AutoMovieTextureBinding,
  IAutoMovieMaterial,
  IAutoMovieMaterialTextureSlotsMaterialTextureSlot,
  IAutoMovieMeasureRenderTextureClosure,
  IAutoMovieMeasureTextureStorage,
  IAutoMovieRenderTextureCost,
  IAutoMovieRenderTextureResidency,
  IAutoMovieRenderTextureResident,
  IAutoMovieRenderTextureSource,
  IAutoMovieRenderTextureTarget,
  IAutoMovieSurfaceGraphicLayerFeed,
  IAutoMovieTextureReference,
} from "@automovie/interface";

import { AutoMovieEngineModelValidation } from "../validation/AutoMovieEngineModelValidation";
import { AutoMovieEngineRenderMaterial } from "./AutoMovieEngineRenderMaterial";
import { AutoMovieEngineRenderTarget } from "./AutoMovieEngineRenderTarget";

/** Public operations for Auto Movie Engine Render Texture. */
export namespace AutoMovieEngineRenderTexture {
  /**
   * Read the asset id a texture binding names. A bare id is itself the asset; a
   * structured reference names it in `asset`. Both forms of one asset return
   * the same id, and no slot default is needed to read it.
   */
  export function bindingAsset(binding: AutoMovieTextureBinding): string {
    return typeof binding === "string" ? binding : binding.asset;
  }

  /**
   * Normalize a texture binding to its canonical reference for the slot it
   * fills. A bare asset id becomes UV set 0 in the slot's `colorSpace` with no
   * transform or sampler; a structured reference is returned unchanged, the
   * same object, even when its declared color space differs from the slot's.
   * Call it once where the slot is known and pass the reference onward.
   */
  export function normalizeBinding(
    binding: AutoMovieTextureBinding,
    colorSpace: IAutoMovieTextureReference["colorSpace"],
  ): IAutoMovieTextureReference {
    return typeof binding === "string"
      ? { asset: binding, texCoord: 0, colorSpace }
      : binding;
  }

  /**
   * Fingerprint upload facts and their actual object-sharing relation. Runtime
   * equality tokens group sorted stable owner/asset use locations; their random
   * spelling never enters the digest. Renaming tokens preserves identity, while
   * shared-to-independent decode or environment-clone changes invalidate it.
   * Fixed-position records ignore property order and retain unknown facts.
   * Invalid dimensions remain distinct so an unknown bound cannot reuse a valid
   * one. Conflicting facts for one scoped asset refuse rather than choosing by
   * order. The caller supplies the current shot's required source closure;
   * retained scopes are filtered to the texture channels and environment they
   * consume. This proves identity, not validity or a complete memory bound.
   */
  export function autoMovieRenderTextureDigest(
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

  /**
   * Width in pixels of a feed layer's render target: as wide as the layer's box
   * is on the face, at the box's metric aspect, for its `pixels` height.
   *
   * The box spans `width × faceWidth` by `height × faceDepth` metres, so the
   * target is `max(1, round(pixels × width × faceWidth / (height ×
   * faceDepth)))` pixels wide; the rounding keeps a whole pixel count and the
   * floor of one keeps a sliver of a box drawable. `render` allocates the
   * target at this width and the render inventory counts it, so both read one
   * rule.
   *
   * @param layer The feed layer, its box in face fractions and its height in
   *   pixels.
   * @param faceWidth The surface's width along its frame's `+X`, metres.
   * @param faceDepth The surface's depth along its frame's `Z`, metres.
   * @returns The target's width, a positive integer.
   */
  export function autoMovieSurfaceFeedWidth(
    layer: Pick<
      IAutoMovieSurfaceGraphicLayerFeed,
      "pixels" | "width" | "height"
    >,
    faceWidth: number,
    faceDepth: number,
  ): number {
    return Math.max(
      1,
      Math.round(
        (layer.pixels * layer.width * faceWidth) / (layer.height * faceDepth),
      ),
    );
  }

  /**
   * Identify binding-controlled GPU upload state independently of shader UVs. A
   * source's inherited sampler is shared by all clones that omit a sampler;
   * when its host reports that sampler, an equivalent explicit binding shares
   * the same key. UV channel, offset, scale and rotation do not allocate
   * storage. The source owner adds actual format, type and upload state to this
   * key.
   */
  export function autoMovieTextureBindingStateKey(
    binding: AutoMovieTextureBinding,
    legacyColorSpace: "srgb" | "linear" | "linear-environment",
    sourceSampler?: IAutoMovieTextureReference["sampler"],
    sourceSamplerState?: string | null,
  ): string {
    const reference: IAutoMovieTextureReference | undefined =
      typeof binding === "string" ? undefined : binding;
    const sampler: ITextureBindingStateKeySampler | undefined =
      reference?.sampler ?? sourceSampler;
    return JSON.stringify([
      reference?.colorSpace ?? legacyColorSpace,
      sampler === undefined
        ? (sourceSamplerState ?? "source-sampler")
        : [sampler.wrapS, sampler.wrapT, sampler.minFilter, sampler.magFilter],
    ]);
  }

  /**
   * One component-layout owner for source uploads and framebuffer attachments.
   * RG half-float has two two-byte components; RGBA byte/half/float has four
   * one/two/four-byte components. Unreported layout keeps storage unknown.
   */
  export function autoMovieTextureFormatBytes(
    format: IAutoMovieRenderTextureSource["format"],
  ): number | null {
    return format === "r16f"
      ? 2
      : format === "rgba8" || format === "rg16f"
        ? 4
        : format === "rgba16f"
          ? 8
          : format === "rgba32f"
            ? 16
            : null;
  }

  /**
   * Close current and retained consumers over one renderer's texture
   * allocations. Raw uploads share only an actual Source and equivalent upload
   * state. PMREM output and sharp-background cubes share only the actual
   * environment Texture object. PBR DFG lookup and PMREM blur scratch belong to
   * the renderer once. A source disposal releases its environment derivatives,
   * while scratch and lookup survive until their host releases the context or
   * replaces the scratch. Environment factory sampling is an
   * initialization-order union: configured mip-linear uploads and temporary
   * linear conversion uploads can occupy distinct keys even after properties
   * match. Count each possible state once with every equivalent material/source
   * consumer; this is an upper bound, not a census.
   *
   * Missing object identities in a multi-resident closure leave required bytes
   * unknown. Legacy single-shot facts describe a fresh context. Opaque object
   * tokens are used only for equality; stable resident owners identify the
   * result. PMREM bounds follow r186: a half-float atlas is 3_max(cubeSize,112)
   * by 4_cubeSize, cubeSize=power-of-two floor(width/4). The background cube
   * retains six RGBA color faces of the inherited component type and a
   * conservative 32-bit depth face attachment. Raw channel/internal format does
   * not own them. DFG is a 16-by-16 RG half-float texture, with no mip chain.
   * Driver overhead and encoded/CPU source bytes are outside these uncompressed
   * storage bounds.
   */
  export function measureAutoMovieRenderTextureClosure(
    props: IAutoMovieMeasureRenderTextureClosure.IProps,
  ): IAutoMovieRenderTextureCost[] {
    const scopes: IAutoMovieRenderTextureResident[] = [
      {
        owner: props.residency?.owner ?? "current",
        materials: [...props.materials],
        sources: props.sources,
        environment: props.environment,
        environmentTexture: props.residency?.environmentTexture,
        defaultPbr: props.defaultPbr,
        shadowCasters: props.shadowCasters ?? [],
        areaLights: props.areaLights ?? false,
      },
      ...(props.residency?.residents ?? []),
    ];
    const owners: Set<string> = new Set<string>();
    for (const scope of scopes) {
      if (owners.has(scope.owner))
        throw new Error(
          `Texture resident owner "${scope.owner}" must be unique.`,
        );
      owners.add(scope.owner);
    }
    const multi: boolean = scopes.length > 1;
    const variants: Map<string, IMeasureRenderTextureClosureVariantsEntry> =
      new Map<
        string,
        {
          assets: Set<string>;
          variant: string;
          materials: Set<string>;
          residents: Set<string>;
          bytes: number | null;
          allocations: number | null;
          runtimeOwners: Set<string>;
        }
      >();
    const derivatives: Map<string, IAutoMovieRenderTextureCost[]> = new Map<
      string,
      IAutoMovieRenderTextureCost[]
    >();
    const pbrMaterials: Set<string> = new Set<string>();
    const pbrOwners: Set<string> = new Set<string>();
    let dfg: boolean = props.residency?.dfgRetained ?? false;
    let blurBytes: number | null =
      props.residency?.pmremRetained === null ||
      props.residency?.pmremRetained === undefined
        ? 0
        : measureAutoMovieTextureStorage({
            ...props.residency.pmremRetained,
            bytesPerTexel: 8,
            mipmapped: false,
          });
    let blur: boolean =
      props.residency?.pmremRetained !== null &&
      props.residency?.pmremRetained !== undefined;
    const blurOwners: Set<string> = new Set<string>();
    for (const scope of scopes) {
      const sources: Map<string, IAutoMovieRenderTextureSource> = new Map<
        string,
        IAutoMovieRenderTextureSource
      >();
      for (const source of scope.sources) {
        const previous: IAutoMovieRenderTextureSource | undefined = sources.get(
          source.asset,
        );
        if (previous !== undefined && previous !== source)
          throw new Error(
            `Texture resident "${scope.owner}" repeats source asset "${source.asset}".`,
          );
        sources.set(source.asset, source);
      }
      function bind(
        asset: string,
        variant: string,
        source: IAutoMovieRenderTextureSource | undefined,
        material?: string,
        explicitSampler: boolean = false,
      ): void {
        const mipmapped: boolean =
          source?.generateMipmaps === undefined
            ? (source?.mipmapped ?? false)
            : source.explicitMipmaps === true || source.generateMipmaps;
        const allocationKnown: boolean =
          source !== undefined &&
          source.allocationStateKnown !== false &&
          (source.samplerState !== null || explicitSampler) &&
          (!multi ||
            (source.sourceIdentity !== undefined &&
              source.uploadState !== undefined));
        const bytes: number | null =
          !allocationKnown || source === undefined
            ? null
            : measureAutoMovieTextureStorage({
                width: source.width,
                height: source.height,
                mipmapped,
                bytesPerTexel: autoMovieTextureFormatBytes(source.format),
              });
        const key: string = JSON.stringify([
          source?.sourceIdentity ?? [scope.owner, asset],
          variant,
          source?.uploadState ?? null,
          source?.format ?? null,
        ]);
        let entry: IMeasureRenderTextureClosureEntry | undefined =
          variants.get(key);
        if (entry === undefined) {
          entry = {
            assets: new Set(),
            variant,
            materials: new Set(),
            residents: new Set(),
            bytes,
            allocations: allocationKnown ? 1 : null,
            runtimeOwners: new Set(),
          };
          variants.set(key, entry);
        } else {
          if (entry.bytes !== null && bytes !== null && entry.bytes !== bytes)
            throw new Error(
              `Texture source "${asset}" has contradictory resident storage facts.`,
            );
          if (bytes === null) entry.bytes = null;
          if (!allocationKnown) entry.allocations = null;
        }
        entry.assets.add(asset);
        entry.residents.add(scope.owner);
        if (material !== undefined) entry.materials.add(material);
      }
      for (const material of scope.materials)
        for (const slot of AutoMovieEngineModelValidation.materialTextureSlots(material)) {
          const asset: string = slot.reference.asset;
          const source: IAutoMovieRenderTextureSource | undefined =
            sources.get(asset);
          bind(
            asset,
            autoMovieTextureBindingStateKey(
              slot.reference,
              slot.colorSpace,
              source?.sampler,
              source?.samplerState,
            ),
            source,
            material.id,
            slot.reference.sampler !== undefined,
          );
        }
      const pbr: boolean =
        scope.materials.length !== 0 || scope.defaultPbr === true;
      if (pbr) {
        dfg = true;
        pbrOwners.add(scope.owner);
        for (const material of scope.materials) pbrMaterials.add(material.id);
      }
      if (scope.environment === null) continue;
      const source: IAutoMovieRenderTextureSource | undefined =
        scope.environmentTexture ?? sources.get(scope.environment);
      if (source !== undefined && source.asset !== scope.environment)
        throw new Error(
          `Texture resident "${scope.owner}" has environment facts for a different asset.`,
        );
      const environmentColorSpace: "srgb" | "linear-environment" =
        source?.environmentColorSpace ??
        (source?.format === "rgba8" ? "srgb" : "linear-environment");
      const factoryReported: boolean =
        source?.environmentSampler !== undefined ||
        source?.environmentSamplerState !== undefined;
      const factoryRequired: boolean =
        source?.sampler === undefined ||
        source.sampler.minFilter === "linearMipmapLinear";
      const factoryKnown: boolean =
        source?.environmentSamplerState !== null &&
        (factoryReported || !factoryRequired);
      const bounded: IAutoMovieRenderTextureSource | undefined =
        source === undefined || factoryKnown
          ? source
          : { ...source, allocationStateKnown: false };
      bind(
        scope.environment,
        autoMovieTextureBindingStateKey(
          scope.environment,
          environmentColorSpace,
          source?.sampler,
          source?.samplerState,
        ),
        bounded,
      );
      if (factoryReported)
        bind(
          scope.environment,
          autoMovieTextureBindingStateKey(
            scope.environment,
            environmentColorSpace,
            source?.environmentSampler,
            source?.environmentSamplerState,
          ),
          bounded,
        );
      const knownIdentity: boolean =
        !multi ||
        (scope.environmentTexture !== undefined &&
          source?.textureIdentity !== undefined);
      const derivativeKey: string =
        source?.textureIdentity !== undefined && knownIdentity
          ? source.textureIdentity
          : scope.owner;
      let rows: IAutoMovieRenderTextureCost[] | undefined =
        derivatives.get(derivativeKey);
      const atlasBytes: number | null =
        knownIdentity && source?.allocationStateKnown !== false
          ? pmremBytes(source)
          : null;
      const cubeBytes: number | null =
        knownIdentity && source?.allocationStateKnown !== false
          ? backgroundBytes(source)
          : null;
      if (rows === undefined) {
        rows = [
          {
            asset: scope.environment,
            variant: "environment-background-cube",
            materials: [],
            residents: [],
            bytes: cubeBytes,
            ...(!knownIdentity ? { allocations: null } : {}),
          },
        ];
        derivatives.set(derivativeKey, rows);
      } else {
        if (
          rows[0]!.bytes !== null &&
          cubeBytes !== null &&
          rows[0]!.bytes !== cubeBytes
        )
          throw new Error(
            `Environment texture "${scope.environment}" has contradictory background extents.`,
          );
        if (cubeBytes === null) rows[0]!.bytes = null;
        if (!knownIdentity) rows[0]!.allocations = null;
      }
      const background: IAutoMovieRenderTextureCost = rows[0]!;
      background.residents!.push(scope.owner);
      background.assets = [
        ...new Set([
          ...(background.assets ?? [background.asset!]),
          scope.environment,
        ]),
      ].sort(AutoMovieEngineRenderTarget.compareAutoMovieRenderIds);
      background.asset = background.assets[0]!;
      if (pbr) {
        let output: IAutoMovieRenderTextureCost | undefined = rows.find(
          (row: IAutoMovieRenderTextureCost): boolean =>
            row.variant === "environment-cubeuv",
        );
        if (output === undefined) {
          output = {
            asset: scope.environment,
            assets: [],
            variant: "environment-cubeuv",
            materials: [],
            residents: [],
            bytes: atlasBytes,
            ...(!knownIdentity ? { allocations: null } : {}),
          };
          rows.push(output);
        } else {
          if (
            output.bytes !== null &&
            atlasBytes !== null &&
            output.bytes !== atlasBytes
          )
            throw new Error(
              `Environment texture "${scope.environment}" has contradictory PMREM extents.`,
            );
          if (atlasBytes === null) output.bytes = null;
          if (!knownIdentity) output.allocations = null;
        }
        output.residents!.push(scope.owner);
        output.assets = [...new Set([...output.assets!, scope.environment])].sort(
          AutoMovieEngineRenderTarget.compareAutoMovieRenderIds,
        );
        output.asset = output.assets[0]!;
        blur = true;
        blurOwners.add(scope.owner);
        blurBytes =
          blurBytes === null || atlasBytes === null
            ? null
            : Math.max(blurBytes, atlasBytes);
      }
    }
    const runtimeOwners: Set<string> = new Set<string>();
    const builtinUses: Set<string> = new Set<string>();
    for (const runtime of props.residency?.runtimeTextures ?? []) {
      if (runtimeOwners.has(runtime.owner))
        throw new Error(
          `Runtime texture owner "${runtime.owner}" must be unique.`,
        );
      runtimeOwners.add(runtime.owner);
      const source: Omit<IAutoMovieRenderTextureSource, "asset"> =
        runtime.texture;
      const variant: string =
        source.colorSpace === undefined
          ? JSON.stringify(["unknown-runtime", source.sampler ?? null])
          : autoMovieTextureBindingStateKey(
              runtime.owner,
              source.colorSpace,
              source.sampler,
              source.samplerState,
            );
      const key: string = JSON.stringify([
        source.sourceIdentity ?? ["runtime", runtime.owner],
        variant,
        source.uploadState ?? null,
        source.format ?? null,
      ]);
      const allocationKnown: boolean =
        source.allocationStateKnown !== false &&
        source.samplerState !== null &&
        source.colorSpace !== undefined &&
        source.sourceIdentity !== undefined &&
        source.uploadState !== undefined;
      const bytes: number | null = !allocationKnown
        ? null
        : measureAutoMovieTextureStorage({
            width: source.width,
            height: source.height,
            bytesPerTexel: autoMovieTextureFormatBytes(source.format),
            mipmapped: source.mipmapped,
          });
      let entry: IMeasureRenderTextureClosureEntryShape | undefined =
        variants.get(key);
      if (entry === undefined) {
        entry = {
          assets: new Set(),
          variant,
          materials: new Set(),
          residents: new Set(),
          bytes,
          allocations: allocationKnown ? 1 : null,
          runtimeOwners: new Set(),
        };
        variants.set(key, entry);
      } else {
        if (entry.bytes !== null && bytes !== null && entry.bytes !== bytes)
          throw new Error(
            `Runtime texture "${runtime.owner}" has contradictory resident storage facts.`,
          );
        if (bytes === null) entry.bytes = null;
        if (!allocationKnown) entry.allocations = null;
      }
      entry.runtimeOwners.add(runtime.owner);
      for (const resident of runtime.residents ?? []) {
        entry.residents.add(resident);
        if (runtime.purpose !== undefined)
          builtinUses.add(JSON.stringify([resident, runtime.purpose]));
      }
    }
    const rows: IAutoMovieRenderTextureCost[] = [...variants.values()].map(
      (entry: {
        assets: Set<string>;
        variant: string;
        materials: Set<string>;
        residents: Set<string>;
        bytes: number | null;
        allocations: number | null;
        runtimeOwners: Set<string>;
      }): {
        runtimeOwners: string[];
        allocations?: null | undefined;
        assets: string[];
        materials: string[];
        residents: string[];
        bytes: number | null;
        runtime?: "data-texture" | undefined;
        asset: string;
        variant: string;
      } => ({
        asset: [...entry.assets].sort(AutoMovieEngineRenderTarget.compareAutoMovieRenderIds)[0] ?? null,
        variant: entry.variant,
        ...(entry.assets.size === 0 ? { runtime: "data-texture" as const } : {}),
        assets: [...entry.assets].sort(AutoMovieEngineRenderTarget.compareAutoMovieRenderIds),
        materials: [...entry.materials].sort(AutoMovieEngineRenderTarget.compareAutoMovieRenderIds),
        residents: [...entry.residents].sort(AutoMovieEngineRenderTarget.compareAutoMovieRenderIds),
        bytes: entry.bytes,
        ...(entry.allocations === null ? { allocations: null } : {}),
        runtimeOwners: [...entry.runtimeOwners].sort(AutoMovieEngineRenderTarget.compareAutoMovieRenderIds),
      }),
    );
    const targetOwners: Set<string> = new Set<string>();
    const transmissionScopes: Set<string> = new Set<string>();
    const shadowRoles: Set<string> = new Set<string>();
    for (const target of props.residency?.renderTargets ?? []) {
      if (targetOwners.has(target.owner))
        throw new Error(`Render target owner "${target.owner}" must be unique.`);
      targetOwners.add(target.owner);
      if (target.transmissionScope !== undefined)
        transmissionScopes.add(target.transmissionScope);
      if (target.shadow !== undefined)
        shadowRoles.add(
          JSON.stringify([
            target.shadow.scope,
            target.shadow.light,
            target.shadow.role,
          ]),
        );
      rows.push({
        asset: null,
        runtime:
          target.transmissionScope === undefined
            ? "render-target"
            : "transmission-target",
        variant: `render-target:${target.owner}`,
        allocations:
          target.formats.length + (target.depthTexture === true ? 1 : 0),
        materials: [],
        residents:
          target.transmissionScope === undefined
            ? target.shadow === undefined
              ? []
              : [target.shadow.scope]
            : [target.transmissionScope],
        runtimeOwners: [target.owner],
        bytes: measureAutoMovieRenderTextureTarget(target),
      });
    }
    for (const scope of scopes) {
      if (
        scope.areaLights === undefined &&
        (scope.materials.length !== 0 || scope.defaultPbr === true)
      )
        rows.push({
          asset: null,
          runtime: "data-texture",
          variant: `area-light-profile:${scope.owner}`,
          materials: [],
          residents: [scope.owner],
          bytes: null,
          allocations: null,
        });
      for (const purpose of AutoMovieEngineRenderMaterial.requiredTexturePurposes(
        {
          materials: scope.materials,
          defaultPbr: scope.defaultPbr === true,
          areaLights: scope.areaLights ?? false,
        },
      ))
        if (!builtinUses.has(JSON.stringify([scope.owner, purpose])))
          rows.push({
            asset: null,
            runtime: "data-texture",
            variant: `builtin-texture:${JSON.stringify([scope.owner, purpose])}`,
            runtimeOwners: [purpose],
            materials: [],
            residents: [scope.owner],
            bytes: null,
            allocations: null,
          });
      if (scope.shadowCasters === undefined) {
        rows.push({
          asset: null,
          runtime: "render-target",
          variant: `shadow-profile:${scope.owner}`,
          materials: [],
          residents: [scope.owner],
          bytes: null,
          allocations: null,
        });
        continue;
      }
      for (const caster of scope.shadowCasters)
        for (const role of caster.filterDraws === 0 ? ["map"] : ["map", "blur"])
          if (!shadowRoles.has(JSON.stringify([scope.owner, caster.light, role])))
            rows.push({
              asset: null,
              runtime: "render-target",
              variant: `shadow-target:${JSON.stringify([scope.owner, caster.light, role])}`,
              materials: [],
              residents: [scope.owner],
              bytes: null,
              allocations: null,
            });
    }
    for (const scope of scopes)
      if (
        scope.materials.some(
          (material: IAutoMovieMaterial): boolean =>
            (material.transmission ?? 0) > 0,
        ) &&
        !transmissionScopes.has(scope.owner)
      )
        rows.push({
          asset: null,
          runtime: "transmission-target",
          variant: `transmission-target:${scope.owner}`,
          materials: scope.materials
            .filter(
              (material: IAutoMovieMaterial): boolean =>
                (material.transmission ?? 0) > 0,
            )
            .map((material: IAutoMovieMaterial): string => material.id)
            .sort(AutoMovieEngineRenderTarget.compareAutoMovieRenderIds),
          residents: [scope.owner],
          bytes: null,
          allocations: null,
        });
    rows.push(...[...derivatives.values()].flat());
    if (dfg)
      rows.push({
        asset: null,
        runtime: "dfg-lut",
        variant: "renderer-dfg-lut",
        materials: [...pbrMaterials].sort(AutoMovieEngineRenderTarget.compareAutoMovieRenderIds),
        residents: [...pbrOwners].sort(AutoMovieEngineRenderTarget.compareAutoMovieRenderIds),
        bytes: 16 * 16 * 2 * 2,
      });
    if (blur)
      rows.push({
        asset: null,
        runtime: "pmrem-blur",
        variant: "renderer-pmrem-blur",
        materials: [],
        residents: [...blurOwners].sort(AutoMovieEngineRenderTarget.compareAutoMovieRenderIds),
        bytes: blurBytes,
      });
    const compositors: Set<string> = new Set<string>();
    for (const compositor of props.residency?.displayCompositors ?? []) {
      if (compositors.has(compositor.owner))
        throw new Error(
          `Display compositor owner "${compositor.owner}" must be unique.`,
        );
      compositors.add(compositor.owner);
      const copyBytes: number | null = measureAutoMovieTextureStorage({
        ...compositor,
        bytesPerTexel: 4,
        mipmapped: false,
      });
      for (const role of ["incoming", "outgoing", "completed"])
        rows.push({
          asset: null,
          runtime: "display-compositor",
          variant: `display-compositor:${compositor.owner}:${role}`,
          materials: [],
          residents: [],
          bytes: copyBytes,
        });
    }
    for (const row of rows)
      row.residents = [...new Set(row.residents)].sort(AutoMovieEngineRenderTarget.compareAutoMovieRenderIds);
    return rows.sort(
      (a: IAutoMovieRenderTextureCost, b: IAutoMovieRenderTextureCost): number =>
        AutoMovieEngineRenderTarget.compareAutoMovieRenderIds(a.asset ?? "", b.asset ?? "") ||
        AutoMovieEngineRenderTarget.compareAutoMovieRenderIds(a.variant ?? "", b.variant ?? "") ||
        AutoMovieEngineRenderTarget.compareAutoMovieRenderIds(
          JSON.stringify(a.residents),
          JSON.stringify(b.residents),
        ) ||
        AutoMovieEngineRenderTarget.compareAutoMovieRenderIds(
          JSON.stringify(a.runtimeOwners ?? []),
          JSON.stringify(b.runtimeOwners ?? []),
        ),
    );
  }

  /**
   * Bound resolved color mips and color/depth sample attachments across target
   * faces. Four-byte depth bounds D24 and D24S8 storage; a reported custom
   * depth width replaces that profile. Unknown attachments and unsafe sums
   * remain null. Driver allocation overhead and default-window framebuffer
   * storage are outside this target quantity. The requested sample count safely
   * covers driver clamping.
   */
  export function measureAutoMovieRenderTextureTarget(
    target: IAutoMovieRenderTextureTarget,
  ): number | null {
    if (
      target.samples < 0 ||
      target.formats.length === 0 ||
      target.depthBytesPerTexel === null ||
      target.depthBytesPerTexel < 0 ||
      (target.faces !== undefined && target.faces !== 1 && target.faces !== 6)
    )
      return null;
    let total: number = 0;
    for (const format of target.formats) {
      const bytesPerTexel: number | null = autoMovieTextureFormatBytes(format);
      const resolved: number | null = measureAutoMovieTextureStorage({
        ...target,
        bytesPerTexel,
      });
      const base: number | null = measureAutoMovieTextureStorage({
        ...target,
        bytesPerTexel,
        mipmapped: false,
      });
      if (resolved === null || base === null) return null;
      total += resolved + base * target.samples;
      if (total > Number.MAX_SAFE_INTEGER) return null;
    }
    if (target.depthBytesPerTexel !== 0) {
      const depth: number | null = measureAutoMovieTextureStorage({
        ...target,
        bytesPerTexel: target.depthBytesPerTexel,
        mipmapped: false,
      });
      if (depth === null) return null;
      total += depth * (1 + target.samples);
    }
    total *= target.faces ?? 1;
    return total > Number.MAX_SAFE_INTEGER ? null : total;
  }

  /**
   * Count uncompressed two-dimensional texel storage in bytes. Each mip level
   * halves integer dimensions and retains at least one texel on either axis;
   * this is the actual chain, including non-square and non-power-of-two images.
   * The host supplies bytes per texel from its decoded upload representation.
   * Unknown formats, invalid dimensions and unsafe integer totals have no
   * bound. Driver allocation overhead is outside this texel-storage quantity.
   */
  export function measureAutoMovieTextureStorage(
    props: IAutoMovieMeasureTextureStorage.IProps,
  ): number | null {
    if (
      props.width <= 0 ||
      props.height <= 0 ||
      props.bytesPerTexel === null ||
      props.bytesPerTexel <= 0
    )
      return null;
    let width: number = props.width;
    let height: number = props.height;
    let bytes: number = 0;
    for (;;) {
      bytes += width * height * props.bytesPerTexel;
      if (bytes > Number.MAX_SAFE_INTEGER) return null;
      if (!props.mipmapped || (width === 1 && height === 1)) return bytes;
      width = Math.max(1, Math.floor(width / 2));
      height = Math.max(1, Math.floor(height / 2));
    }
  }

  /**
   * Sum certified allocation populations without replacing unknown by one.
   * Omitted counts retain the legacy one-allocation row meaning. Invalid counts
   * and unsafe aggregate integers remain unbounded rather than rounded totals.
   */
  export function sumAutoMovieRenderTextureAllocations(
    textures: readonly IAutoMovieRenderTextureCost[],
  ): number | null {
    let sum: number = 0;
    for (const texture of textures) {
      if (texture.allocations === null) return null;
      const count: number = texture.allocations ?? 1;
      if (count < 0) return null;
      sum += count;
      if (sum > Number.MAX_SAFE_INTEGER) return null;
    }
    return sum;
  }

  /*
   * Collect object equivalence without serializing the host's equality token.
   */
  function addGroup(
    groups: Map<string, Set<string>>,
    identity: string,
    position: string,
  ): void {
    let positions: Set<string> | undefined = groups.get(identity);
    if (positions === undefined) {
      positions = new Set();
      groups.set(identity, positions);
    }
    positions.add(position);
  }

  interface IRenderTextureDigestScope {
    owner: string;
    sources: readonly IAutoMovieRenderTextureSource[];
    environmentTexture: IAutoMovieRenderTextureSource | undefined;
  }

  interface IRenderTextureDigestScopedEntry {
    record: string;
    identity: string | undefined;
  }

  interface IRenderTextureDigestSampler {
    wrapS: "clamp" | "repeat" | "mirror";
    wrapT: "clamp" | "repeat" | "mirror";
    minFilter:
      | "nearest"
      | "linear"
      | "nearestMipmapLinear"
      | "linearMipmapLinear";
    magFilter: "nearest" | "linear";
  }

  interface IRenderTextureDigestPrevious {
    record: string;
    identity: string | undefined;
  }

  interface ITextureBindingStateKeySampler {
    wrapS: "clamp" | "repeat" | "mirror";
    wrapT: "clamp" | "repeat" | "mirror";
    minFilter:
      | "nearest"
      | "linear"
      | "nearestMipmapLinear"
      | "linearMipmapLinear";
    magFilter: "nearest" | "linear";
  }

  /*
   * R186 equirectangular conversion produces a two-dimensional half-float atlas.
   */
  function pmremBytes(
    source: IAutoMovieRenderTextureSource | undefined,
  ): number | null {
    if (source === undefined || source.width <= 0 || source.height <= 0)
      return null;
    const cubeSize: number = Math.max(
      1,
      2 ** Math.floor(Math.log2(source.width / 4)),
    );
    return measureAutoMovieTextureStorage({
      width: 3 * Math.max(cubeSize, 112),
      height: 4 * cubeSize,
      bytesPerTexel: 8,
      mipmapped: false,
    });
  }

  /*
   * Sharp-background conversion retains six color faces and depth attachments.
   */
  function backgroundBytes(
    source: IAutoMovieRenderTextureSource | undefined,
  ): number | null {
    if (source === undefined) return null;
    const color: number | null = measureAutoMovieTextureStorage({
      width: source.height,
      height: source.height,
      bytesPerTexel: autoMovieTextureFormatBytes(
        source.environmentBackgroundFormat,
      ),
      mipmapped: source.generateMipmaps ?? source.mipmapped,
    });
    const depth: number | null = measureAutoMovieTextureStorage({
      width: source.height,
      height: source.height,
      bytesPerTexel: 4,
      mipmapped: false,
    });
    const bytes: number | null =
      color === null || depth === null ? null : 6 * (color + depth);
    return bytes !== null ? bytes : null;
  }

  interface IMeasureRenderTextureClosureVariantsEntry {
    assets: Set<string>;
    variant: string;
    materials: Set<string>;
    residents: Set<string>;
    bytes: number | null;
    allocations: number | null;
    runtimeOwners: Set<string>;
  }

  interface IMeasureRenderTextureClosureEntry {
    assets: Set<string>;
    variant: string;
    materials: Set<string>;
    residents: Set<string>;
    bytes: number | null;
    allocations: number | null;
    runtimeOwners: Set<string>;
  }

  interface IMeasureRenderTextureClosureEntryShape {
    assets: Set<string>;
    variant: string;
    materials: Set<string>;
    residents: Set<string>;
    bytes: number | null;
    allocations: number | null;
    runtimeOwners: Set<string>;
  }
}
