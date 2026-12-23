import { AutoMovieGeometrySkinKeys } from "@automovie/geometry";
import type { IAutoMovieResolvedBone } from "@automovie/interface";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as http from "node:http";
import type { AddressInfo } from "node:net";
import * as os from "node:os";
import * as path from "node:path";
import { Worker } from "node:worker_threads";
import { describe, test } from "vitest";

import { createSkinWorkerPlugin } from "./createSkinWorkerPlugin";

/** The host package, whose own dependencies include the render package. */
const ROOT: string = path.resolve(__dirname, "..", "..", "..");

describe("createSkinWorkerPlugin", (): void => {
  /** Serve the plugin's route for the length of a run. */
  async function serve(
    root: string,
    run: (get: (headers?: http.OutgoingHttpHeaders, method?: string) => Promise<IAnswer>) => Promise<void>,
  ): Promise<void> {
    let handler: http.RequestListener = (): void => assert.fail("The route is not mounted.");
    const server: http.Server = http.createServer((req, res): void => handler(req, res));
    await new Promise<void>((resolve): void => void server.listen(0, "127.0.0.1", resolve));
    const { port } = server.address() as AddressInfo;
    const { configureServer } = createSkinWorkerPlugin(root, port) as unknown as {
      configureServer(host: object): void;
    };
    configureServer({
      middlewares: {
        use: (route: string, fn: http.RequestListener): void => {
          assert.equal(route, "/__automovie/skin-worker.js");
          handler = fn;
        },
      },
    });
    const get = (headers: http.OutgoingHttpHeaders = {}, method: string = "GET"): Promise<IAnswer> =>
      new Promise((resolve, reject): void => {
        http
          .request(
            { host: "127.0.0.1", port, method, headers: { "sec-fetch-site": "same-origin", ...headers } },
            (res): void => {
              const parts: Buffer[] = [];
              res.on("data", (part: Buffer): void => void parts.push(part));
              res.on("end", (): void =>
                resolve({
                  status: res.statusCode,
                  type: res.headers["content-type"],
                  text: Buffer.concat(parts).toString("utf8"),
                }),
              );
            },
          )
          .on("error", reject)
          .end();
      });
    try {
      await run(get);
    } finally {
      await new Promise((resolve): void => void server.close(resolve));
    }
  }

  test("serves a program that solves a skin in a thread as its page does", async (): Promise<void> => {
    await serve(ROOT, async (get): Promise<void> => {
      const [first, second]: IAnswer[] = await Promise.all([get(), get()]);
      assert.deepEqual([first!.status, first!.type], [200, "text/javascript"]);
      assert.equal(second!.text, first!.text);

      const source: AutoMovieGeometrySkinKeys.ISource = createSource();
      const request: AutoMovieGeometrySkinKeys.IRequest = {
        bones: [source.rest[0]!, turned(source.rest[1]!)],
        helpers: undefined,
        driven: [],
      };
      const expected: AutoMovieGeometrySkinKeys.ISurface =
        AutoMovieGeometrySkinKeys.prepareSolver(source).solve(request);
      assert.ok(expected.vertices.length > 0);

      // A browser's worker scope over Node's thread.
      const thread: Worker = new Worker(
        new URL(
          `data:text/javascript,${encodeURIComponent(
            `import { parentPort } from "node:worker_threads";\nglobalThis.self = { postMessage: (message, moved) => parentPort.postMessage(message, moved) };\nparentPort.on("message", (data) => self.onmessage({ data }));\n${first!.text}`,
          )}`,
        ),
      );
      try {
        const answer: Promise<unknown> = new Promise((resolve, reject): void => {
          thread.once("message", resolve);
          thread.once("error", reject);
        });
        thread.postMessage({ type: "open", skin: 0, source });
        thread.postMessage({ type: "solve", skin: 0, request });
        assert.deepEqual(await answer, { type: "surface", surface: expected });
      } finally {
        await thread.terminate();
      }
    });
  });

  test("refuses another site, another host and another method", async (): Promise<void> => {
    await serve(ROOT, async (get): Promise<void> => {
      assert.equal((await get({ "sec-fetch-site": "cross-site" })).status, 403);
      assert.equal((await get({ host: "example.com" })).status, 403);
      assert.equal((await get({}, "POST")).status, 403);
    });
  });

  test("answers a production without the render package with a failure", async (): Promise<void> => {
    const root: string = fs.mkdtempSync(path.join(os.tmpdir(), "automovie-skin-worker-"));
    const { error } = console;
    const told: unknown[] = [];
    console.error = (...words: unknown[]): void => void told.push(words[0]);
    try {
      await serve(root, async (get): Promise<void> => {
        assert.equal((await get()).status, 500);
      });
      assert.deepEqual(told, ["skin worker:"]);
    } finally {
      console.error = error;
      fs.rmSync(root, { recursive: true });
    }
  });
});

/** A sheet that the strain of its skin presses when its second bone turns. */
function createSource(): AutoMovieGeometrySkinKeys.ISource {
  const columns: number = 9;
  const positions: number[] = [];
  const boneIndices: number[] = [];
  const weights: number[] = [];
  const indices: number[] = [];
  for (let y: number = 0; y < 3; ++y)
    for (let x: number = 0; x < columns; ++x) {
      positions.push(x / 4, y / 4, 0);
      boneIndices.push(0, 1, 0, 0);
      const share: number = x / (columns - 1);
      weights.push(1 - share, share, 0, 0);
      if (x === 0 || y === 0) continue;
      const at: number = y * columns + x;
      indices.push(at - columns - 1, at - columns, at, at - columns - 1, at, at - 1);
    }
  const normals: number[] = positions.map((_: number, i: number): number => (i % 3 === 2 ? 1 : 0));
  return {
    mesh: {
      positions,
      indices,
      normals,
      uvs: null,
      skin: { joints: ["hips", "spine"], boneIndices, weights, strain: { maximum: 2, radii: [1, 1] } },
    },
    rest: [boneAt("hips", 0), boneAt("spine", 1)],
    helpers: undefined,
    reach: new Int32Array(0),
    shading: normals,
    portable: true,
  };
}

function boneAt(bone: "hips" | "spine", x: number): IAutoMovieResolvedBone {
  return {
    bone,
    worldPosition: { x, y: 0, z: 0 },
    worldRotation: { x: 0, y: 0, z: 0, w: 1 },
    localRotation: { x: 0, y: 0, z: 0, w: 1 },
  } as IAutoMovieResolvedBone;
}

/** A quarter turn about the vertical. */
function turned(bone: IAutoMovieResolvedBone): IAutoMovieResolvedBone {
  const rotation = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };
  return { ...bone, worldRotation: rotation, localRotation: rotation };
}

interface IAnswer {
  readonly status: number | undefined;
  readonly type: string | undefined;
  readonly text: string;
}
