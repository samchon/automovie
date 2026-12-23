import assert from "node:assert/strict";
import type {
  IAutoMovieMaterial,
  IAutoMovieMeasureRenderTextureClosure,
  IAutoMovieRenderTextureCost,
  IAutoMovieRenderTextureResidency,
  IAutoMovieRenderTextureSource,
} from "@automovie/interface";
import { describe, test } from "vitest";
import { measureRenderTextureClosure } from "./measureRenderTextureClosure";

function material(
  id: string,
  overrides: Partial<IAutoMovieMaterial> = {},
): IAutoMovieMaterial {
  return {
    id,
    name: null,
    baseColor: { r: 1, g: 1, b: 1, a: null, hex: null },
    metallic: 0,
    roughness: 1,
    emissive: null,
    opacity: 1,
    baseColorTexture: null,
    ...overrides,
  };
}

/** A decoded 4 x 4 RGBA8 upload with a full mip chain: (16 + 4 + 1) * 4 = 84 bytes. */
function source(
  asset: string,
  overrides: Partial<IAutoMovieRenderTextureSource> = {},
): IAutoMovieRenderTextureSource {
  return {
    asset,
    allocationStateKnown: true,
    samplerState: "linear-repeat",
    environmentSamplerState: null,
    format: "rgba8",
    width: 4,
    height: 4,
    mipmapped: true,
    ...overrides,
  };
}

/** A fresh context with no environment, no rectangular light and no shadow. */
function measure(
  props: Partial<IAutoMovieMeasureRenderTextureClosure.IProps>,
): ReturnType<typeof measureRenderTextureClosure> {
  return measureRenderTextureClosure({
    materials: [],
    sources: [],
    environment: null,
    areaLights: false,
    shadowCasters: [],
    ...props,
  });
}

type Row = [
  asset: string | null,
  variant: string,
  runtime: string | null,
  materials: string[],
  residents: string[],
  bytes: number | null,
  allocations: number | null,
];

function rows(costs: readonly IAutoMovieRenderTextureCost[]): Row[] {
  return costs.map((cost: IAutoMovieRenderTextureCost): Row => [
    cost.asset,
    cost.variant,
    cost.runtime ?? null,
    cost.materials,
    cost.residents ?? [],
    cost.bytes,
    cost.allocations,
  ]);
}

function row(
  costs: readonly IAutoMovieRenderTextureCost[],
  variant: string,
): Row {
  const found: IAutoMovieRenderTextureCost | undefined = costs.find(
    (cost: IAutoMovieRenderTextureCost): boolean => cost.variant === variant,
  );
  assert.ok(found !== undefined, `row ${variant}`);
  return rows([found])[0]!;
}

function state(colorSpace: string, sampler: string): string {
  return JSON.stringify([colorSpace, sampler]);
}

const DFG_BYTES: number = 16 * 16 * 2 * 2;

describe("measureRenderTextureClosure", () => {
  test("measures nothing for a context that draws nothing", () => {
    assert.deepEqual(measure({}), { success: true, value: [] });
  });

  test("shares one raw upload per source and binding state among every material that reads it", () => {
    const result = measure({
      materials: [
        material("brick", { baseColorTexture: "brick.png" }),
        material("wall", { baseColorTexture: "brick.png" }),
        // The same image read as a linear normal map is a different upload.
        material("relief", { normalTexture: "brick.png" }),
      ],
      sources: [source("brick.png")],
    });
    assert.ok(result.success);
    assert.deepEqual(rows(result.value), [
      [null, "renderer-dfg-lut", "dfg-lut", ["brick", "relief", "wall"], ["current"], DFG_BYTES, 1],
      ["brick.png", state("linear", "linear-repeat"), null, ["relief"], ["current"], 84, 1],
      ["brick.png", state("srgb", "linear-repeat"), null, ["brick", "wall"], ["current"], 84, 1],
    ]);
  });

  test("leaves the bytes of an upload unknown without its source, its sampler or a known allocation", () => {
    const result = measure({
      materials: [
        material("bare", { baseColorTexture: "missing.png" }),
        material("unsampled", { baseColorTexture: "unsampled.png" }),
        material("unknown", { baseColorTexture: "unknown.png" }),
      ],
      sources: [
        source("unsampled.png", { samplerState: null }),
        source("unknown.png", { allocationStateKnown: false }),
      ],
    });
    assert.ok(result.success);
    assert.deepEqual(row(result.value, state("srgb", "source-sampler")), [
      "missing.png", state("srgb", "source-sampler"), null, ["bare"], ["current"], null, null,
    ]);
    const unsampled = result.value.find((cost) => cost.asset === "unsampled.png")!;
    assert.deepEqual([unsampled.bytes, unsampled.allocations], [null, null]);
    assert.deepEqual(row(result.value, state("srgb", "linear-repeat")).slice(5), [null, null]);
  });

  test("refuses contradictory source facts for one asset and leaves that upload unknown", () => {
    const repeated: IAutoMovieRenderTextureSource = source("brick.png");
    const same = measure({
      materials: [material("brick", { baseColorTexture: "brick.png" })],
      sources: [repeated, repeated],
    });
    assert.ok(same.success, "the same record twice is one source");
    const contradictory = measure({
      materials: [material("brick", { baseColorTexture: "brick.png" })],
      sources: [source("brick.png"), source("brick.png", { width: 8 })],
    });
    assert.ok(!contradictory.success);
    assert.deepEqual(
      contradictory.errors.map((error) => [error.path, error.kind]),
      [["$input.sources[1].asset", "type"]],
    );
    assert.deepEqual(row(contradictory.value, state("srgb", "linear-repeat")).slice(5), [null, null]);
  });

  test("derives the environment's raw uploads, background cube, PMREM atlas and blur scratch from its extents", () => {
    // A 1024 x 512 half-float panorama: cube size 2^floor(log2(1024 / 4)) = 256,
    // so the atlas is 768 x 1024 half-float RGBA; the background keeps six
    // 512^2 RGBA16F faces and six 32-bit depth faces.
    const raw: number = 1024 * 512 * 8;
    const atlas: number = 3 * 256 * 4 * 256 * 8;
    const cube: number = 6 * (512 * 512 * 8 + 512 * 512 * 4);
    const result = measure({
      defaultPbr: true,
      environment: "sky.hdr",
      sources: [
        source("sky.hdr", {
          format: "rgba16f",
          width: 1024,
          height: 512,
          mipmapped: false,
          samplerState: "linear-clamp",
          environmentSamplerState: "factory",
          environmentBackgroundFormat: "rgba16f",
        }),
      ],
    });
    assert.ok(result.success);
    assert.deepEqual(rows(result.value), [
      [null, "renderer-dfg-lut", "dfg-lut", [], ["current"], DFG_BYTES, 1],
      [null, "renderer-pmrem-blur", "pmrem-blur", [], ["current"], atlas, 1],
      ["sky.hdr", state("linear-environment", "factory"), null, [], ["current"], raw, 1],
      ["sky.hdr", state("linear-environment", "linear-clamp"), null, [], ["current"], raw, 1],
      ["sky.hdr", "environment-background-cube", null, [], ["current"], cube, 1],
      ["sky.hdr", "environment-cubeuv", null, [], ["current"], atlas, 1],
    ]);
    const unlit = measure({
      environment: "sky.hdr",
      sources: [source("sky.hdr", { format: "rgba16f", width: 1024, height: 512 })],
    });
    assert.ok(unlit.success);
    assert.deepEqual(
      unlit.value.map((cost) => cost.variant).filter((variant) => !variant.startsWith("[")),
      ["environment-background-cube"],
      "without a PBR consumer there is no PMREM atlas, blur or DFG lookup",
    );
  });

  test("keeps retained renderer scratch after its consumers are gone", () => {
    const residency: IAutoMovieRenderTextureResidency = {
      owner: "current",
      residents: [],
      dfgRetained: true,
      pmremRetained: { width: 768, height: 1024 },
    };
    const result = measure({ residency });
    assert.ok(result.success);
    assert.deepEqual(rows(result.value), [
      [null, "renderer-dfg-lut", "dfg-lut", [], [], DFG_BYTES, 1],
      [null, "renderer-pmrem-blur", "pmrem-blur", [], [], 768 * 1024 * 8, 1],
    ]);
  });

  test("shares derivatives across residents only through an actual environment texture identity", () => {
    const panorama: Partial<IAutoMovieRenderTextureSource> = {
      format: "rgba16f",
      width: 1024,
      height: 512,
      mipmapped: false,
      environmentSamplerState: "factory",
      environmentBackgroundFormat: "rgba16f",
    };
    const shared: IAutoMovieRenderTextureSource = source("sky.hdr", {
      ...panorama,
      sourceIdentity: "decode#1",
      uploadState: "upload#1",
      textureIdentity: "environment#1",
    });
    function residency(texture: IAutoMovieRenderTextureSource): IAutoMovieRenderTextureResidency {
      return {
        owner: "current",
        environmentTexture: texture,
        residents: [
          { owner: "lobby", materials: [], sources: [], environment: "sky.hdr", environmentTexture: texture, defaultPbr: true, areaLights: false, shadowCasters: [] },
        ],
        dfgRetained: false,
        pmremRetained: null,
      };
    }
    const joined = measure({ defaultPbr: true, environment: "sky.hdr", residency: residency(shared) });
    assert.ok(joined.success);
    assert.deepEqual(row(joined.value, "environment-cubeuv").slice(4), [["current", "lobby"], 3 * 256 * 4 * 256 * 8, 1]);
    assert.deepEqual(row(joined.value, "environment-background-cube").slice(4), [["current", "lobby"], 6 * (512 * 512 * 8 + 512 * 512 * 4), 1]);
    for (const sampling of ["linear-repeat", "factory"])
      assert.deepEqual(
        row(joined.value, state("linear-environment", sampling)).slice(4),
        [["current", "lobby"], 1024 * 512 * 8, 1],
        `one ${sampling} upload of the shared decode`,
      );

    // Without object identities two residents cannot be shown to share anything.
    const apart = measure({ defaultPbr: true, environment: "sky.hdr", residency: residency(source("sky.hdr", panorama)) });
    assert.ok(apart.success);
    const cubes = apart.value.filter((cost) => cost.variant === "environment-cubeuv");
    assert.deepEqual(
      cubes.map((cost) => [cost.residents, cost.bytes, cost.allocations]),
      [[["current"], null, null], [["lobby"], null, null]],
    );
  });

  test("refuses a repeated resident owner and leaves every allocation it shares unknown", () => {
    const result = measure({
      defaultPbr: true,
      residency: {
        owner: "current",
        residents: [{ owner: "current", materials: [], sources: [], environment: null, areaLights: false, shadowCasters: [] }],
        dfgRetained: false,
        pmremRetained: null,
      },
    });
    assert.ok(!result.success);
    assert.deepEqual(result.errors.map((error) => error.path), ["$input.residency.residents[0].owner"]);
    assert.deepEqual(row(result.value, "renderer-dfg-lut").slice(4), [["current"], null, null]);
  });

  test("measures declared targets and names every shadow, transmission and lookup demand that no target or texture meets", () => {
    const ltc: IAutoMovieRenderTextureResidency.IRuntimeTexture = {
      owner: "ltc-table",
      purpose: "area-ltc-1",
      residents: ["current"],
      texture: {
        allocationStateKnown: true,
        colorSpace: "linear",
        samplerState: "nearest",
        sourceIdentity: "ltc#1",
        uploadState: "upload#1",
        format: "rgba16f",
        width: 64,
        height: 64,
        mipmapped: false,
        environmentSamplerState: null,
      },
    };
    const result = measure({
      materials: [material("glass", { transmission: 0.5 })],
      areaLights: true,
      shadowCasters: [
        { light: "sun", filterDraws: 0 },
        { light: "lamp", filterDraws: 2 },
      ],
      residency: {
        owner: "current",
        residents: [],
        dfgRetained: false,
        pmremRetained: null,
        runtimeTextures: [ltc],
        renderTargets: [
          {
            owner: "sun-map",
            shadow: { scope: "current", light: "sun", role: "map" },
            faces: 1,
            width: 2,
            height: 2,
            formats: ["rgba8"],
            mipmapped: false,
            samples: 0,
            depthBytesPerTexel: 4,
            depthTexture: true,
          },
        ],
        displayCompositors: [{ owner: "view", width: 2, height: 3, copies: ["incoming", "outgoing", "completed"] }],
      },
    });
    assert.ok(result.success);
    // A 2 x 2 RGBA8 colour plane and a 2 x 2 32-bit depth plane, one face.
    assert.deepEqual(row(result.value, "render-target:sun-map"), [
      null, "render-target:sun-map", "render-target", [], ["current"], 16 + 16, 2,
    ]);
    assert.deepEqual(
      result.value
        .filter((cost) => cost.variant.startsWith("shadow-target:"))
        .map((cost) => [cost.variant, cost.bytes]),
      [
        [`shadow-target:${JSON.stringify(["current", "lamp", "blur"])}`, null],
        [`shadow-target:${JSON.stringify(["current", "lamp", "map"])}`, null],
      ],
      "the sun's one map is met by its target; the filtered lamp needs a map and a blur",
    );
    assert.deepEqual(row(result.value, "transmission-target:current"), [
      null, "transmission-target:current", "transmission-target", ["glass"], ["current"], null, null,
    ]);
    assert.deepEqual(row(result.value, state("linear", "nearest")).slice(2), [
      "data-texture", [], ["current"], 64 * 64 * 8, 1,
    ]);
    assert.deepEqual(
      result.value
        .filter((cost) => cost.variant.startsWith("builtin-texture:"))
        .map((cost) => cost.runtimeOwners),
      [["area-ltc-2"]],
      "the first lookup table is met by the runtime texture; the second is still owed",
    );
    assert.deepEqual(
      result.value
        .filter((cost) => cost.runtime === "display-compositor")
        .map((cost) => [cost.variant, cost.bytes, cost.allocations]),
      [
        ["display-compositor:view:completed", 2 * 3 * 4, 1],
        ["display-compositor:view:incoming", 2 * 3 * 4, 1],
        ["display-compositor:view:outgoing", 2 * 3 * 4, 1],
      ],
    );
  });

  test("takes the host's own count of a target before the count from its words", () => {
    const result = measure({
      residency: {
        owner: "current",
        residents: [],
        dfgRetained: false,
        pmremRetained: null,
        renderTargets: [
          { owner: "map", faces: 1, width: 2, height: 2, formats: [undefined], storageBytes: 2 * 2 * 3, mipmapped: false, samples: 0, depthBytesPerTexel: 0, depthTexture: false },
        ],
      },
    });
    assert.ok(result.success);
    assert.equal(row(result.value, "render-target:map")[5], 12);
  });

  test("refuses repeated runtime, target and compositor owners and leaves their allocations unknown", () => {
    const result = measure({
      residency: {
        owner: "current",
        residents: [],
        dfgRetained: false,
        pmremRetained: null,
        renderTargets: [
          { owner: "map", faces: 1, width: 2, height: 2, formats: ["rgba8"], mipmapped: false, samples: 0, depthBytesPerTexel: 0, depthTexture: false },
          { owner: "map", faces: 1, width: 4, height: 4, formats: ["rgba8"], mipmapped: false, samples: 0, depthBytesPerTexel: 0, depthTexture: false },
        ],
        displayCompositors: [
          { owner: "view", width: 2, height: 2, copies: ["incoming", "completed"] },
          { owner: "view", width: 4, height: 4, copies: ["incoming", "outgoing", "completed"] },
        ],
      },
    });
    assert.ok(!result.success);
    assert.deepEqual(result.errors.map((error) => error.path), [
      "$input.residency.renderTargets[1].owner",
      "$input.residency.displayCompositors[1].owner",
    ]);
    assert.deepEqual(
      result.value.map((cost) => [cost.variant, cost.bytes, cost.allocations]),
      [
        ["display-compositor:view:completed", null, null],
        ["display-compositor:view:incoming", null, null],
        ["render-target:map", null, null],
      ],
    );
  });
});
