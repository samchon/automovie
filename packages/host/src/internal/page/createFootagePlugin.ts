import { open, realpath, stat } from "node:fs/promises";
import type { IncomingMessage, ServerResponse } from "node:http";
import * as path from "node:path";
import { pipeline } from "node:stream/promises";
import type { Plugin } from "vite";

import { readErrorCode } from "../file/readErrorCode";
import { isProductionCheckPathWithin } from "../production/imports/isProductionCheckPathWithin";

/** Serve a requested P6 frame or stream to this production's own page. */
export function createFootagePlugin(root: string, port: number): Plugin {
  return {
    name: "automovie-footage",
    configureServer(server): void {
      server.middlewares.use("/__automovie/footage", (req, res): void => {
        void serve(root, port, req, res).catch((error: unknown): void => {
          if (res.headersSent || res.destroyed) {
            res.destroy();
            return;
          }
          const code = readErrorCode(error);
          res.statusCode = code === "ENOENT" || code === "ENOTDIR" ? 404 : 500;
          res.end();
        });
      });
    },
  };
}

async function serve(
  root: string,
  port: number,
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  const url = req.url ?? "";
  const assets = new URLSearchParams(url.slice(url.indexOf("?"))).getAll("asset");
  const asset = assets[0];
  res.statusCode = 403;
  if (
    req.method !== "GET" ||
    req.headers.host !== `127.0.0.1:${port}` ||
    req.headers["sec-fetch-site"] !== "same-origin" ||
    !/^\/?\?/u.test(url) ||
    assets.length !== 1 ||
    !asset ||
    !admitted(asset)
  ) {
    res.end();
    return;
  }
  const base = await realpath(root);
  const file = await realpath(path.resolve(base, asset));
  if (
    !isProductionCheckPathWithin(base, file) ||
    !admitted(path.relative(base, file).split(path.sep).join("/")) ||
    !(await stat(file)).isFile()
  ) {
    res.end();
    return;
  }
  const handle = await open(file, "r");
  try {
    const header = Buffer.alloc(3);
    const { bytesRead } = await handle.read(header, 0, header.length, 0);
    if (bytesRead !== 3 || !/^P6\s$/u.test(header.toString("latin1"))) {
      res.end();
      return;
    }
    if (res.destroyed) return;
    res.statusCode = 200;
    res.setHeader("Content-Type", "application/octet-stream");
    await pipeline(handle.createReadStream({ start: 0, autoClose: false }), res);
  } finally {
    await handle.close();
  }
}

function admitted(asset: string): boolean {
  return !/[\\:\0]/u.test(asset) && asset.split("/").every(
    (part) => part !== "" && !part.startsWith(".") &&
      !/^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/iu.test(part) &&
      !/^node_modules$/iu.test(part) && !/[. ]$/u.test(part),
  );
}
