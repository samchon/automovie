import type { IAutoMovieHumanPreparedSkin } from "@automovie/interface";
import { readFileSync } from "node:fs";

import { HUMAN_SKIN_ARCHIVE_LIMIT } from "../../skin-rig/archive/HUMAN_SKIN_ARCHIVE_LIMIT";
import { decodeHumanSkin } from "../../skin-rig/archive/decodeHumanSkin";

/** The store names an archive by the request, the archive itself by its content. */
export function readHumanInspectionSkin(digest: string): IAutoMovieHumanPreparedSkin {
  const bytes: Buffer = readFileSync(`node_modules/.cache/automovie/archive/skin/${digest}`);
  const { __metadata__: { identity } } = JSON.parse(bytes.toString("utf8", 8, 8 + Number(bytes.readBigUInt64LE(0)))) as {
    __metadata__: { identity: string };
  };
  return decodeHumanSkin(bytes, identity, HUMAN_SKIN_ARCHIVE_LIMIT);
}
