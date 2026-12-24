import type { IAutoMovieModel } from "@automovie/interface";

import { HUMAN_FACE_BASE_CHANNELS } from "../../internal/face-channels/HUMAN_FACE_BASE_CHANNELS";

/** The shapes of a face that no driver moves and that no expression channel names. */
export function listHumanUndrivenTargets({ parts }: Pick<IAutoMovieModel, "parts">): string[] {
  return [...new Set(parts.flatMap(({ geometry }) => geometry.type !== "mesh" ? [] : (geometry.mesh.targets ?? [])
    .filter(({ driver, name }) => (driver ?? null) === null && !HUMAN_FACE_BASE_CHANNELS.has(name))
    .map(({ name }) => name)))];
}
