import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import { massGroup } from "../frame-reading/massGroup";
import { massCentres } from "./massCentres";

/**
 * List the frames of links whose movement moves a frame.
 *
 * A common mass is made of the centres of all links that count in it. A frame that stays
 * where it was follows nothing. What no link gives, such as a loose part or a surface, adds
 * nothing here, and whoever bounds or reads the frame refuses it by name.
 */
export function frameLeaves(
  staging: IAutoMovieResolvedStaging,
  relations: readonly AutoMovieKinematicsFrameReading.IRelation[] | null,
  frame: IAutoMovieResolvedFrame,
): readonly IAutoMovieResolvedFrameFixed[] {
  if (frame.type === "fixed") return [frame];
  if (frame.type === "loose" || frame.rule.type === "held" || frame.rule.type === "base") return [];
  if (frame.rule.type === "mass")
    return massGroup(relations ?? [], frame.bodies).flatMap((body: number): readonly IAutoMovieResolvedFrameFixed[] =>
      (massCentres(staging, body) ?? []).map(({ frame: centre }) => centre),
    );
  return frame.of.flatMap((one: IAutoMovieResolvedFrame): readonly IAutoMovieResolvedFrameFixed[] => frameLeaves(staging, relations, one));
}
