import type { IAutoMovieHumanPreparedSkin, IAutoMoviePreparationHost } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createHumanSkinTubeFace } from "../../internal/test/skin-rig/createHumanSkinTubeFace";
import { createHumanSkinTubeFrames } from "../../internal/test/skin-rig/createHumanSkinTubeFrames";
import { createHumanSkinTubeMesh } from "../../internal/test/skin-rig/createHumanSkinTubeMesh";
import { createHumanParameterExample } from "../../internal/test/people/createHumanParameterExample";
import { AutoMovieHumanPreparedSkin as Skin } from "../../skeleton/skin/AutoMovieHumanPreparedSkin";
import type { IHumanCaptureSkinHost } from "./IHumanCaptureSkinHost";
import { loadHumanCaptureSkin } from "./loadHumanCaptureSkin";

describe("loadHumanCaptureSkin", (): void => {
  const spec: Skin.IPrepareSpec = {
    revision: "synthetic-tube",
    parameters: createHumanParameterExample(),
    piecesChord: 1,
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
    run: (stages: string[], host: IHumanCaptureSkinHost) => Promise<void>,
  ): Promise<void> {
    const stages: string[] = [];
    await run(stages, {
      location: { hostname: "127.0.0.1" },
      fetch: handle,
      __automovieMotionProgress(event: IAutoMoviePreparationHost.IEvent): void {
        assert.ok(event.type === "stage");
        assert.equal(event.producer, "human.skin");
        assert.equal(event.subject, spec.revision);
        stages.push(event.stage);
      },
    });
  }

  test("returns a warm archive hit with zero realization or preparation and exact mouth provenance", async (): Promise<void> => {
    await withHost(
      async (url: string): Promise<Response> => {
        assert.equal(
          url,
          `/__automovie/archive/skin/v${Skin.version}/${identity.slice(7)}`,
        );
        return new Response(archive, {
          status: 200,
          headers: {
            "Content-Type": "application/octet-stream",
            "Content-Length": String(archive.byteLength),
          },
        });
      },
      async (stages: string[], host: IHumanCaptureSkinHost): Promise<void> => {
        const loaded: IAutoMovieHumanPreparedSkin = await loadHumanCaptureSkin(
          spec,
          {
            entry: "src/internal/test/skin-rig/prepareHumanSkinTubeArchive.ts",
          },
          host,
        );
        assert.deepEqual(loaded.mouth, prepared.mouth);
        assert.deepEqual(
          loaded.constructionDiagnostics,
          prepared.constructionDiagnostics,
        );
        assert.deepEqual(loaded.pieceDiagnostics, prepared.pieceDiagnostics);
        assert.deepEqual(stages, ["hash", "lookup", "decode", "hit"]);
      },
    );
  });

  test("uses host preparation on miss without realizing in the page", async (): Promise<void> => {
    let stored: Uint8Array<ArrayBuffer> | null = null;
    await withHost(
      async (url: string, init?: RequestInit): Promise<Response> => {
        if (url === "/__automovie/archive/skin/prepare" && init?.method === "POST") {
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
      async (stages: string[], host: IHumanCaptureSkinHost): Promise<void> => {
        const loaded: IAutoMovieHumanPreparedSkin = await loadHumanCaptureSkin(
          spec,
          {
            entry: "src/internal/test/skin-rig/prepareHumanSkinTubeArchive.ts",
          },
          host,
        );
        assert.deepEqual(loaded.mouth, prepared.mouth);
        assert.deepEqual(stages, ["hash", "lookup", "prepare-host", "decode", "prepared: host"]);
      },
    );
  });

  test("reports a missing or failed host preparation without building in the page", async (): Promise<void> => {
    await withHost(
      async (_url: string, init?: RequestInit): Promise<Response> => {
        if (init?.method === "POST") return new Response(null, { status: 503 });
        return new Response(null, { status: 204 });
      },
      async (stages: string[], host: IHumanCaptureSkinHost): Promise<void> => {
        await assert.rejects(
          loadHumanCaptureSkin(spec, { entry: "synthetic" }, host),
          /host refused: HTTP 503/,
        );
        assert.deepEqual(stages, ["hash", "lookup", "prepare-host"]);
      },
    );
  });

  test("states the subject, the failed stage and the message of the host", async (): Promise<void> => {
    await withHost(
      async (_url: string, init?: RequestInit): Promise<Response> => {
        if (init?.method !== "POST") return new Response(null, { status: 204 });
        const { subject } = JSON.parse(String(init.body)) as { subject: string };
        assert.equal(subject, spec.revision);
        return new Response(
          JSON.stringify({ subject, stage: "build", error: "No matching export" }),
          { status: 501, headers: { "Content-Type": "application/json" } },
        );
      },
      async (_stages: string[], host: IHumanCaptureSkinHost): Promise<void> => {
        await assert.rejects(
          loadHumanCaptureSkin(spec, { entry: "synthetic" }, host),
          (error: Error): boolean =>
            error.message.includes(`skin unavailable for ${spec.revision} `) &&
            error.message.endsWith("HTTP 501, its build failed: No matching export"),
        );
      },
    );
  });

  const damaged: Uint8Array<ArrayBuffer> = archive.slice();
  damaged[damaged.length - 1] = damaged[damaged.length - 1]! ^ 1;
  const reduced: Skin.IPrepareSpec = { ...spec, piecesChord: 2 };
  const other: string = Skin.specIdentity(reduced);
  const coarse: Uint8Array<ArrayBuffer> = Skin.encode(prepared, other, 64 * 1024 * 1024);
  test.each([
    ["damaged payload", damaged],
    ["valid archive keyed to a coarser chord", coarse],
  ])("replaces a %s before drawing", async (_name: string, invalid: Uint8Array<ArrayBuffer>): Promise<void> => {
    assert.notEqual(other, identity);
    let current: Uint8Array<ArrayBuffer> = invalid;
    let sawReplace: boolean = false;
    await withHost(
      async (url: string, init?: RequestInit): Promise<Response> => {
        if (url === "/__automovie/archive/skin/prepare" && init?.method === "POST") {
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
      async (stages: string[], host: IHumanCaptureSkinHost): Promise<void> => {
        await loadHumanCaptureSkin(spec, {
          entry: "src/internal/test/skin-rig/prepareHumanSkinTubeArchive.ts",
        }, host);
        assert.equal(sawReplace, true);
        assert.deepEqual(stages, ["hash", "lookup", "decode", "prepare-host", "decode", "prepared: host"]);
      },
    );
  });
});
