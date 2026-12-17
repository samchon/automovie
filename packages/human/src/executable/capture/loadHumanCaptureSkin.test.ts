import type { IAutoMovieHumanPreparedSkin } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createHumanSkinTubeFace } from "../../internal/test/skin-rig/createHumanSkinTubeFace";
import { createHumanSkinTubeFrames } from "../../internal/test/skin-rig/createHumanSkinTubeFrames";
import { createHumanSkinTubeMesh } from "../../internal/test/skin-rig/createHumanSkinTubeMesh";
import { createSyntheticHumanConstructionParams } from "../../internal/test/skin-rig/createSyntheticHumanConstructionParams";
import { AutoMovieHumanPreparedSkin as Skin } from "../../skeleton/skin/AutoMovieHumanPreparedSkin";
import type { IHumanCaptureSkinFallback } from "./IHumanCaptureSkinFallback";
import type { IHumanCaptureSkinHost } from "./IHumanCaptureSkinHost";
import { loadHumanCaptureSkin } from "./loadHumanCaptureSkin";

describe("loadHumanCaptureSkin", (): void => {
  const spec: Skin.IPrepareSpec = {
    revision: "synthetic-tube",
    specimenDigest: "sha256:" + "1".repeat(64),
    chord: 1,
    piecesChord: 1,
    construction: createSyntheticHumanConstructionParams(),
  };
  const identity: string = Skin.specIdentity(spec);
  const face: ReturnType<typeof createHumanSkinTubeFace> =
    createHumanSkinTubeFace();
  const options: Skin.IPrepareOptions = {
    ...face,
    revision: spec.revision,
    diagnostics: [
      {
        node: "tube.body",
        contract: "synthetic",
        detail: "diagnostic retained across cache loads",
      },
    ],
    pieceDiagnostics: {
      "mouth.tongue": ["piece diagnostic retained across cache loads"],
    },
  };
  const prepared: IAutoMovieHumanPreparedSkin = Skin.prepare(
    createHumanSkinTubeMesh(),
    createHumanSkinTubeFrames(),
    options,
  );
  const archive: Uint8Array<ArrayBuffer> = Skin.encode(
    prepared,
    identity,
    64 * 1024 * 1024,
  );

  /** Serve one browser transport without changing other capture sessions. */
  async function withHost(
    handle: IHumanCaptureSkinHost["fetch"],
    run: (logs: string[], host: IHumanCaptureSkinHost) => Promise<void>,
  ): Promise<void> {
    const logs: string[] = [];
    await run(logs, {
      location: { hostname: "127.0.0.1" },
      fetch: handle,
      console: { info(message: string): void { logs.push(message); } },
    });
  }

  function cacheReport(logs: readonly string[]): Record<string, unknown> {
    const line: string | undefined = logs.find((entry: string): boolean =>
      entry.startsWith("human.skin.cache "),
    );
    assert.ok(line !== undefined);
    return JSON.parse(line.slice("human.skin.cache ".length)) as Record<
      string,
      unknown
    >;
  }

  test("returns a warm archive hit with zero realization or preparation and exact mouth provenance", async (): Promise<void> => {
    let fallbackCalls: number = 0;
    await withHost(
      async (url: string): Promise<Response> => {
        assert.equal(
          url,
          `/__automovie/human-skin/v${Skin.version}/${identity.slice(7)}`,
        );
        return new Response(archive, {
          status: 200,
          headers: {
            "Content-Type": "application/octet-stream",
            "Content-Length": String(archive.byteLength),
          },
        });
      },
      async (logs: string[], host: IHumanCaptureSkinHost): Promise<void> => {
        const loaded: IAutoMovieHumanPreparedSkin = await loadHumanCaptureSkin(
          spec,
          {
            entry: "src/internal/test/skin-rig/prepareHumanSkinTubeArchive.ts",
            fallback: (): never => {
              ++fallbackCalls;
              throw new Error("warm hit must not call fallback");
            },
          },
          host,
        );
        assert.equal(fallbackCalls, 0);
        assert.deepEqual(loaded.mouth, prepared.mouth);
        assert.deepEqual(
          loaded.constructionDiagnostics,
          prepared.constructionDiagnostics,
        );
        assert.deepEqual(loaded.pieceDiagnostics, prepared.pieceDiagnostics);
        const report: Record<string, unknown> = cacheReport(logs);
        assert.equal(report.status, "hit");
        assert.equal(report.realizeCalls, 0);
        assert.equal(report.prepareCalls, 0);
      },
    );
  });

  test("uses host preparation on miss without realizing in the page", async (): Promise<void> => {
    let stored: Uint8Array<ArrayBuffer> | null = null;
    let fallbackCalls: number = 0;
    await withHost(
      async (url: string, init?: RequestInit): Promise<Response> => {
        if (url === "/__automovie/human-skin/prepare" && init?.method === "POST") {
          stored = archive;
          return new Response(
            JSON.stringify({
              identity,
              bytes: archive.byteLength,
              source: "prepared",
            }),
            { status: 200, headers: { "Content-Type": "application/json" } },
          );
        }
        if (stored === null) return new Response(null, { status: 204 });
        return new Response(stored, {
          status: 200,
          headers: {
            "Content-Type": "application/octet-stream",
            "Content-Length": String(stored.byteLength),
          },
        });
      },
      async (logs: string[], host: IHumanCaptureSkinHost): Promise<void> => {
        const loaded: IAutoMovieHumanPreparedSkin = await loadHumanCaptureSkin(
          spec,
          {
            entry: "src/internal/test/skin-rig/prepareHumanSkinTubeArchive.ts",
            fallback: (): never => {
              ++fallbackCalls;
              throw new Error("host-prepared miss must not call fallback");
            },
          },
          host,
        );
        assert.equal(fallbackCalls, 0);
        assert.deepEqual(loaded.mouth, prepared.mouth);
        const report: Record<string, unknown> = cacheReport(logs);
        assert.equal(report.status, "prepared: host");
        assert.equal(report.realizeCalls, 0);
        assert.equal(report.prepareCalls, 0);
      },
    );
  });

  test("keeps fallback and uploaded skins keyed to the request across A-B-A edits", async (): Promise<void> => {
    const initial: number = spec.construction.sampling.layerMm;
    let current: number = initial;
    let reads: number = 0;
    const input: Skin.IPrepareSpec = {
      ...spec,
      construction: {
        ...spec.construction,
        sampling: {
          ...spec.construction.sampling,
          get layerMm(): number {
            ++reads;
            return current;
          },
        },
      },
    };
    const stored: Map<string, Blob> = new Map();
    const posted: number[] = [];
    const realized: number[] = [];
    await withHost(
      async (url: string, init?: RequestInit): Promise<Response> => {
        if (init?.method === "POST") {
          const request: { spec: Skin.IPrepareSpec } = JSON.parse(String(init.body));
          posted.push(request.spec.construction.sampling.layerMm);
          return new Response(null, { status: 503 });
        }
        if (init?.method === "PUT" && init.body instanceof Blob) {
          stored.set(url, init.body);
          return new Response(null, { status: 204 });
        }
        const hit: Blob | undefined = stored.get(url);
        ++current;
        return hit === undefined
          ? new Response(null, { status: 204 })
          : new Response(hit, {
              headers: {
                "Content-Type": "application/octet-stream",
                "Content-Length": String(hit.size),
              },
            });
      },
      async (_logs: string[], host: IHumanCaptureSkinHost): Promise<void> => {
        for (const layer of [initial, initial + 1, initial]) {
          current = layer;
          const skin: IAutoMovieHumanPreparedSkin = await loadHumanCaptureSkin(input, {
            entry: "synthetic",
            fallback: (captured: Skin.IPrepareSpec): IHumanCaptureSkinFallback => {
              const value: number = captured.construction.sampling.layerMm;
              realized.push(value);
              return {
                mesh: createHumanSkinTubeMesh(),
                frames: createHumanSkinTubeFrames(),
                options: { ...options, skeletonId: String(value) },
              };
            },
          }, host);
          assert.equal(skin.skeleton.id, String(layer));
        }
      },
    );
    assert.deepEqual(posted, [initial, initial + 1]);
    assert.deepEqual(realized, posted);
    assert.equal(stored.size, 2);
    assert.equal(reads, 3);
  });

  const damaged: Uint8Array<ArrayBuffer> = archive.slice();
  damaged[damaged.length - 1] = damaged[damaged.length - 1]! ^ 1;
  const reduced: Skin.IPrepareSpec = {
    ...spec,
    grid: { trunk: { phases: 12, stationChord: 2 } },
    eyeGrid: { "eye.globe": { phases: 12, stationChord: 2 } },
    mouthLod: { chord: 2, collarColumns: 12, collarRows: 2 },
  };
  const other: string = Skin.specIdentity(reduced);
  const coarse: Uint8Array<ArrayBuffer> = Skin.encode(prepared, other, 64 * 1024 * 1024);
  test.each([
    ["damaged payload", damaged],
    ["valid archive keyed to reduced grids", coarse],
  ])("replaces a %s before drawing", async (_name: string, invalid: Uint8Array<ArrayBuffer>): Promise<void> => {
    assert.notEqual(other, identity);
    let current: Uint8Array<ArrayBuffer> = invalid;
    let sawReplace: boolean = false;
    await withHost(
      async (url: string, init?: RequestInit): Promise<Response> => {
        if (url === "/__automovie/human-skin/prepare" && init?.method === "POST") {
          const parsed: Record<string, unknown> = JSON.parse(
            String(init.body),
          ) as Record<string, unknown>;
          assert.equal(parsed.identity, identity);
          assert.deepEqual(parsed.spec, JSON.parse(JSON.stringify(spec)));
          sawReplace = parsed.replace === true;
          current = archive;
          return new Response(
            JSON.stringify({
              identity,
              bytes: archive.byteLength,
              source: "prepared",
            }),
            { status: 200, headers: { "Content-Type": "application/json" } },
          );
        }
        return new Response(current, {
          status: 200,
          headers: {
            "Content-Type": "application/octet-stream",
            "Content-Length": String(current.byteLength),
          },
        });
      },
      async (logs: string[], host: IHumanCaptureSkinHost): Promise<void> => {
        await loadHumanCaptureSkin(spec, {
          entry: "src/internal/test/skin-rig/prepareHumanSkinTubeArchive.ts",
          inspect: (): never => { throw new Error("archives carry no live observation"); },
          fallback: (): never => {
            throw new Error("host replace must recover without in-page fallback");
          },
        }, host);
        assert.equal(sawReplace, true);
        const report: Record<string, unknown> = cacheReport(logs);
        assert.equal(report.status, "prepared: host");
        assert.equal(report.realizeCalls, 0);
      },
    );
  });
});
