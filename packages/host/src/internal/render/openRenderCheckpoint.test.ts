import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieCompilerFilm,
  IAutoMovieDrawFlowCall,
  IAutoMovieDrawnPass,
  IAutoMovieRenderSpec,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import fsPromises, * as fs from "node:fs/promises";
import { syncBuiltinESMExports } from "node:module";
import * as path from "node:path";
import { describe, test, vi } from "vitest";

import type { AutoMovieHostRender } from "../../render/AutoMovieHostRender";
import { withTempRoot } from "../test/withTempRoot";
import { createRenderIdentityReader } from "./createRenderIdentityReader";
import { openRenderCheckpoint } from "./openRenderCheckpoint";

describe("openRenderCheckpoint", () => {
  // The profile only enters the checkpoint signature, so any fixed record serves.
  const profile = { target: "film" } as Omit<
    IAutoMovieRenderSpec,
    "frameFormat"
  >;

  test.each(["seek.ts", "shot.ts", "bodies.ts", "helper.ts", "material.json", "texture.png", "inspect.ts", "closure"])(
    "draws live for opaque %s even with identical Film dependencies",
    async (source) => {
      await withRoot(async (root) => {
        const read = createRenderIdentityReader({ root, env: {}, outputs: ["retained"] });
        const sessions = drawSession();
        const attempts: number[] = [];
        const ids: string[] = [];
        for (const value of [1, 2, 1]) {
          if (source !== "closure") await fs.writeFile(path.join(root, source), String(value));
          const snapshot = await read();
          ids.push(snapshot.identity);
          const schedule: IAutoMovieCompilerFilm.ISchedule = {
            rate: { numerator: 4, denominator: 1 }, terminal: 1,
            deliveredCut: [], transitionSpans: [], editorialMarkers: [],
            frames: [0, 1, 2, 3].map((index) => ({
              index, productionSecond: index / 4, live: null, shown: null,
              transition: null, entries: ["play"], sources: [],
            })),
            frameDependencies: [{
              startFrame: 0, endFrame: 4, complete: true,
              identity: "sha256:" + "a".repeat(64), files: [],
            }],
          };
          const fresh = (input: number): IAutoMovieDrawnPass[] => ["beauty", "depth"].map((pass) => ({
            pass,
            picture: {
              width: 2, height: 2,
              pixels: new Uint8ClampedArray(16).fill(source === "inspect.ts" ? 0 : input),
            },
            diagnostics: { scope: String(input), time: { filmTime: 0.5 }, findings: [], coverage: [] },
          }));
          const opened = await openRenderCheckpoint(
            { root, subject: null, props: null },
            { directory: path.join("retained", snapshot.identity.slice(0, 16)),
              identity: snapshot.identity, rendererIdentity: "unchanged" },
            profile,
            async () => {
              const session = await sessions.open();
              return {
                ...session,
                subject: { ...session.subject, schedule },
                async frame() {
                  const loaded = source === "closure" ? value : Number(
                    await fs.readFile(path.join(root, source), "utf8"),
                  );
                  attempts.push(loaded);
                  return fresh(loaded);
                },
              };
            },
            snapshot,
          );
          try {
            assert.deepEqual(await opened.session.frame(0.5, ["beauty", "depth"]), fresh(value));
            assert.deepEqual(opened.receipt.reusedFrames, []);
            assert.deepEqual(opened.receipt.retainedFrames, []);
            await opened.session.flow({ seconds: 0.5, next: 0.75, width: 2, height: 2 }, "flow");
          } finally {
            await opened.session.close();
          }
        }
        assert.equal(ids[0] === ids[1], source === "closure");
        assert.equal(ids[0], ids[2]);
        assert.deepEqual(attempts, [1, 2, 1]);
        assert.deepEqual(sessions.flows, [0.5, 0.5, 0.5]);
        assert.equal(sessions.closed, 3);
        assert.equal((await fs.readdir(root)).includes("retained"), false);
      });
    },
  );

  test.each(["detached", "edition", "dispose"])(
    "a %s replacement cannot publish private frames or release an active writer early",
    async (failure) => {
      await withRoot(async (root) => {
        const record = drawSession();
        const session = await record.open();
        const identity = "4".repeat(64);
        const directory = path.join(root, "retained");
        const checkpoint = { directory, identity, rendererIdentity: "fixture" };
        const props = { root, subject: null, props: null };
        let active = true;
        let current = true;
        const inputs = {
          identity, files: new Map<string, string>(), environment: "controlled",
          current: async () => current,
          mounted: {
            subject: createHash("sha256").update(AutoMovieCompiler.encode(session.subject)).digest("hex"),
            backend: session.backend, depth: false, active: () => active,
          },
        };
        const original = await openRenderCheckpoint(props, checkpoint, profile, async () => session, inputs);
        const prior = await original.session.frame(0, ["beauty"]);
        await original.session.close();
        const kept = await fs.readFile(path.join(directory, "frame-0.bin"));
        const manifest = await fs.readFile(path.join(directory, "manifest.bin"));
        const recovery = await fs.readFile(path.join(directory, "manifest.recovery"));
        let entered!: () => void;
        let release!: () => void;
        const started = new Promise<void>((resolve) => { entered = resolve; });
        const gate = new Promise<void>((resolve) => { release = resolve; });
        const replacement = await openRenderCheckpoint(props, checkpoint, profile, async () => {
          const live = await record.open();
          return {
            ...live,
            async frame(...args) {
              if (args[0] === 0.5) {
                entered();
                await gate;
              }
              return live.frame(...args);
            },
            async close() {
              await live.close();
              if (failure === "dispose") throw new Error("Failed disposal");
            },
          };
        }, inputs);
        assert.deepEqual(await replacement.session.frame(0, ["beauty"]), prior);
        await replacement.session.frame(0.25, ["beauty"]);
        const late = replacement.session.frame(0.5, ["beauty"], undefined, undefined, undefined,
          { pick: [{ u: 0.5, v: 0.5 }] });
        await started;
        const closing = replacement.session.close();
        assert.equal(replacement.session.close(), closing);
        await assert.rejects(replacement.session.frame(0, ["beauty"]), /closing/u);
        assert.equal(record.closed, 1);
        assert.ok((await fs.readdir(directory)).includes(".render-checkpoint"));
        assert.deepEqual(await fs.readFile(path.join(directory, "frame-0.bin")), kept);
        active = failure !== "detached";
        current = failure !== "edition";
        release();
        if (failure === "detached") await assert.rejects(late, /no longer mounted/u);
        else assert.equal((await late)[0]!.picture.pixels[0], 50);
        await assert.rejects(closing, failure === "dispose" ? /Failed disposal/u :
          failure === "edition" ? /inputs changed/u : /no longer mounted/u);
        assert.equal(record.closed, 2);
        assert.deepEqual((await fs.readdir(directory)).sort(),
          ["frame-0.bin", "manifest.bin", "manifest.recovery"]);
        assert.deepEqual(await fs.readFile(path.join(directory, "manifest.bin")), manifest);
        assert.deepEqual(await fs.readFile(path.join(directory, "manifest.recovery")), recovery);
        assert.deepEqual(await fs.readFile(path.join(directory, "frame-0.bin")), kept);
        active = current = true;
        const restored = await openRenderCheckpoint(props, checkpoint, profile, record.open, inputs);
        try {
          assert.deepEqual(await restored.session.frame(0, ["beauty"]), prior);
          assert.equal((await restored.session.frame(0.25, ["beauty"]))[0]!.picture.pixels[0], 25);
          assert.deepEqual(restored.receipt.reusedFrames, [0]);
        } finally {
          await restored.session.close();
        }
        assert.equal(record.closed, 3);
      });
    },
  );

  test("draws and replays the options and passes captured before an asynchronous callback", async () => {
    await withRoot(async (root) => {
      const session = drawSession();
      const opened = await open(root, "1", session.open);
      const passes = ["beauty"];
      const options = { settings: { depth: "relative" } };
      try {
        const pending = opened.session.frame(0.25, passes, undefined, undefined, undefined, options);
        options.settings.depth = "linear:2,30";
        passes[0] = "depth";
        assert.equal((await pending)[0]!.pass, "beauty");
        assert.deepEqual(session.options, [{ settings: { depth: "relative" } }]);
      } finally {
        await opened.session.close();
      }
      const retry = await open(root, "1", session.open);
      try {
        await retry.session.frame(0.25, ["beauty"], undefined, undefined, undefined, {
          settings: { depth: "relative" },
        });
        assert.deepEqual(retry.receipt.reusedFrames, [1]);
        assert.deepEqual(session.draws, [0.25]);
      } finally {
        await retry.session.close();
      }
    });
  });

  test("refuses the wrong bit depth even for a correctly named pass and raster", async () => {
    await withRoot(async (root) => {
      const opened = await open(root, "1", drawSession().open);
      try {
        await assert.rejects(
          opened.session.frame(0.25, ["beauty"], undefined, undefined, undefined, { deep: "pq" }),
          /unexpected passes or raster/,
        );
        assert.deepEqual(opened.receipt.retainedFrames, []);
      } finally {
        await opened.session.close();
      }
    });
  });

  test.each(["inspection", "background", "diagnostic pass", "options"])(
    "keys broad retries by %s without span keys",
    async (field) => {
      await withRoot(async (root) => {
        const first = await open(root, "1", drawSession().open);
        try {
          await first.session.frame(0.25, ["beauty"]);
        } finally {
          await first.session.close();
        }
        const second = drawSession();
        const retry = await open(root, "1", second.open);
        try {
          await retry.session.frame(
            0.25, ["beauty"],
            field === "inspection" ? "delivery" : undefined,
            field === "background" ? "transparent" : undefined,
            field === "diagnostic pass" ? "beauty" : undefined,
            field === "options" ? { settings: { depth: "relative" } } : undefined,
          );
          assert.deepEqual(second.draws, [0.25]);
          assert.deepEqual(retry.receipt.reusedFrames, []);
        } finally {
          await retry.session.close();
        }
      });
    },
  );

  test("inherits only the independent asset and measures flow across the edited endpoint", async () => {
    await withRoot(async (root) => {
      const read = createRenderIdentityReader({ root, env: {}, outputs: ["retained"] });
      const assets = ["first.bin", "second.bin"];
      await fs.writeFile(path.join(root, assets[0]!), Uint8Array.of(17));
      const sessions = drawSession();
      const draws: number[] = [];
      for (const value of [19, 23]) {
        await fs.writeFile(path.join(root, assets[1]!), Uint8Array.of(value));
        const snapshot = await read();
        const bytes = await Promise.all(assets.map((file) => fs.readFile(path.join(root, file))));
        const schedule: IAutoMovieCompilerFilm.ISchedule = {
          rate: { numerator: 4, denominator: 1 }, terminal: 0.5,
          deliveredCut: [], transitionSpans: [], editorialMarkers: [],
          frames: assets.map((file, index) => ({
            index, productionSecond: index / 4, live: null, shown: null,
            transition: null, entries: [file], sources: [],
          })),
          frameDependencies: assets.map((file, index) => ({
            startFrame: index, endFrame: index + 1, complete: true,
            identity: "sha256:" + createHash("sha256").update(file).digest("hex"), files: [file],
          })),
        };
        // A closed Host control. Its only variable inputs are these two
        // private buffers, each read at one frame by the fixed draw below.
        const opened = await openRenderCheckpoint(
          { root, subject: null, props: null },
          { directory: path.join("retained", snapshot.identity.slice(0, 16)),
            identity: snapshot.identity, rendererIdentity: "buffer-reader" },
          profile,
          async () => {
            const session = await sessions.open();
            return {
              ...session,
              subject: { ...session.subject, durationSeconds: 0.5, schedule },
              async frame(seconds) {
                const index = seconds * 4;
                draws.push(index);
                return [{ pass: "beauty", picture: {
                  width: 2, height: 2, pixels: new Uint8ClampedArray(16).fill(bytes[index]![0]!),
                } }];
              },
            };
          },
          { ...snapshot, environment: "private-buffers", projectedAssets: new Set(assets) },
        );
        try {
          const pictures = await Promise.all([0, 0.25].map((second) =>
            opened.session.frame(second, ["beauty"])));
          assert.deepEqual(pictures.map(([pass]) => pass!.picture.pixels), [
            new Uint8ClampedArray(16).fill(17), new Uint8ClampedArray(16).fill(value),
          ]);
          assert.deepEqual(opened.receipt.reusedFrames, value === 19 ? [] : [0]);
          assert.deepEqual(opened.receipt.retainedFrames, [0, 1]);
          for (const next of [0.125, 0.25]) {
            const flow = await opened.session.flow({ seconds: 0, next, width: 2, height: 2 }, "flow");
            assert.deepEqual(flow, new Float32Array(8).fill(next));
          }
        } finally {
          await opened.session.close();
        }
      }
      assert.deepEqual(draws, [0, 1, 1]);
      assert.deepEqual(sessions.flows, [0, 0, 0, 0]);
      assert.equal(sessions.closed, 2);
    });
  });

  test.each([8, 16])("Index checkpoint eviction and retain unaffected frames after edits (%i frames)", async (count) => {
    await withRoot(async (root) => {
      const read = createRenderIdentityReader({ root, env: {}, outputs: ["retained"] });
      const write = (file: string, text: string) => fs.writeFile(path.join(root, file), text);
      const indices = Array.from({ length: count }, (_, i) => i);
      const cut = count / 2;
      const left = indices.filter((index) => index <= cut);
      const digest = (text: string) => "sha256:" + createHash("sha256").update(text).digest("hex");
      await write("shot.ts", "A");
      await write("shared.png", "1");
      await write("notes", "first");

      async function check(expected: number[], file = "shared.png", tracked = true) {
        const snapshot = await read();
        const shot = await fs.readFile(path.join(root, "shot.ts"), "utf8");
        const shared = Number(await fs.readFile(path.join(root, "shared.png"), "utf8"));
        const draws: number[] = [];
        const opens = drawSession();
        const spans: IAutoMovieCompilerFilm.IFrameDependency[] = [
          { startFrame: 0, endFrame: cut - 1, complete: tracked, identity: digest(shot), files: [file] },
          { startFrame: cut - 1, endFrame: cut + 1, complete: tracked, identity: digest(shot + "B"), files: [file] },
          { startFrame: cut + 1, endFrame: count, complete: tracked, identity: digest("B"), files: [file] },
        ];
        const schedule: IAutoMovieCompilerFilm.ISchedule = {
          rate: { numerator: 4, denominator: 1 },
          deliveredCut: [], transitionSpans: [], editorialMarkers: [],
          terminal: count / 4,
          frames: indices.map((index) => ({
            index, productionSecond: index / 4, live: null, shown: null,
            transition: null, entries: ["play"], sources: [],
          })),
          frameDependencies: spans,
        };
        let reads = 0;
        class Assets extends Map<string, string> {
          public override get(name: string) {
            ++reads;
            return super.get(name);
          }
        }
        const opened = await openRenderCheckpoint(
          { root, subject: null, props: null } as AutoMovieHostRender.IRenderVideoInput,
          { directory: path.join("retained", snapshot.identity.slice(0, 16)),
            identity: snapshot.identity, rendererIdentity: "fixture" },
          profile,
          async () => {
            const session = await opens.open();
            return {
              ...session,
              subject: { ...session.subject, durationSeconds: count / 4, schedule },
              async frame(seconds) {
                const i = seconds * 4;
                draws.push(i);
                const code = (i < cut + 1 ? shot : "B").charCodeAt(0);
                return [{ pass: "beauty", picture: {
                  width: 2, height: 2,
                  pixels: new Uint8ClampedArray(16).fill(code + i + shared),
                } }];
              },
            };
          },
          {
            ...snapshot,
            // This in-memory renderer reads only the shot value, shared
            // pixels and build settings. No production module executes.
            environment: digest(JSON.stringify([...snapshot.files].filter(
              ([name]) => !["shot.ts", "shared.png", "notes"].includes(name),
            ))),
            files: new Assets([...snapshot.files].filter(([name]) => name !== "notes")),
            projectedAssets: new Set(["shot.ts", "shared.png"]),
          },
        );
        try {
          const actual = await Promise.all(indices.map((i) =>
            opened.session.frame(i / 4, ["beauty"])));
          assert.deepEqual(actual, indices.map((i) => [{
            pass: "beauty", picture: {
              width: 2, height: 2,
              pixels: new Uint8ClampedArray(16).fill(
                (left.includes(i) && shot === "A" ? 65 : 66) + shared + i,
              ),
            },
          }]));
          assert.deepEqual(draws, expected);
          assert.deepEqual(opened.receipt.reusedFrames, indices.filter((i) => !expected.includes(i)));
          assert.deepEqual(opened.receipt.retainedFrames, indices);
          assert.deepEqual(opened.receipt.redrawn, []);
          for (const i of [cut, cut + 1]) {
            const next = (i + 1) / 4;
            const values = await opened.session.flow({
              seconds: i / 4, next, width: 2, height: 2,
            }, "flow");
            assert.deepEqual(values, new Float32Array(8).fill(next));
          }
          assert.deepEqual(opens.flows, [cut, cut + 1]
            .filter((i) => expected.includes(i) || expected.includes(i + 1))
            .map((i) => i / 4));
          assert.ok(reads <= 1);
          return opens.opens;
        } finally {
          await opened.session.close();
        }
      }
      await check(indices);
      await write("notes", "second");
      await check([]);
      assert.equal(await check([]), 0);
      await write("shot.ts", "B");
      await check(left);
      await write("shared.png", "2");
      await check(indices);
      await write("vite.config.ts", "export default {}");
      await check(indices);
      await write("notes", "third");
      await check(indices, "../shared.png");
      await write("notes", "fourth");
      await check(indices, "missing.png");
      await write("notes", "fifth");
      await check(indices, "shared.png", false);
    });
  });

  test.each([8, 16])("Write exact checkpoint bytes without retaining a second frame for %i passes", async (count) => {
    await withRoot(async (root) => {
      const identity = "a".repeat(64);
      const reads = { directory: 0, identity: 0, renderer: 0, pixels: 0 };
      const pixels = Array.from({ length: count }, (_, i) => new Uint8ClampedArray(24).fill(i + 1).subarray(4, 20));
      const passes = pixels.map(() => "beauty" as const);
      const draw = await drawSession().open();
      const opened = await openRenderCheckpoint(
        { root, subject: null, props: null } as AutoMovieHostRender.IRenderVideoInput,
        {
          get directory() { ++reads.directory; return "retained"; },
          get identity() { return ++reads.identity === 1 ? identity : "b".repeat(64); },
          get rendererIdentity() { ++reads.renderer; return "fixture"; },
        },
        profile,
        async () => ({
          ...draw,
          frame: async () => pixels.map((original) => {
            let first = true;
            return {
              pass: "beauty" as const,
              picture: {
                width: 2, height: 2,
                get pixels() {
                  ++reads.pixels;
                  if (!first) return new Uint8ClampedArray(16);
                  first = false;
                  return original;
                },
              },
            };
          }),
        }),
      );
      const target = path.join(root, "retained", "frame-0.bin");
      const write = fsPromises.writeFile;
      let borrowed = 0;
      const spy = vi.spyOn(fsPromises, "writeFile").mockImplementation(async (name, data, options) => {
        if (!/^\d+-frame-0\.bin$/u.test(path.basename(String(name))))
          return write(name, data, options);
        assert.ok(Array.isArray(data));
        const slices: Uint8Array[] = data;
        for (const [i, slice] of slices.slice(1).entries()) {
          const source = pixels[i]!;
          if (slice.buffer === source.buffer && slice.byteOffset === source.byteOffset) ++borrowed;
        }
        // Let the file consumer take at most three bytes at a time.
        async function* split() {
          for (const slice of slices)
            for (let at = 0; at < slice.length; at += 3) {
              await Promise.resolve();
              yield slice.subarray(at, at + 3);
            }
        }
        await write(name, split(), options);
      });
      syncBuiltinESMExports();
      try {
        const returned = await opened.session.frame(0, passes, undefined, undefined, undefined);
        const expected = Buffer.concat(pixels.map((one) => Buffer.from(one)));
        for (const one of pixels) one.fill(0);
        const bytes = await fs.readFile(target);
        const digest = createHash("sha256").update(bytes.subarray(64)).digest("hex");
        assert.equal(bytes.subarray(0, 64).toString(), digest);
        assert.deepEqual(bytes.subarray(68 + bytes.readUInt32BE(64)), expected);
        assert.equal(borrowed, count);
        assert.ok(returned.every(({ picture }, i) => picture.pixels === pixels[i]));
        assert.equal(opened.receipt.identity, identity);
        assert.deepEqual(reads, { directory: 1, identity: 1, renderer: 1, pixels: count });
      } finally {
        spy.mockRestore();
        syncBuiltinESMExports();
        await opened.session.close();
      }
    });
  });

  test.each([2, 4])("uses the stateless film clock across %i checkpoint openings", async (count) => {
    await withRoot(async (root) => {
      // Opening a compiler database reads its lifetime signal. A stateless
      // clock must read none, on both a fresh and a retained checkpoint.
      using signals = vi.spyOn(AbortController.prototype, "signal", "get");
      for (let i = 0; i < count; ++i) {
        using compiler = new AutoMovieCompiler();
        assert.equal(compiler.film.clock.frameCount(0.25, { numerator: 4, denominator: 1 }, "exact").value, 1);
      }
      assert.ok(signals.mock.calls.length >= count);
      signals.mockClear();
      const draw = drawSession();
      for (let i = 0; i < count; ++i) {
        const opened = await open(root, "1", draw.open);
        try {
          await opened.session.frame(0.25, ["beauty"], undefined, undefined, undefined);
          assert.deepEqual(opened.receipt.retainedFrames, [1]);
          await assert.rejects(async () =>
            opened.session.frame(0.26, ["beauty"], undefined, undefined, undefined), /outside the native clock/);
        } finally {
          await opened.session.close();
        }
      }
      assert.deepEqual(draw.draws, [0.25]);
      assert.equal(signals.mock.calls.length, 0);
    });
  });

  test("retains drawn frames and replays them later without opening the draw session", async () => {
    await withRoot(async (root: string): Promise<void> => {
      const first = drawSession();
      const opened = await open(root, "1", first.open);
      const drawn: IAutoMovieDrawnPass[] = await opened.session.frame(
        0.25,
        ["beauty"],
        undefined,
        undefined,
        undefined,
      );
      await opened.session.close();
      assert.deepEqual([first.opens, first.draws], [1, [0.25]]);
      assert.deepEqual(opened.receipt.retainedFrames, [1]);

      const second = drawSession();
      const matched = vi.spyOn(RegExp.prototype, "exec");
      let names: string[];
      let reopened: Awaited<ReturnType<typeof open>>;
      try {
        reopened = await open(root, "1", second.open);
        names = matched.mock.calls.map(([name]): string => name);
      } finally {
        matched.mockRestore();
      }
      // Each stored name is matched once, whichever kind of file it is.
      assert.equal(names.filter((name: string): boolean => name === "frame-1.bin").length, 1);
      const replayed: IAutoMovieDrawnPass[] = await reopened.session.frame(
        0.25,
        ["beauty"],
        undefined,
        undefined,
        undefined,
      );
      assert.deepEqual(replayed, drawn);
      assert.deepEqual([second.opens, second.draws], [0, []]);
      assert.deepEqual(
        [reopened.receipt.reusedFrames, reopened.receipt.retainedFrames],
        [[1], [1]],
      );
      // A missing frame opens the session once, then draws only that frame.
      await reopened.session.frame(
        0.5,
        ["beauty"],
        undefined,
        undefined,
        undefined,
      );
      await reopened.session.close();
      assert.deepEqual(
        [second.opens, second.draws, second.closed],
        [1, [0.5], 1],
      );
    });
  });

  test("opens the session once for frames asked for together and draws them in the order asked", async () => {
    await withRoot(async (root: string): Promise<void> => {
      const first = drawSession();
      const opened = await open(root, "1", first.open);
      await opened.session.frame(
        0,
        ["beauty"],
        undefined,
        undefined,
        undefined,
      );
      await opened.session.close();

      // A resumed render asks for the kept frame 0 together with three it lacks.
      const second = drawSession();
      const reopened = await open(root, "1", second.open);
      await Promise.all(
        [0, 0.25, 0.5, 0.75].map((seconds: number) =>
          reopened.session.frame(
            seconds,
            ["beauty"],
            undefined,
            undefined,
            undefined,
          ),
        ),
      );
      await reopened.session.close();
      assert.deepEqual(
        [second.opens, second.draws, second.closed],
        [1, [0.25, 0.5, 0.75], 1],
      );
      assert.deepEqual(
        [reopened.receipt.reusedFrames, reopened.receipt.retainedFrames],
        [[0], [0, 1, 2, 3]],
      );
    });
  });

  test("hands the frame options to the session and keeps no frame for a pick", async () => {
    await withRoot(async (root: string): Promise<void> => {
      const drawing = drawSession();
      const opened = await open(root, "1", drawing.open);
      const pick = { pick: [{ u: 0.5, v: 0.5 }] };
      const frame = { settings: { depth: "relative" }, track: [] };
      for (const options of [pick, frame])
        await opened.session.frame(
          0,
          ["beauty"],
          undefined,
          undefined,
          undefined,
          options,
        );
      await opened.session.close();
      assert.deepEqual(drawing.options, [pick, frame]);
      assert.deepEqual(opened.receipt.retainedFrames, [0]);
    });
  });

  test("one flow request supplies the measured pixels and the retained identity", async () => {
    await withRoot(async (root) => {
      const draw = drawSession();
      const opened = await open(root, "7", draw.open);
      const reads = { seconds: 0, next: 0, width: 0, height: 0 };
      const call = {
        get seconds() { return ++reads.seconds === 1 ? 0.25 : 0.75; },
        get next() { return ++reads.next === 1 ? 0.5 : 1; },
        get width() { return ++reads.width === 1 ? 2 : 1; },
        get height() { return ++reads.height === 1 ? 2 : 1; },
      };
      try {
        const values = await opened.session.flow(call, "flow");
        assert.deepEqual(values, new Float32Array(8).fill(0.5));
        assert.deepEqual(draw.flows, [0.25]);
      } finally {
        await opened.session.close();
      }
      const kept = await open(root, "7", draw.open);
      try {
        assert.deepEqual(await kept.session.flow({ seconds: 0.25, next: 0.5, width: 2, height: 2 }, "flow"),
          new Float32Array(8).fill(0.5));
        assert.equal(draw.opens, 1);
        assert.deepEqual(reads, { seconds: 1, next: 1, width: 1, height: 1 });
      } finally {
        await kept.session.close();
      }
    });
  });

  test("retains a measured flow and replays it later only for the same next frame and raster", async () => {
    await withRoot(async (root: string): Promise<void> => {
      const call: IAutoMovieDrawFlowCall = { seconds: 0.25, next: 0.5, width: 2, height: 2 };
      const first = drawSession();
      const opened = await open(root, "1", first.open);
      const measured: Float32Array = await opened.session.flow(call, "flow");
      await opened.session.close();
      assert.deepEqual([first.opens, first.flows], [1, [0.25]]);
      assert.deepEqual(await fs.readdir(path.join(root, "retained")).then(
        (names: string[]): string[] => names.filter((name: string): boolean => name.startsWith("flow-")),
      ), ["flow-1.bin"]);

      const second = drawSession();
      const reopened = await open(root, "1", second.open);
      const replayed: Float32Array = await reopened.session.flow(call, "flow");
      assert.deepEqual([...replayed], [...measured]);
      assert.deepEqual([...replayed], new Array(8).fill(0.5));
      assert.deepEqual([second.opens, second.flows], [0, []]);
      // The kept flow ends at another frame, so this one is measured.
      const other: Float32Array = await reopened.session.flow({ ...call, next: 0.75 }, "flow");
      assert.deepEqual([...other], new Array(8).fill(0.75));
      assert.deepEqual(second.flows, [0.25]);
      assert.deepEqual([...reopened.receipt.redrawn], []);
      await damageFlow(path.join(root, "retained", "flow-1.bin"));
      assert.deepEqual(await reopened.session.flow(call, "flow"), measured);
      assert.deepEqual(second.flows, [0.25, 0.25]);
      assert.deepEqual(reopened.receipt.redrawn.map(({ file }) => path.basename(file)), ["flow-1.damaged"]);
      assert.match(reopened.receipt.redrawn[0]!.reason, /flow identity mismatch/u);
      await assert.rejects(
        reopened.session.flow({ ...call, seconds: 0.3 }, "flow"),
        /outside the native clock/u,
      );
      await reopened.session.close();
    });
  });

  test("keeps non-forward or wrong-raster flows outside the retained cache and reports alternating endpoints", async () => {
    await withRoot(async (root) => {
      const first = drawSession();
      const opened = await open(root, "1", first.open);
      const call: IAutoMovieDrawFlowCall = { seconds: 0.25, next: 0.5, width: 2, height: 2 };
      const outside: readonly IAutoMovieDrawFlowCall[] = [
        { ...call, next: 0 },
        { ...call, next: 0.25 },
        { ...call, next: 0.3 },
        { ...call, width: 1 },
      ];
      for (const request of outside) {
        const flow = await opened.session.flow(request, "flow");
        assert.deepEqual([...flow], new Array(flow.length).fill(Math.fround(request.next)));
      }
      await assert.rejects(
        opened.session.flow({ ...call, seconds: 0.3 }, "flow"),
        /outside the native clock/u,
      );
      assert.deepEqual(first.flows, outside.map(({ seconds }) => seconds));
      const flowFiles = async (): Promise<string[]> =>
        (await fs.readdir(path.join(root, "retained")))
          .filter((name) => name.startsWith("flow-"));
      assert.deepEqual(await flowFiles(), []);
      const measured = await opened.session.flow(call, "flow");
      assert.deepEqual([...measured], new Array(8).fill(0.5));
      assert.deepEqual(await opened.session.flow(call, "flow"), measured);
      assert.deepEqual(first.flows, [...outside.map(({ seconds }) => seconds), 0.25]);
      await opened.session.close();
      assert.deepEqual(await flowFiles(), ["flow-1.bin"]);

      const second = drawSession();
      const reopened = await open(root, "1", second.open);
      const flowFile = path.join(root, "retained", "flow-1.bin");
      await damageFlow(flowFile);
      const other = await reopened.session.flow({ ...call, next: 0.75 }, "flow");
      assert.deepEqual([...other], new Array(8).fill(0.75));
      assert.deepEqual(second.flows, [0.25]);
      assert.deepEqual(reopened.receipt.redrawn.map(({ file }) => path.basename(file)),
        ["flow-1.damaged"]);
      assert.match(reopened.receipt.redrawn[0]!.reason, /flow identity mismatch/u);
      await damageFlow(flowFile);
      const back = await reopened.session.flow(call, "flow");
      assert.deepEqual([...back], new Array(8).fill(0.5));
      assert.deepEqual(second.flows, [0.25, 0.25]);
      assert.deepEqual(reopened.receipt.redrawn.map(({ file }) => path.basename(file)),
        ["flow-1.damaged", "flow-1.damaged.1"]);
      assert.match(reopened.receipt.redrawn[1]!.reason, /flow identity mismatch/u);
      await reopened.session.close();
    });
  });

  test("keeps a valid committed endpoint through failed and successful alternate draws", async () => {
    await withRoot(async (root) => {
      const call = { seconds: 0.25, next: 0.5, width: 2, height: 2 };
      const initial = drawSession();
      const first = await open(root, "1", initial.open);
      assert.deepEqual(await first.session.flow(call, "flow"), new Float32Array(8).fill(0.5));
      assert.deepEqual(initial.flows, [0.25]);
      assert.deepEqual(first.receipt.redrawn, []);
      await first.session.close();
      const file = path.join(root, "retained", "flow-1.bin");
      const saved = await fs.readFile(file);
      const failing = await open(root, "1", async () => ({
        ...await drawSession().open(),
        flow: async () => { throw new Error("draw failed"); },
      }));
      await assert.rejects(failing.session.flow({ ...call, next: 0.75 }, "flow"), /draw failed/u);
      assert.deepEqual(await fs.readFile(file), saved);
      assert.deepEqual(await failing.session.flow(call, "flow"), new Float32Array(8).fill(0.5));
      assert.deepEqual(failing.receipt.redrawn, []);
      await failing.session.close();
      const second = drawSession();
      const reopened = await open(root, "1", second.open);
      for (const next of [0.75, 0.5]) {
        const actual = await reopened.session.flow({ ...call, next }, "flow");
        assert.deepEqual(actual, new Float32Array(8).fill(next));
        assert.deepEqual(reopened.receipt.redrawn, []);
        assert.deepEqual((await fs.readFile(file)).subarray(-actual.byteLength),
          Buffer.from(new Float32Array(8).fill(next).buffer));
      }
      assert.deepEqual(second.flows, [0.25, 0.25]);
      assert.deepEqual(reopened.receipt.redrawn, []);
      await reopened.session.close();
    });
  });

  test("replaces only the private flow when a deferred request changes its endpoint", async () => {
    await withRoot(async (root) => {
      const identity = "4".repeat(64);
      const directory = path.join(root, "retained");
      const checkpoint = { directory, identity, rendererIdentity: "fixture" };
      const inputs = {
        identity, files: new Map<string, string>(), environment: "controlled",
        current: async () => true,
      };
      const draw = drawSession();
      const openDeferred = () => openRenderCheckpoint(
        { root, subject: null, props: null }, checkpoint, profile, draw.open, inputs,
      );
      const opened = await openDeferred();
      const call = { seconds: 0.25, next: 0.5, width: 2, height: 2 };
      const other = { ...call, next: 0.75 };
      for (const request of [call, other, other, call])
        assert.deepEqual(await opened.session.flow(request, "flow"), new Float32Array(8).fill(request.next));
      assert.deepEqual(draw.flows, [0.25, 0.25, 0.25]);
      assert.deepEqual(opened.receipt.redrawn, []);
      assert.deepEqual((await fs.readdir(directory)).filter((name) => name.startsWith("flow-")), []);
      await opened.session.close();

      const reopened = await openDeferred();
      assert.deepEqual(await reopened.session.flow(call, "flow"), new Float32Array(8).fill(0.5));
      assert.deepEqual(draw.flows, [0.25, 0.25, 0.25]);
      assert.deepEqual(reopened.receipt.redrawn, []);
      await reopened.session.close();
    });
  });

  test("draws concurrent flows for one start index without sharing or displacing the retained result", async () => {
    await withRoot(async (root) => {
      const base = drawSession();
      let release!: () => void;
      const gate = new Promise<void>((resolve) => { release = resolve; });
      let first = true;
      const opened = await open(root, "1", async () => {
        const session = await base.open();
        return {
          ...session,
          flow: async (call: IAutoMovieDrawFlowCall): Promise<Float32Array> => {
            base.flows.push(call.seconds);
            if (first) {
              first = false;
              await gate;
            }
            return new Float32Array(call.width * call.height * 2).fill(call.next);
          },
        };
      });
      const kept: IAutoMovieDrawFlowCall = { seconds: 0.25, next: 0.5, width: 2, height: 2 };
      const waiting = opened.session.flow(kept, "flow");
      await Promise.resolve();
      const concurrent = await opened.session.flow({ ...kept, next: 0.75 }, "flow");
      assert.deepEqual([...concurrent], new Array(8).fill(0.75));
      release();
      assert.deepEqual([...(await waiting)], new Array(8).fill(0.5));
      assert.deepEqual(base.flows, [0.25, 0.25]);
      assert.deepEqual(opened.receipt.redrawn, []);
      await opened.session.close();
      const keptBytes: Buffer = await fs.readFile(path.join(root, "retained", "flow-1.bin"));
      const reopenedBase = drawSession();
      const reopened = await open(root, "1", reopenedBase.open);
      assert.deepEqual(await reopened.session.flow(kept, "flow"), new Float32Array(8).fill(0.5));
      assert.deepEqual(reopenedBase.flows, []);
      assert.deepEqual(await fs.readFile(path.join(root, "retained", "flow-1.bin")), keptBytes);
      await reopened.session.close();
    });
  });

  test("lends a kept flow from its file on a float boundary, and still reads a file written without one", async (): Promise<void> => {
    await withRoot(async (root: string): Promise<void> => {
      const call: IAutoMovieDrawFlowCall = { seconds: 0.25, next: 0.5, width: 2, height: 2 };
      // Two components of four pixels, four bytes each.
      const payload: number = 32;
      const opened = await open(root, "1", drawSession().open);
      await opened.session.flow(call, "flow");
      await opened.session.close();
      const file: string = path.join(root, "retained", "flow-1.bin");
      const bytes: Buffer = await fs.readFile(file);
      async function replay(): Promise<Float32Array> {
        const session = drawSession();
        const reopened = await open(root, "1", session.open);
        const flow: Float32Array = await reopened.session.flow(call, "flow");
        await reopened.session.close();
        assert.deepEqual([...flow], new Array(8).fill(0.5));
        assert.deepEqual([session.flows, reopened.receipt.redrawn], [[], []]);
        return flow;
      }

      assert.equal((bytes.length - payload) % Float32Array.BYTES_PER_ELEMENT, 0);
      const lent: Float32Array = await replay();
      assert.ok(lent.buffer.byteLength >= bytes.length, "The pixels were copied out of their file");

      // The former layout: a digest, a length, the metadata and then the pixels.
      const length: number = bytes.readUInt32BE(64);
      const { aligned, ...metadata } = AutoMovieCompiler.decode(
        bytes.subarray(68, 68 + length),
      ) as { aligned?: true };
      assert.equal(aligned, true);
      const encoded: Uint8Array = AutoMovieCompiler.encode(metadata);
      const head: Buffer = Buffer.alloc(68 + encoded.length);
      head.writeUInt32BE(encoded.length, 64);
      head.set(encoded, 68);
      const pixels: Buffer = bytes.subarray(bytes.length - payload);
      head.write(createHash("sha256").update(head.subarray(64)).update(pixels).digest("hex"), 0, "ascii");
      await fs.writeFile(file, Buffer.concat([head, pixels]));
      await replay();
    });
  });

  test("refuses a foreign identity and a time off the native clock", async () => {
    await withRoot(async (root: string): Promise<void> => {
      const opened = await open(root, "1", drawSession().open);
      await opened.session.frame(
        0,
        ["beauty"],
        undefined,
        undefined,
        undefined,
      );
      await assert.rejects(
        opened.session.frame(0.1, ["beauty"], undefined, undefined, undefined),
        /outside the native clock/u,
      );
      await opened.session.close();

      await assert.rejects(
        open(root, "2", drawSession().open),
        /Render checkpoint identity changed/u,
      );
    });
  });

  test("draws a damaged frame again, names it and keeps the sound ones", async () => {
    await withRoot(async (root: string): Promise<void> => {
      const folder: string = path.join(root, "retained");
      const draw = (
        opened: Awaited<ReturnType<typeof open>>,
        seconds: number,
      ): Promise<IAutoMovieDrawnPass[]> =>
        opened.session.frame(seconds, ["beauty"], undefined, undefined, undefined);
      const opened = await open(root, "1", drawSession().open);
      const drawn: IAutoMovieDrawnPass[] = await draw(opened, 0);
      const secondDrawn: IAutoMovieDrawnPass[] = await draw(opened, 0.25);
      await opened.session.close();

      await fs.appendFile(path.join(folder, "frame-0.bin"), "corruption");
      const second = drawSession();
      const damaged = await open(root, "1", second.open);
      assert.deepEqual(await draw(damaged, 0), drawn);
      await draw(damaged, 0.25);
      await damaged.session.close();
      assert.deepEqual(second.draws, [0]);
      assert.deepEqual(damaged.receipt.reusedFrames, [1]);
      assert.deepEqual(damaged.receipt.retainedFrames, [0, 1]);
      assert.deepEqual(damaged.receipt.redrawn.map(({ file }) => file), [path.join(folder, "frame-0.damaged")]);
      assert.match(damaged.receipt.redrawn[0]!.reason, /digest mismatch/u);
      assert.match(await fs.readFile(path.join(folder, "frame-0.damaged"), "latin1"), /corruption$/u);

      // A damaged manifest is recovered from its committed generation record,
      // written again, and every intact frame of its inputs is reused.
      const manifest: Buffer = await fs.readFile(path.join(folder, "manifest.bin"));
      await fs.appendFile(path.join(folder, "manifest.bin"), "corruption");
      const third = drawSession();
      const restored = await open(root, "1", third.open);
      assert.deepEqual(await draw(restored, 0), drawn);
      assert.deepEqual(await draw(restored, 0.25), secondDrawn);
      await restored.session.close();
      assert.deepEqual([third.opens, third.draws], [1, []]);
      assert.deepEqual(restored.receipt.reusedFrames, [0, 1]);
      assert.deepEqual(restored.receipt.retainedFrames, [0, 1]);
      assert.deepEqual(restored.receipt.redrawn.map(({ file }) => file), [path.join(folder, "manifest.damaged")]);
      assert.deepEqual(await fs.readFile(path.join(folder, "manifest.bin")), manifest);
      assert.deepEqual((await fs.readdir(folder)).sort(), [
        "frame-0.bin", "frame-0.damaged", "frame-1.bin",
        "manifest.bin", "manifest.damaged", "manifest.recovery",
      ]);
    });
  });

  test("keeps legacy checkpoints without recovery and redraws orphaned frames when a damaged manifest has no evidence", async () => {
    await withRoot(async (root) => {
      const folder: string = path.join(root, "retained");
      const recovery: string = path.join(folder, "manifest.recovery");
      const opened = await open(root, "1", drawSession().open);
      const first: IAutoMovieDrawnPass[] = await opened.session.frame(0, ["beauty"]);
      await opened.session.frame(0.25, ["beauty"]);
      await opened.session.close();
      // A legacy checkpoint without recovery evidence still replays intact frames.
      await fs.unlink(recovery);
      const legacy = drawSession();
      const replayed = await open(root, "1", legacy.open);
      assert.deepEqual(await replayed.session.frame(0, ["beauty"]), first);
      await replayed.session.close();
      assert.deepEqual([legacy.opens, legacy.draws], [0, []]);
      // Without recovery evidence, a damaged manifest cannot commit an old
      // generation: existing frames are orphaned and drawn again.
      await fs.unlink(recovery);
      await fs.appendFile(path.join(folder, "manifest.bin"), "corruption");
      const fresh = drawSession();
      const redrawn = await open(root, "1", fresh.open);
      await redrawn.session.frame(0, ["beauty"]);
      await redrawn.session.frame(0.25, ["beauty"]);
      await redrawn.session.close();
      assert.deepEqual(fresh.draws, [0, 0.25]);
      assert.deepEqual(redrawn.receipt.reusedFrames, []);
      assert.deepEqual(redrawn.receipt.redrawn.map(({ file }) => path.basename(file)).sort(),
        ["frame-0.damaged", "frame-1.damaged", "manifest.damaged"]);
    });
  });

  test("rejects recovery evidence for an interrupted publication, another input or an inconsistent generation", async () => {
    await withRoot(async (root) => {
      const folder: string = path.join(root, "retained");
      const opened = await open(root, "1", drawSession().open);
      await opened.session.frame(0, ["beauty"]);
      await opened.session.close();
      await fs.unlink(path.join(folder, "manifest.bin"));
      const next = drawSession();
      const reopened = await open(root, "1", next.open);
      await reopened.session.frame(0, ["beauty"]);
      await reopened.session.close();
      assert.deepEqual(next.draws, [0]);
      assert.deepEqual(reopened.receipt.reusedFrames, []);
      assert.ok(reopened.receipt.redrawn.some(({ file }) => path.basename(file) === "frame-0.damaged"));
      assert.ok((await fs.lstat(path.join(folder, "manifest.bin"))).isFile());
    });
    await withRoot(async (root) => {
      const folder: string = path.join(root, "retained");
      const opened = await open(root, "1", drawSession().open);
      await opened.session.frame(0, ["beauty"]);
      await opened.session.close();
      await fs.appendFile(path.join(folder, "manifest.bin"), "corruption");
      const other = drawSession();
      const reopened = await open(root, "2", other.open);
      await reopened.session.frame(0, ["beauty"]);
      await reopened.session.close();
      assert.deepEqual(other.draws, [0]);
      assert.ok(reopened.receipt.redrawn.some(({ file }) => path.basename(file) === "manifest.damaged"));
      assert.ok(reopened.receipt.redrawn.some(({ file }) => path.basename(file) === "frame-0.damaged"));
    });
    await withRoot(async (root) => {
      const folder: string = path.join(root, "retained");
      const opened = await open(root, "1", drawSession().open);
      await opened.session.frame(0, ["beauty"]);
      await opened.session.close();
      const manifestBytes: Buffer = await fs.readFile(path.join(folder, "manifest.bin"));
      const { generation, signature } = AutoMovieCompiler.decode(
        manifestBytes.subarray(68, 68 + manifestBytes.readUInt32BE(64)),
      ) as { generation: string; signature: string };
      await fs.writeFile(path.join(folder, "manifest.recovery"), packMetadata({
        version: 1,
        generation,
        signature,
        manifestDigest: "0".repeat(64),
      }));
      await fs.appendFile(path.join(folder, "manifest.bin"), "corruption");
      const next = drawSession();
      const reopened = await open(root, "1", next.open);
      await reopened.session.frame(0, ["beauty"]);
      await reopened.session.close();
      assert.deepEqual(next.draws, [0]);
      assert.ok(reopened.receipt.redrawn.some(({ file }) => path.basename(file) === "manifest.damaged"));
      assert.ok(reopened.receipt.redrawn.some(({ file }) => path.basename(file) === "frame-0.damaged"));
    });
  });

  test("publishes a new manifest before its recovery record and removes old evidence first", async () => {
    await withRoot(async (root) => {
      const events: string[] = [];
      const rename = fsPromises.rename;
      const unlink = fsPromises.unlink;
      const renameSpy = vi.spyOn(fsPromises, "rename").mockImplementation(async (from, to) => {
        const base = path.basename(String(to));
        if (base === "manifest.bin" || base === "manifest.recovery")
          events.push("rename " + base);
        await rename(from, to);
      });
      const unlinkSpy = vi.spyOn(fsPromises, "unlink").mockImplementation(async (target) => {
        if (path.basename(String(target)) === "manifest.recovery")
          events.push("unlink manifest.recovery");
        await unlink(target);
      });
      syncBuiltinESMExports();
      try {
        const opened = await open(root, "1", drawSession().open);
        await opened.session.frame(0, ["beauty"]);
        await opened.session.close();
        assert.deepEqual(events,
          ["unlink manifest.recovery", "rename manifest.bin", "rename manifest.recovery"]);
      } finally {
        renameSpy.mockRestore();
        unlinkSpy.mockRestore();
        syncBuiltinESMExports();
      }
    });
  });

  test("commits deferred checkpoint frames, manifest and recovery in publication order", async () => {
    await withRoot(async (root) => {
      const identity = "4".repeat(64);
      const directory = path.join(root, "retained");
      const checkpoint = { directory, identity, rendererIdentity: "fixture" };
      const props = { root, subject: null, props: null };
      const inputs = {
        identity, files: new Map<string, string>(), environment: "controlled",
        current: async () => true,
      };
      const session = drawSession();
      const opened = await openRenderCheckpoint(props, checkpoint, profile, session.open, inputs);
      await opened.session.frame(0, ["beauty"]);
      const events: string[] = [];
      const rename = fsPromises.rename;
      const renameSpy = vi.spyOn(fsPromises, "rename").mockImplementation(async (from, to) => {
        const base = path.basename(String(to));
        if (["frame-0.bin", "manifest.bin", "manifest.recovery"].includes(base))
          events.push(base);
        await rename(from, to);
      });
      syncBuiltinESMExports();
      try {
        await opened.session.close();
      } finally {
        renameSpy.mockRestore();
        syncBuiltinESMExports();
      }
      assert.deepEqual(events, ["frame-0.bin", "manifest.bin", "manifest.recovery"]);
    });
  });

  test("refuses a malformed identity and a blank directory before touching the disk", async () => {
    await withRoot(async (root: string): Promise<void> => {
      const props = {
        root,
        subject: null,
        props: null,
      } as AutoMovieHostRender.IRenderVideoInput;
      const unopened = (): Promise<AutoMovieHostRender.IRenderVideoSession> =>
        assert.fail("the session must not open");
      await assert.rejects(
        openRenderCheckpoint(
          props,
          {
            directory: "retained",
            identity: "short",
            rendererIdentity: "fixture",
          },
          profile,
          unopened,
        ),
        /needs the source SHA-256 and renderer identity/u,
      );
      await assert.rejects(
        openRenderCheckpoint(
          props,
          {
            directory: " ",
            identity: "1".repeat(64),
            rendererIdentity: "fixture",
          },
          profile,
          unopened,
        ),
        /directory is blank/u,
      );
      assert.deepEqual(await fs.readdir(root), []);
    });
  });

  test("retains and replays deep 16-bit beauty passes alongside 8-bit control passes", async () => {
    await withRoot(async (root: string): Promise<void> => {
      const deepBytes: Uint8ClampedArray = new Uint8ClampedArray(2 * 2 * 8);
      for (let i: number = 0; i < deepBytes.length; ++i) deepBytes[i] = i + 1;
      const depthBytes: Uint8ClampedArray = new Uint8ClampedArray(2 * 2 * 4).fill(
        77,
      );
      const makeSession = (
        counter: { opens: number; draws: number },
      ): (() => Promise<AutoMovieHostRender.IRenderVideoSession>) => async () => {
        counter.opens++;
        return {
          backend: "fixture",
          subject: {
            name: "deep-test",
            durationSeconds: 1,
            fps: 4,
            width: 2,
            height: 2,
            views: [],
            marks: [],
            drawables: [],
          },
          frame: async (): Promise<IAutoMovieDrawnPass[]> => {
            counter.draws++;
            return [
              {
                pass: "beauty",
                picture: { width: 2, height: 2, pixels: deepBytes },
              },
              {
                pass: "depth",
                picture: { width: 2, height: 2, pixels: depthBytes },
              },
            ];
          },
          flow: async (call: IAutoMovieDrawFlowCall): Promise<Float32Array> =>
            new Float32Array(call.width * call.height * 2),
          close: async (): Promise<void> => {},
        } as AutoMovieHostRender.IRenderVideoSession;
      };

      const first = { opens: 0, draws: 0 };
      const opened = await open(root, "2", makeSession(first));
      const drawn: IAutoMovieDrawnPass[] = await opened.session.frame(
        0.25,
        ["beauty", "depth"],
        undefined,
        undefined,
        undefined,
        { deep: "pq" },
      );
      await opened.session.close();
      assert.deepEqual([first.opens, first.draws], [1, 1]);
      assert.equal(drawn[0]!.picture.pixels.byteLength, 32);
      assert.equal(drawn[1]!.picture.pixels.byteLength, 16);

      const second = { opens: 0, draws: 0 };
      const reopened = await open(root, "2", makeSession(second));
      const replayed: IAutoMovieDrawnPass[] = await reopened.session.frame(
        0.25,
        ["beauty", "depth"],
        undefined,
        undefined,
        undefined,
        { deep: "pq" },
      );
      await reopened.session.close();
      assert.deepEqual([second.opens, second.draws], [0, 0]);
      assert.deepEqual(replayed, drawn);
    });
  });

  test("omits depth on the checkpoint session when the wrapped session has none, both initially and on resume", async () => {
    await withRoot(async (root: string): Promise<void> => {
      const first = drawSession();
      const opened = await open(root, "3", first.open);
      assert.equal(opened.session.depth, undefined);
      await opened.session.frame(0, ["beauty"], undefined, undefined, undefined);
      await opened.session.close();

      const second = drawSession();
      const reopened = await open(root, "3", second.open);
      assert.equal(reopened.session.depth, undefined);
      await reopened.session.close();
      assert.equal(second.opens, 0);
    });

    // A session that defines depth keeps it across checkpoint creation and resume.
    await withRoot(async (root: string): Promise<void> => {
      const depthCalls: number[] = [];
      const withDepth = (): Promise<AutoMovieHostRender.IRenderVideoSession> =>
        drawSession()
          .open()
          .then((session) => ({
            ...session,
            depth: async (call) => {
              depthCalls.push(call.seconds);
              return { shot: null, extent: { near: 1, far: 10 } };
            },
          }));
      const openedDepth = await open(root, "4", withDepth);
      assert.equal(typeof openedDepth.session.depth, "function");
      assert.deepEqual(
        await openedDepth.session.depth!(
          { seconds: 0.5, width: 2, height: 2 },
          "depth",
        ),
        { shot: null, extent: { near: 1, far: 10 } },
      );
      await openedDepth.session.close();
      assert.deepEqual(depthCalls, [0.5]);
    });
  });

  test("decodes 8 and 16 aligned flows without alignment copies and legacy unaligned flows with equal values", async (): Promise<void> => {
    for (const count of [8, 16]) {
      await withRoot(async (root: string): Promise<void> => {
        const calls = Array.from({ length: count }, (_, index) => ({
          seconds: index / 4,
          next: (index + 1) / 4,
          width: 2,
          height: 2,
        }));
        const subject = {
          name: "test",
          durationSeconds: (count + 1) / 4,
          fps: 4,
          width: 2,
          height: 2,
          views: [],
          marks: [],
          drawables: [],
        };
        function sessionOf(): {
          open: () => Promise<AutoMovieHostRender.IRenderVideoSession>;
          opens: number;
          flows: number[];
        } {
          const record = {
            opens: 0,
            flows: [] as number[],
            open: async (): Promise<AutoMovieHostRender.IRenderVideoSession> => {
              record.opens++;
              return {
                backend: "fixture",
                subject,
                frame: async (): Promise<never> => assert.fail("no frame expected"),
                flow: async (call: IAutoMovieDrawFlowCall): Promise<Float32Array> => {
                  record.flows.push(call.seconds);
                  return new Float32Array(8).fill(call.next);
                },
                close: async (): Promise<void> => undefined,
              } as AutoMovieHostRender.IRenderVideoSession;
            },
          };
          return record;
        }
        const first = sessionOf();
        const opened = await open(root, "1", first.open);
        for (const call of calls)
          assert.deepEqual(
            await opened.session.flow(call, "flow"),
            new Float32Array(8).fill(call.next),
          );
        await opened.session.close();
        const folder: string = path.join(root, "retained");
        const files = await Promise.all(calls.map(async (_, index) => {
          const file: string = path.join(folder, `flow-${index}.bin`);
          const bytes: Buffer = await fs.readFile(file);
          const encoded: number = bytes.readUInt32BE(64);
          const metadata = AutoMovieCompiler.decode(bytes.subarray(68, 68 + encoded)) as {
            aligned?: true;
          };
          assert.equal(metadata.aligned, true);
          const pixelStart: number = bytes.length - 32;
          const paddingStart: number = 68 + encoded;
          const padding: number = pixelStart - paddingStart;
          assert.equal(pixelStart % 4, 0);
          assert.equal(bytes.length % 4, 0);
          assert.ok(padding >= 0 && padding < 4);
          return { file, bytes, encoded, pixelStart, paddingStart, padding };
        }));
        const observed: Buffer[] = [];
        const readFile = fsPromises.readFile;
        const spy = vi.spyOn(fsPromises, "readFile").mockImplementation(((
          ...args: Parameters<typeof readFile>
        ) => {
          const result = readFile(...args);
          return result.then((bytes) => {
            if (
              typeof bytes !== "string" &&
              /^flow-\d+\.bin$/u.test(path.basename(String(args[0])))
            )
              observed.push(bytes as Buffer);
            return bytes;
          });
        }) as typeof fsPromises.readFile);
        syncBuiltinESMExports();
        try {
          const second = sessionOf();
          const replayed = await open(root, "1", second.open);
          for (const [index, call] of calls.entries()) {
            const values: Float32Array = await replayed.session.flow(call, "flow");
            assert.deepEqual([...values], new Array(8).fill(call.next));
            const captured: Buffer = observed[index]!;
            assert.equal(values.buffer, captured.buffer);
            assert.equal(values.byteOffset % 4, 0);
          }
          await replayed.session.close();
          assert.deepEqual([second.opens, second.flows], [0, []]);
        } finally {
          spy.mockRestore();
          syncBuiltinESMExports();
        }
        // Legacy unaligned files decode to the same values and may copy.
        for (const entry of files) {
          const decoded = AutoMovieCompiler.decode(
            entry.bytes.subarray(68, 68 + entry.encoded),
          ) as Record<string, unknown> & { aligned?: true };
          assert.equal(decoded.aligned, true);
          const metadata: Record<string, unknown> = Object.fromEntries(
            Object.entries(decoded).filter(([key]) => key !== "aligned"),
          );
          const encoded: Uint8Array = AutoMovieCompiler.encode(metadata);
          const head: Buffer = Buffer.alloc(68 + encoded.length);
          head.writeUInt32BE(encoded.length, 64);
          head.set(encoded, 68);
          const pixels: Buffer = entry.bytes.subarray(entry.bytes.length - 32);
          head.write(
            createHash("sha256").update(head.subarray(64)).update(pixels).digest("hex"),
            0,
            "ascii",
          );
          await fs.writeFile(entry.file, Buffer.concat([head, pixels]));
        }
        const legacyObserved: Buffer[] = [];
        const legacySpy = vi.spyOn(fsPromises, "readFile").mockImplementation(((
          ...args: Parameters<typeof readFile>
        ) => {
          const result = readFile(...args);
          return result.then((bytes) => {
            if (
              typeof bytes !== "string" &&
              /^flow-\d+\.bin$/u.test(path.basename(String(args[0])))
            )
              legacyObserved.push(bytes as Buffer);
            return bytes;
          });
        }) as typeof fsPromises.readFile);
        syncBuiltinESMExports();
        try {
          const third = sessionOf();
          const legacy = await open(root, "1", third.open);
          for (const call of calls)
            assert.deepEqual(
              [...(await legacy.session.flow(call, "flow"))],
              new Array(8).fill(call.next),
            );
          await legacy.session.close();
          assert.deepEqual([third.opens, third.flows], [0, []]);
        } finally {
          legacySpy.mockRestore();
          syncBuiltinESMExports();
        }
        assert.equal(legacyObserved.length, count);
        // Force an unaligned legacy offset for the positive copy control.
        const control = files[0]!;
        const decodedControl = AutoMovieCompiler.decode(
          control.bytes.subarray(68, 68 + control.encoded),
        ) as Record<string, unknown>;
        const base: Record<string, unknown> = Object.fromEntries(
          Object.entries(decodedControl).filter(([key]) => key !== "aligned"),
        );
        let encoded: Uint8Array = AutoMovieCompiler.encode(base);
        let extra = 0;
        while ((68 + encoded.length) % 4 === 0)
          encoded = AutoMovieCompiler.encode({ ...base, note: "x".repeat(++extra) });
        const head: Buffer = Buffer.alloc(68 + encoded.length);
        head.writeUInt32BE(encoded.length, 64);
        head.set(encoded, 68);
        const pixels: Buffer = control.bytes.subarray(control.bytes.length - 32);
        head.write(
          createHash("sha256").update(head.subarray(64)).update(pixels).digest("hex"),
          0,
          "ascii",
        );
        await fs.writeFile(control.file, Buffer.concat([head, pixels]));
        const copies: Buffer[] = [];
        const copySpy = vi.spyOn(fsPromises, "readFile").mockImplementation(((
          ...args: Parameters<typeof readFile>
        ) => {
          const result = readFile(...args);
          return result.then((bytes) => {
            if (
              typeof bytes !== "string" &&
              path.basename(String(args[0])) === "flow-0.bin"
            )
              copies.push(bytes as Buffer);
            return bytes;
          });
        }) as typeof fsPromises.readFile);
        syncBuiltinESMExports();
        try {
          const fourth = sessionOf();
          const copied = await open(root, "1", fourth.open);
          const values: Float32Array = await copied.session.flow(calls[0]!, "flow");
          assert.deepEqual([...values], new Array(8).fill(calls[0]!.next));
          assert.notEqual(values.buffer, copies[0]!.buffer);
          await copied.session.close();
        } finally {
          copySpy.mockRestore();
          syncBuiltinESMExports();
        }
        // Damaged padding is refused and reported even with a valid envelope digest.
        const padded = files.find((entry) => entry.padding > 0);
        if (padded !== undefined) {
          const damaged: Buffer = Buffer.from(padded.bytes);
          damaged[padded.paddingStart] = 1;
          damaged.write(
            createHash("sha256").update(damaged.subarray(64)).digest("hex"),
            0,
            "ascii",
          );
          await fs.writeFile(padded.file, damaged);
          const fifth = sessionOf();
          const refused = await open(root, "1", fifth.open);
          const index: number = Number(path.basename(padded.file, ".bin").slice(5));
          await refused.session.flow(calls[index]!, "flow");
          await refused.session.close();
          assert.deepEqual(fifth.flows, [calls[index]!.seconds]);
          assert.ok(refused.receipt.redrawn.some(({ file }) => file.endsWith(`flow-${index}.damaged`)));
        }
      });
    }
  });

  test("cancellation before installation keeps private checkpoint writes and preserves the prior generation", async (): Promise<void> => {
    await withRoot(async (root: string): Promise<void> => {
      const identity = "4".repeat(64);
      const directory: string = path.join(root, "retained");
      const checkpoint = { directory, identity, rendererIdentity: "fixture" };
      const props = { root, subject: null, props: null };
      const inputs = {
        identity, files: new Map<string, string>(), environment: "controlled",
        current: async (): Promise<boolean> => true,
      };
      const prior = await openRenderCheckpoint(props, checkpoint, profile, drawSession().open, inputs);
      const priorFrame = await prior.session.frame(0, ["beauty"]);
      await prior.session.close();
      const before: Record<string, Buffer> = Object.fromEntries(
        await Promise.all(["frame-0.bin", "manifest.bin", "manifest.recovery"].map(
          async (name): Promise<[string, Buffer]> => [name, await fs.readFile(path.join(directory, name))],
        )),
      );
      const controller: AbortController = new AbortController();
      const opened = await openRenderCheckpoint(
        { ...props, signal: controller.signal } as AutoMovieHostRender.IRenderVideoInput,
        checkpoint,
        profile,
        drawSession().open,
        inputs,
      );
      await opened.session.frame(0.25, ["beauty"]);
      await opened.session.flow({ seconds: 0.25, next: 0.5, width: 2, height: 2 }, "flow");
      controller.abort(new Error("cancel checkpoint"));
      await assert.rejects(
        opened.session.frame(0.5, ["beauty"]),
        /cancel checkpoint/u,
      );
      await opened.session.close();
      assert.deepEqual((await fs.readdir(directory)).sort(),
        ["frame-0.bin", "manifest.bin", "manifest.recovery"]);
      for (const [name, bytes] of Object.entries(before))
        assert.deepEqual(await fs.readFile(path.join(directory, name)), bytes);
      const restored = await openRenderCheckpoint(props, checkpoint, profile, drawSession().open, inputs);
      try {
        assert.deepEqual(await restored.session.frame(0, ["beauty"]), priorFrame);
      } finally {
        await restored.session.close();
      }
    });
  });

  test("an abort after the first installation move completes the whole generation in order", async (): Promise<void> => {
    await withRoot(async (root: string): Promise<void> => {
      const identity = "4".repeat(64);
      const directory: string = path.join(root, "retained");
      const checkpoint = { directory, identity, rendererIdentity: "fixture" };
      const props = { root, subject: null, props: null };
      const inputs = {
        identity, files: new Map<string, string>(), environment: "controlled",
        current: async (): Promise<boolean> => true,
      };
      const controller: AbortController = new AbortController();
      const opened = await openRenderCheckpoint(
        { ...props, signal: controller.signal } as AutoMovieHostRender.IRenderVideoInput,
        checkpoint,
        profile,
        drawSession().open,
        inputs,
      );
      await opened.session.frame(0, ["beauty"]);
      await opened.session.flow({ seconds: 0.25, next: 0.5, width: 2, height: 2 }, "flow");
      const events: string[] = [];
      const rename = fsPromises.rename;
      const spy = vi.spyOn(fsPromises, "rename").mockImplementation(async (from, to) => {
        const base: string = path.basename(String(to));
        if (["frame-0.bin", "flow-1.bin", "manifest.bin", "manifest.recovery"].includes(base)) {
          events.push(base);
          if (base === "flow-1.bin") controller.abort(new Error("late cancel"));
        }
        await rename(from, to);
      });
      syncBuiltinESMExports();
      try {
        await opened.session.close();
      } finally {
        spy.mockRestore();
        syncBuiltinESMExports();
      }
      assert.deepEqual(events, ["flow-1.bin", "frame-0.bin", "manifest.bin", "manifest.recovery"]);
      assert.deepEqual((await fs.readdir(directory)).sort(),
        ["flow-1.bin", "frame-0.bin", "manifest.bin", "manifest.recovery"]);
    });
  });

  function open(
    root: string,
    digit: string,
    session: () => Promise<AutoMovieHostRender.IRenderVideoSession>,
  ) {
    return openRenderCheckpoint(
      {
        root,
        subject: null,
        props: null,
      } as AutoMovieHostRender.IRenderVideoInput,
      {
        directory: "retained",
        identity: digit.repeat(64),
        rendererIdentity: "fixture",
      },
      profile,
      session,
    );
  }
});

/** Retain the digest format but give the flow an impossible endpoint. */
async function damageFlow(flowFile: string): Promise<void> {
  const original = await fs.readFile(flowFile);
  const end = 68 + original.readUInt32BE(64);
  const metadata = AutoMovieCompiler.decode(original.subarray(68, end)) as IAutoMovieDrawFlowCall;
  const encoded = AutoMovieCompiler.encode({ ...metadata, next: -1 });
  const header = Buffer.alloc(4);
  header.writeUInt32BE(encoded.length);
  const payload = Buffer.concat([header, encoded, original.subarray(end)]);
  await fs.writeFile(flowFile, Buffer.concat([
    Buffer.from(createHash("sha256").update(payload).digest("hex")), payload,
  ]));
}

/** A 2 by 2, 4 fps draw session that records its opens, draws and closes. */
function drawSession(): {
  open: () => Promise<AutoMovieHostRender.IRenderVideoSession>;
  opens: number;
  draws: number[];
  flows: number[];
  options: unknown[];
  closed: number;
} {
  const record = {
    opens: 0,
    draws: [] as number[],
    flows: [] as number[],
    options: [] as unknown[],
    closed: 0,
    open: async (): Promise<AutoMovieHostRender.IRenderVideoSession> => {
      record.opens++;
      return {
        backend: "fixture",
        subject: {
          name: "test",
          durationSeconds: 1,
          fps: 4,
          width: 2,
          height: 2,
          views: [],
          marks: [],
          drawables: [],
        },
        frame: async (
          seconds: number,
          _passes: unknown,
          _diagnostics: unknown,
          _background: unknown,
          _diagnosticPass: unknown,
          options: unknown,
        ) => {
          record.draws.push(seconds);
          record.options.push(options);
          return [
            {
              pass: "beauty",
              picture: {
                width: 2,
                height: 2,
                pixels: new Uint8ClampedArray(16).fill(seconds * 100),
              },
            },
          ];
        },
        flow: async (call: IAutoMovieDrawFlowCall): Promise<Float32Array> => {
          record.flows.push(call.seconds);
          return new Float32Array(call.width * call.height * 2).fill(call.next);
        },
        close: async (): Promise<void> => {
          record.closed++;
        },
      } as AutoMovieHostRender.IRenderVideoSession;
    },
  };
  return record;
}

function packMetadata(metadata: object): Buffer {
  const encoded: Uint8Array = AutoMovieCompiler.encode(metadata);
  const head: Buffer = Buffer.alloc(68 + encoded.length);
  head.writeUInt32BE(encoded.length, 64);
  head.set(encoded, 68);
  head.write(createHash("sha256").update(head.subarray(64)).digest("hex"), 0, 64, "ascii");
  return head;
}

async function withRoot(run: (root: string) => Promise<void>): Promise<void> {
  await withTempRoot("automovie-checkpoint-", run);
}
