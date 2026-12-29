import type { IAutoMovieModel, IAutoMovieSurfaceGraphic } from "@automovie/interface";
import { AutoMovieRenderFilm, AutoMovieRenderPreparedModel, AutoMovieRenderSurfaceGraphic } from "@automovie/render";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import type { InlineConfig } from "vite";
import { test } from "vitest";

import { AutoMovieHostInspect } from "../../inspect/AutoMovieHostInspect";

test("serves production footage to the public Render loader over loopback HTTP", async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "automovie-footage-"));
  const clip = "take #1 & 2.ppm";
  const still = "still.ppm";
  const frame = (rgb: number[]): Buffer =>
    Buffer.concat([Buffer.from("P6\n1 1\n255\n"), Buffer.from(rgb)]);
  const first = frame([10, 20, 30]);
  const second = frame([90, 0, 255]);
  try {
    fs.writeFileSync(path.join(root, clip), Buffer.concat([first, second]));
    fs.writeFileSync(path.join(root, still), first);
    fs.writeFileSync(path.join(root, "subjects.js"), "export function subjects() { return []; }");
    const vite = await import("vite");
    const page = await AutoMovieHostInspect.servePage({
      root, module: "subjects.js", port: null, props: null,
      vite: {
        loadConfigFromFile: vite.loadConfigFromFile,
        createServer: (config: InlineConfig) => vite.createServer({
          ...config,
          optimizeDeps: { noDiscovery: true },
          server: { ...config.server, watch: null, hmr: false },
        }),
      },
    });
    try {
      const route = (asset: string): URL =>
        new URL(`/__automovie/footage?asset=${encodeURIComponent(asset)}`, page.url);
      const headers = { "Sec-Fetch-Site": "same-origin" };
      const assets: string[] = [];
      await loadScreen(clip, still, async (asset) => {
        assets.push(asset);
        const response = await fetch(route(asset), { headers });
        assert.equal(response.status, 200);
        assert.equal(response.headers.get("cache-control"), "no-store");
        return new Uint8Array(await response.arrayBuffer());
      });
      assert.deepEqual(assets, [clip, still]);
      assert.equal((await fetch(route(clip))).status, 403);
      for (const [asset, status] of [["../outside.ppm", 403], ["subjects.js", 403], ["missing.ppm", 404]] as const)
        assert.equal((await fetch(route(asset), { headers })).status, status);
    } finally {
      await page.close();
    }
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

async function loadScreen(
  clip: string,
  still: string,
  readFootageAsset: (asset: string) => Promise<Uint8Array>,
): Promise<void> {
  const frame = {
    translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };
  const model: IAutoMovieModel = {
    id: "panel", name: null, origin: "generated", parts: [], body: null,
    materials: [], asset: null,
    affordances: [{ id: "screen", frame, extent: null, width: 2, depth: 1 }],
  };
  const layer = {
    kind: "footage", y: 0, width: 0.5, height: 1, fps: 1, trimStart: 0, afterEnd: "hold",
  } as const;
  const graphic: IAutoMovieSurfaceGraphic = {
    emission: { kind: "emissive", luminance: 100 },
    background: { r: 0, g: 0, b: 0, a: null, hex: null },
    layers: [
      { ...layer, x: 0, source: { type: "decoded", asset: clip } },
      { ...layer, x: 0.5, source: { type: "sequence", frames: ["unused.ppm", still] } },
    ],
  };
  const target = { node: "display", surface: "screen" };
  const film = await AutoMovieRenderFilm.empty({ durationSeconds: 2, fps: 1 }).create();
  const template = AutoMovieRenderPreparedModel.prepare(model);
  const instance = template.instantiate();
  film.scene.add(instance.model.object);
  try {
    const prepared = await AutoMovieRenderSurfaceGraphic.prepare({
      shot: { id: "show", surfaceGraphics: [{ ...target, keys: [{ time: 0, graphic }] }] },
      scene: { nodes: [{ id: target.node, model: model.id, transform: frame, motion: null, pose: null }] },
      models: [model],
      readFootageAsset,
      resolveNode: () => instance.model,
    });
    assert.ok(prepared.success);
    try {
      prepared.value.apply({
        shotId: "show", shotSecond: 1, surfaceGraphics: [{ ...target, key: 0, graphic }],
      });
      await prepared.value.ready!();
      prepared.value.renderFeeds({
        getRenderTarget: () => null,
        setRenderTarget: () => assert.fail("footage needs no render target"),
        render: () => assert.fail("footage needs no camera pass"),
        toneMapping: 0, toneMappingExposure: 1, autoClear: true,
        shadowMap: { autoUpdate: false },
      }, film.scene, () => undefined);
      const pixels: Uint8Array[] = [];
      film.scene.traverseVisible((node) => {
        if (!("material" in node)) return;
        const material = node.material as {
          map?: { isDataTexture?: boolean; image: { data: Uint8Array } } | null;
        };
        if (material.map?.isDataTexture) pixels.push(material.map.image.data);
      });
      assert.deepEqual(pixels, [Uint8Array.of(90, 0, 255, 255), Uint8Array.of(10, 20, 30, 255)]);
    } finally {
      prepared.value.dispose();
    }
  } finally {
    instance.dispose();
    template.dispose();
    film.dispose();
  }
}
