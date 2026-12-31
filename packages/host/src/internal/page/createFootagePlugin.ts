import type { FileHandle } from "node:fs/promises";
import type { ServerResponse } from "node:http";
import { pipeline } from "node:stream/promises";
import type { Plugin } from "vite";

import { createProjectFilePlugin } from "./createProjectFilePlugin";

/** Serve a requested P6 frame or stream to this production's own page. */
export function createFootagePlugin(root: string, port: number): Plugin {
  return createProjectFilePlugin({
    name: "automovie-footage",
    route: "/__automovie/footage",
    root,
    port,
    send: sendFootage,
  });
}

async function sendFootage(
  handle: FileHandle,
  _query: URLSearchParams,
  res: ServerResponse,
): Promise<void> {
  const header: Buffer = Buffer.alloc(3);
  const { bytesRead }: { bytesRead: number } = await handle.read(
    header,
    0,
    header.length,
    0,
  );
  if (bytesRead !== 3 || !/^P6\s$/u.test(header.toString("latin1"))) {
    res.end();
    return;
  }
  if (res.destroyed) return;
  res.statusCode = 200;
  res.setHeader("Content-Type", "application/octet-stream");
  await pipeline(handle.createReadStream({ start: 0, autoClose: false }), res);
}
