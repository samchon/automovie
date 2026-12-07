import type {
  IAutoMovieModelPart,
  IAutoMovieTransform,
} from "@automovie/interface";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { endEquineBar } from "./endEquineBar";

/**
 * The world forward coordinate of a sample's terminal bar end: the footprint a
 * swing is measured between, since the body moves a stride between two
 * landings.
 * @param parts The sample's parts.
 * @param placement The sample's world placement.
 * @param hoof The terminal bar's id.
 * @returns The footprint's world z, metres.
 */
export function landingEquineSpanishWalk(
  parts: readonly IAutoMovieModelPart[],
  placement: IAutoMovieTransform,
  hoof: string,
): number {
  const part: IAutoMovieModelPart = parts.find(
    (candidate: IAutoMovieModelPart): boolean => candidate.id === hoof,
  )!;
  return AutoMovieArchetypeFrame.point(placement, endEquineBar(part)).z;
}
