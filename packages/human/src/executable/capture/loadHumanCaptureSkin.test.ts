import { AutoMovieGeometryArrayArchiveOperations } from "@automovie/geometry";
import type { IAutoMovieHumanPreparedSkin, IAutoMoviePreparationHost } from "@automovie/interface";
import assert from "node:assert/strict";
import { inflateRawSync } from "node:zlib";
import { describe, test } from "vitest";

import { skinArchiveMetadata } from "../../internal/skin-rig/archive/skinArchiveMetadata";
import { createHumanTubeConstruction } from "../../internal/test/skin-rig/createHumanTubeConstruction";
import { createHumanParameterExample } from "../../internal/test/people/createHumanParameterExample";
import { AutoMovieHumanPreparedSkin } from "../../skeleton/skin/AutoMovieHumanPreparedSkin";
import type { IHumanCaptureSkinHost } from "./IHumanCaptureSkinHost";
import { loadHumanCaptureSkin } from "./loadHumanCaptureSkin";

describe("loadHumanCaptureSkin", (): void => {
  const spec: AutoMovieHumanPreparedSkin.IPrepareSpec = {
    revision: "synthetic-tube",
    parameters: createHumanParameterExample(),
    accuracy: 1,
  };
  const identity: string = AutoMovieHumanPreparedSkin.specIdentity(spec);
  test("a transport or stage failure never requests an archive replacement", async () => {
    for (const mode of ["offline", "type", "short", "long", "lookup"] as const) {
      let requests = 0;
      let cancelled = 0;
      const response = new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(Uint8Array.of(1, 2));
          if (mode === "short") controller.close();
        },
        cancel() { ++cancelled; },
      });
      await assert.rejects(loadHumanCaptureSkin(spec, { entry: "synthetic" }, {
        location: { hostname: "127.0.0.1" },
        __automovieMotionProgress(event) {
          if (mode === "lookup" && event.type === "stage" && event.stage === "lookup") throw new Error("lookup");
        },
        async fetch() {
          ++requests;
          if (mode === "offline") throw new Error("offline");
          return new Response(response, { headers: {
            "Content-Type": mode === "type" ? "text/plain" : "application/octet-stream",
            "Content-Length": mode === "short" ? "3" : "1",
          } });
        },
      }), /offline|lookup|download/);
      assert.equal(requests, mode === "lookup" ? 0 : 1);
      assert.equal(cancelled, mode === "type" || mode === "long" ? 1 : 0);
    }
  });

  test("a JSON refusal or foreign identity cannot reopen an older archive", async () => {
    for (const message of [
      { identity, source: "prepared", success: false },
      { identity: "other", source: "hit" },
      { identity, source: "unknown" },
    ]) {
      const methods: string[] = [];
      await withHost(async (_, init) => {
        methods.push(init?.method ?? "GET");
        if (init?.method !== "POST") return new Response(null, { status: 204 });
        return Response.json(message);
      }, async (stages, host) => {
        await assert.rejects(loadHumanCaptureSkin(spec, { entry: "synthetic" }, host), /Invalid preparation result/);
        assert.deepEqual(stages, ["hash", "lookup", "prepare-host"]);
        assert.deepEqual(methods, ["GET", "POST"]);
      });
    }
  });
  let saved: { prepared: IAutoMovieHumanPreparedSkin; archive: Uint8Array<ArrayBuffer> } | undefined;
  function sample(): NonNullable<typeof saved> {
    if (saved) return saved;
    const prepared: IAutoMovieHumanPreparedSkin = AutoMovieHumanPreparedSkin.prepare(createHumanTubeConstruction(1, {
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
    }));
    const archive: Uint8Array<ArrayBuffer> = AutoMovieHumanPreparedSkin.encode(
      prepared,
      identity,
      64 * 1024 * 1024,
    );
    return saved = { prepared, archive };
  }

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
    const { prepared, archive } = sample();
    await withHost(
      async (url: string): Promise<Response> => {
        assert.equal(
          url,
          `/__automovie/archive/skin/${identity.slice(7)}`,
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
            entry: "src/internal/test/skin-rig/archiveHumanTube.ts",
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
    const { prepared, archive } = sample();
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
            entry: "src/internal/test/skin-rig/archiveHumanTube.ts",
          },
          host,
        );
        assert.deepEqual(loaded.mouth, prepared.mouth);
        assert.deepEqual(stages, ["hash", "lookup", "prepare-host", "decode", "prepared: host"]);
      },
    );
  });

  test("reports only the pending preparation's completed stages before its archive arrives", async (): Promise<void> => {
    const { prepared, archive } = sample();
    let requested: boolean = false;
    const invocation: string = "first";
    const type: string = "application/json-seq";
    let seen: readonly string[] = [];
    const encode: TextEncoder = new TextEncoder();
    await withHost(
      async (_url: string, init?: RequestInit): Promise<Response> => {
        if (init?.method !== "POST")
          return requested
            ? new Response(archive, {
                headers: {
                  "Content-Type": "application/octet-stream",
                  "Content-Length": String(archive.byteLength),
                },
              })
            : new Response(null, { status: 204 });
        requested = true;
        const surface: Uint8Array<ArrayBuffer> = encode.encode(
          '\x1e{"type":"stage","invocation":"first","stage":"surface"}\n',
        );
        const ready: string = JSON.stringify({
          type: "result", invocation, success: true, identity, source: "prepared",
        });
        let started: boolean = false;
        const stream: ReadableStream<Uint8Array> = new ReadableStream<Uint8Array>({
          pull(controller: ReadableStreamDefaultController<Uint8Array>): void {
            if (!started) {
              started = true;
              controller.enqueue(surface.subarray(0, 3));
              controller.enqueue(surface.subarray(3));
              return;
            }
            assert.equal(seen.at(-1), "surface");
            controller.enqueue(encode.encode(
              '\x1e{"type":"stage","invocation":"first","stage":"bind.eyes"}\n' +
              "\x1e" + ready + "\n",
            ));
            controller.close();
          },
        }, { highWaterMark: 0 });
        return new Response(stream, { headers: {
          "Content-Type": type,
          "X-AutoMovie-Invocation": invocation,
        } });
      },
      async (stages: string[], host: IHumanCaptureSkinHost): Promise<void> => {
        seen = stages;
        const loaded: IAutoMovieHumanPreparedSkin = await loadHumanCaptureSkin(
          spec, { entry: "synthetic" }, host,
        );
        assert.deepEqual(stages, [
          "hash", "lookup", "prepare-host", "surface", "bind.eyes", "decode", "prepared: host",
        ]);
        assert.deepEqual(loaded.mouth, prepared.mouth);
      },
    );
  });

  test.each([
    ["foreign", '\x1e{"type":"stage","invocation":"other","stage":"surface"}\n', /invocation/u],
    ["truncated", '\x1e{"type":"stage","invocation":"current","stage":"surface"}', /incomplete/u],
    ["missing result", "", /incomplete/u],
    ["late", '\x1e{"type":"result","invocation":"current","success":true,"source":"prepared","identity":"' +
      identity + '"}\n\x1e{"type":"stage","invocation":"current","stage":"late"}\n', /after the result/u],
    ["failure", '\x1e{"type":"result","invocation":"current","success":false,"status":500,"stage":"bind","error":"missing joint"}\n', /HTTP 500, its bind failed: missing joint/u],
  ] as const)("rejects %s preparation reports before any download", async (_name: string, wire: string, failure: RegExp): Promise<void> => {
    let downloads: number = 0;
    await withHost(
      async (_url: string, init?: RequestInit): Promise<Response> => {
        if (init?.method !== "POST") {
          ++downloads;
          return new Response(null, { status: 204 });
        }
        return new Response(wire, { headers: {
          "Content-Type": "application/json-seq",
          "X-AutoMovie-Invocation": "current",
        } });
      },
      async (stages: string[], host: IHumanCaptureSkinHost): Promise<void> => {
        await assert.rejects(loadHumanCaptureSkin(spec, { entry: "synthetic" }, host), failure);
        assert.deepEqual(stages, ["hash", "lookup", "prepare-host"]);
        assert.equal(downloads, 1);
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

  const other: string = AutoMovieHumanPreparedSkin.specIdentity({ ...spec, accuracy: 2 });
  test.each([
    "damaged payload",
    "valid archive keyed to a coarser chord",
    "skin saved before original station spans were recorded",
  ])("replaces a %s before drawing", async (problem): Promise<void> => {
    const { prepared, archive } = sample();
    assert.notEqual(other, identity);
    const maximumBytes: number = 64 * 1024 * 1024;
    let current: Uint8Array<ArrayBuffer>;
    if (problem === "damaged payload") {
      current = archive.slice();
      current[current.length - 1] = current[current.length - 1]! ^ 1;
    } else if (problem === "valid archive keyed to a coarser chord")
      current = AutoMovieHumanPreparedSkin.encode(prepared, other, maximumBytes);
    else {
      const metadata = skinArchiveMetadata(identity);
      const { stationSpans, ...document } = AutoMovieGeometryArrayArchiveOperations.readArrayArchive({
        bytes: archive, metadata, maximumArrayBytes: maximumBytes,
        inflate: (array) => inflateRawSync(array),
      }).document as Record<string, unknown>;
      assert.ok(stationSpans instanceof Float64Array);
      current = AutoMovieGeometryArrayArchiveOperations.writeArrayArchive({ document, metadata, maximumBytes });
      assert.throws(() => AutoMovieHumanPreparedSkin.decode(current, identity, maximumBytes), /station spans/u);
    }
    let replacements: number = 0;
    await withHost(
      async (url: string, init?: RequestInit): Promise<Response> => {
        if (url === "/__automovie/archive/skin/prepare" && init?.method === "POST") {
          const parsed: Record<string, unknown> = JSON.parse(
            String(init.body),
          ) as Record<string, unknown>;
          assert.equal(parsed.identity, identity);
          assert.deepEqual(parsed.spec, JSON.parse(JSON.stringify(spec)));
          assert.equal(parsed.replace, true);
          ++replacements;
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
          entry: "src/internal/test/skin-rig/archiveHumanTube.ts",
        }, host);
        assert.equal(replacements, 1);
        assert.deepEqual(stages, ["hash", "lookup", "decode", "prepare-host", "decode", "prepared: host"]);
      },
    );
  });
});
