import type { IAutoMovieHumanPreparedSkin } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createHumanSkinTubeFace } from "../../internal/test/skin-rig/createHumanSkinTubeFace";
import { createHumanSkinTubeFrames } from "../../internal/test/skin-rig/createHumanSkinTubeFrames";
import { createHumanSkinTubeMesh } from "../../internal/test/skin-rig/createHumanSkinTubeMesh";
import { createSyntheticHumanConstructionParams } from "../../internal/test/skin-rig/createSyntheticHumanConstructionParams";
import { AutoMovieHumanPreparedSkin as Skin } from "../../skeleton/skin/AutoMovieHumanPreparedSkin";
import { loadHumanCaptureSkin } from "./loadHumanCaptureSkin";

describe("loadHumanCaptureSkin", (): void => {
  const spec: Skin.IPrepareSpec = {
    revision: "synthetic-tube",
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

  /** Temporarily stub `location`, `fetch` and `console.info` for one browser-host check. */
  async function withHost(
    handle: (input: string, init?: RequestInit) => Promise<Response>,
    run: (logs: string[]) => Promise<void>,
  ): Promise<void> {
    const previousLocation: PropertyDescriptor | undefined =
      Object.getOwnPropertyDescriptor(globalThis, "location");
    const previousFetch: typeof globalThis.fetch = globalThis.fetch;
    const previousInfo: typeof console.info = console.info;
    const logs: string[] = [];
    Object.defineProperty(globalThis, "location", {
      value: { hostname: "127.0.0.1" },
      configurable: true,
    });
    globalThis.fetch = ((
      input: string | URL | Request,
      init?: RequestInit,
    ): Promise<Response> =>
      handle(typeof input === "string" ? input : String(input), init)) as typeof globalThis.fetch;
    console.info = (message?: unknown): void => {
      logs.push(String(message));
    };
    try {
      await run(logs);
    } finally {
      globalThis.fetch = previousFetch;
      console.info = previousInfo;
      if (previousLocation === undefined)
        Reflect.deleteProperty(globalThis, "location");
      else Object.defineProperty(globalThis, "location", previousLocation);
    }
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
      async (logs: string[]): Promise<void> => {
        const loaded: IAutoMovieHumanPreparedSkin = await loadHumanCaptureSkin(
          spec,
          {
            entry: "src/internal/test/skin-rig/prepareHumanSkinTubeArchive.ts",
            fallback: () => {
              ++fallbackCalls;
              throw new Error("warm hit must not call fallback");
            },
          },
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
      async (logs: string[]): Promise<void> => {
        const loaded: IAutoMovieHumanPreparedSkin = await loadHumanCaptureSkin(
          spec,
          {
            entry: "src/internal/test/skin-rig/prepareHumanSkinTubeArchive.ts",
            fallback: () => {
              ++fallbackCalls;
              throw new Error("host-prepared miss must not call fallback");
            },
          },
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

  test("requests host replacement when a cached archive fails integrity", async (): Promise<void> => {
    const damaged: Uint8Array<ArrayBuffer> = new Uint8Array(archive.slice());
    damaged[damaged.length - 1] = damaged[damaged.length - 1]! ^ 1;
    let current: Uint8Array<ArrayBuffer> = damaged;
    let sawReplace: boolean = false;
    await withHost(
      async (url: string, init?: RequestInit): Promise<Response> => {
        if (url === "/__automovie/human-skin/prepare" && init?.method === "POST") {
          const parsed: Record<string, unknown> = JSON.parse(
            String(init.body),
          ) as Record<string, unknown>;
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
      async (logs: string[]): Promise<void> => {
        await loadHumanCaptureSkin(spec, {
          entry: "src/internal/test/skin-rig/prepareHumanSkinTubeArchive.ts",
          fallback: () => {
            throw new Error("host replace must recover without in-page fallback");
          },
        });
        assert.equal(sawReplace, true);
        const report: Record<string, unknown> = cacheReport(logs);
        assert.equal(report.status, "prepared: host");
        assert.equal(report.realizeCalls, 0);
      },
    );
  });
});
