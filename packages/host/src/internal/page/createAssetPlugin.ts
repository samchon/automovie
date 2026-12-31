import type { FileHandle } from "node:fs/promises";
import type { ServerResponse } from "node:http";
import type { Plugin } from "vite";

import { hashBytes } from "../file/hashBytes";
import { createProjectFilePlugin } from "./createProjectFilePlugin";
import { readDeclaredAssets } from "./readDeclaredAssets";

/**
 * Serve a recorded font or image file to this production's own page.
 *
 * The request names the file and, in `digest`, the SHA-256 that the page expects.
 * Both must stand in one record of the production, which the server reads itself.
 * Any other pair is answered 403 before a file is looked for. Only a TrueType font
 * or a PNG, JPEG, WebP or Radiance image is read, by its first bytes. A file with other bytes
 * than its record is answered 409 without its digest. The bytes sent are the bytes
 * that were compared.
 */
export function createAssetPlugin(root: string, port: number): Plugin {
  return createProjectFilePlugin({
    name: "automovie-asset",
    route: "/__automovie/asset",
    root,
    port,
    admit: async (asset, query, server): Promise<boolean> => {
      const [digest, ...others]: string[] = query.getAll("digest");
      return (
        digest !== undefined &&
        others.length === 0 &&
        /^sha256:[0-9a-f]{64}$/u.test(digest) &&
        (await readDeclaredAssets(root, server)).get(asset) === digest
      );
    },
    send: sendAsset,
  });
}

async function sendAsset(
  handle: FileHandle,
  query: URLSearchParams,
  res: ServerResponse,
): Promise<void> {
  const header: Buffer = Buffer.alloc(HEADER_BYTES);
  const { bytesRead }: { bytesRead: number } = await handle.read(
    header,
    0,
    header.length,
    0,
  );
  if (
    !SIGNATURES.some((signature: RegExp): boolean =>
      signature.test(header.toString("latin1", 0, bytesRead)),
    )
  ) {
    res.end();
    return;
  }
  // The header was read at a stated position, so this starts at the first byte.
  const bytes: Buffer = await handle.readFile();
  if (res.destroyed) return;
  if (`sha256:${hashBytes(bytes)}` !== query.get("digest")) {
    res.statusCode = 409;
    res.end();
    return;
  }
  res.statusCode = 200;
  res.setHeader("Content-Type", "application/octet-stream");
  res.end(bytes);
}

/** The longest signature, that of WebP: `RIFF`, four bytes of length and `WEBP`. */
const HEADER_BYTES: number = 12;

/** The first bytes of TrueType fonts and collections, PNG, JPEG, WebP and Radiance. */
const SIGNATURES: readonly RegExp[] = [
  /^(?:\0\x01\0\0|true|ttcf)/u,
  /^\x89PNG\r\n\x1a\n/u,
  /^\xff\xd8\xff/u,
  /^RIFF[^]{4}WEBP/u,
  /^#\?(?:RADIANCE|RGBE)\n/u,
];
