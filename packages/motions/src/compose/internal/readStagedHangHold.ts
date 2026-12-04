import type {
  IAutoMovieMotionFrameTargetOffset,
  IAutoMovieMotionFrameTargetSite,
} from "@automovie/interface";

import { stagedHangHoldName } from "./stagedHangHoldName";

/** Recover a placed contact's exact offset on the named site. */
export function readStagedHangHold(
  entity: string,
  name: string | undefined,
): IAutoMovieMotionFrameTargetOffset<IAutoMovieMotionFrameTargetSite> | undefined {
  if (name === undefined) return undefined;
  const separator: number = name.lastIndexOf("@");
  if (separator < 0) return undefined;
  const site: string = name.slice(0, separator);
  const match: RegExpMatchArray | null = name.slice(separator + 1).match(
    OFFSET,
  );
  if (match === null) return undefined;
  const [, x, y, z, rx, ry, rz, rw, axes] = match;
  const target: IAutoMovieMotionFrameTargetOffset<IAutoMovieMotionFrameTargetSite> = {
    type: "offset",
    of: { type: "site", entity, site },
    axes: axes === "world" ? "world" : "of",
    transform: {
      position: { x: Number(x), y: Number(y), z: Number(z) },
      rotation: { x: Number(rx), y: Number(ry), z: Number(rz), w: Number(rw) },
    },
  };
  return stagedHangHoldName(site, target) === name ? target : undefined;
}

const NUMBER: string = "(-?\\d+(?:\\.\\d+)?(?:e[+-]?\\d+)?)";

const OFFSET: RegExp = new RegExp(
  `^${NUMBER},${NUMBER},${NUMBER}:${NUMBER},${NUMBER},${NUMBER},${NUMBER}:(of|world)$`,
  "u",
);
