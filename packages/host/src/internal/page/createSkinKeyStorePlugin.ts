import { randomUUID } from "node:crypto";
import { createWriteStream } from "node:fs";
import { mkdir, readFile, readdir, rename, rm, stat, utimes } from "node:fs/promises";
import type { IncomingMessage, ServerResponse } from "node:http";
import * as path from "node:path";
import { pipeline } from "node:stream/promises";
import type { Plugin } from "vite";

import { readErrorCode } from "../file/readErrorCode";
import { readProductionLayout } from "../production/layout/readProductionLayout";

/**
 * Keep the solved skin poses of `AutoMovieRenderSkinWorkers.browse` in the
 * production's cache.
 *
 * The page names each entry by a digest of everything that decides it and checks
 * the entry's own digest when it reads it, so the host moves bytes alone. A file
 * takes its name only when it is whole. Past `limit` the entries that were not
 * read for longest go first.
 *
 * @param limit Bytes that the store keeps.
 */
export function createSkinKeyStorePlugin(root: string, port: number, limit: number = LIMIT): Plugin {
  const folder: string = readProductionLayout(root).cache("skin-keys");
  /** Bytes in the store, once this server has written to it. */
  let held: Promise<number> | undefined;
  return {
    name: "automovie-skin-keys",
    configureServer(server): void {
      server.middlewares.use(
        "/__automovie/skin-keys",
        (req: IncomingMessage, res: ServerResponse): void => {
          void serve(req, res).catch((error: unknown): void => {
            if (!res.headersSent) res.statusCode = 500;
            res.end();
            console.error("skin keys:", error);
          });
        },
      );
    },
  };

  async function serve(req: IncomingMessage, res: ServerResponse): Promise<void> {
    const address: string | undefined = /^\/([0-9a-f]{64})$/u.exec(req.url ?? "")?.[1];
    const origin: string = `127.0.0.1:${port}`;
    if (
      address === undefined ||
      req.headers.host !== origin ||
      req.headers["sec-fetch-site"] !== "same-origin" ||
      (req.method !== "GET" && req.headers.origin !== `http://${origin}`)
    )
      return end(res, 403);
    res.setHeader("Cache-Control", "no-store");
    const file: string = path.join(folder, address);
    if (req.method === "GET") {
      let bytes: Buffer;
      try {
        bytes = await readFile(file);
      } catch (error) {
        if (readErrorCode(error) === "ENOENT") return end(res, 204);
        throw error;
      }
      res.setHeader("Content-Type", "application/octet-stream");
      res.setHeader("Content-Length", bytes.length);
      res.end(bytes);
      const now: Date = new Date();
      // Another server may have dropped it meanwhile.
      await utimes(file, now, now).catch((): void => undefined);
      return;
    }
    if (req.method !== "PUT") return end(res, 405);
    const length: number = Number(req.headers["content-length"]);
    if (!Number.isSafeInteger(length) || length <= 0 || length > ENTRY) return end(res, 413);
    await mkdir(folder, { recursive: true });
    const staged: string = path.join(folder, randomUUID());
    try {
      await pipeline(req, createWriteStream(staged, { flags: "wx" }));
      if ((await stat(staged)).size !== length) return end(res, 400);
      await rename(staged, file);
    } finally {
      await rm(staged, { force: true });
    }
    end(res, 204);
    held = held === undefined ? trim() : held.then((sum): number | Promise<number> => (sum + length > limit ? trim() : sum + length));
    await held;
  }

  /** Drop the entries read longest ago, down to four fifths of the limit once it is passed. */
  async function trim(): Promise<number> {
    const files: { readonly file: string; readonly size: number; readonly at: number }[] = [];
    for (const name of await readdir(folder)) {
      const file: string = path.join(folder, name);
      try {
        const { size, mtimeMs } = await stat(file);
        files.push({ file, size, at: mtimeMs });
      } catch (error) {
        if (readErrorCode(error) !== "ENOENT") throw error;
      }
    }
    let sum: number = files.reduce((total, { size }): number => total + size, 0);
    if (sum <= limit) return sum;
    for (const { file, size } of files.sort((a, b): number => a.at - b.at)) {
      if (sum <= 0.8 * limit) break;
      await rm(file, { force: true });
      sum -= size;
    }
    return sum;
  }
}

function end(res: ServerResponse, status: number): void {
  res.statusCode = status;
  res.end();
}

/** Bytes that the store keeps: about 200 seconds of one person's film. */
const LIMIT: number = 4 * 1024 ** 3;

/** The largest entry, bytes. */
const ENTRY: number = 64 * 1024 ** 2;
