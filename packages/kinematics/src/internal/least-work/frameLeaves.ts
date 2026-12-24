import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import { massGroup } from "../frame-reading/massGroup";
import { massCentres } from "./massCentres";

const STILL: IAutoMovieResolvedFrameFixed["transform"] = {
  position: { x: 0, y: 0, z: 0 },
  rotation: AutoMovieGeometryQuaternion.identity(),
};

/**
 * List the frames of links whose movement moves a frame.
 *
 * A common mass is made of the centres of all links that count in it. A frame that stays
 * where it was follows nothing, and one with a delay follows what was before. One that is laid onto a surface asks for the bodies that it can lie
 * on. What no link gives, such as a loose part, adds nothing here.
 */
export function frameLeaves(
  staging: IAutoMovieResolvedStaging,
  relations: readonly AutoMovieKinematicsFrameReading.IRelation[] | null,
  frame: IAutoMovieResolvedFrame,
): readonly IAutoMovieResolvedFrameFixed[] {
  if (frame.type === "fixed") return [frame];
  if (
    frame.type === "loose" ||
    frame.rule.type === "held" ||
    frame.rule.type === "delayed" ||
    frame.rule.type === "base"
  )
    return [];
  if (frame.rule.type === "mass")
    return massGroup(relations ?? [], frame.bodies).flatMap((
      body: number,
    ): readonly IAutoMovieResolvedFrameFixed[] =>
      (massCentres(staging, body) ?? []).map(({ frame: centre }) => centre),
    );
  const inner: readonly IAutoMovieResolvedFrameFixed[] =
    frame.of.flatMap(
      (one: IAutoMovieResolvedFrame): readonly IAutoMovieResolvedFrameFixed[] =>
        frameLeaves(staging, relations, one),
    );
  if (frame.rule.type !== "projected") return inner;
  return [
    ...inner,
    ...Array.from(frame.bodies, (body: number): IAutoMovieResolvedFrameFixed => ({ type: "fixed", body, link: 0, site: -1, transform: STILL })),
  ];
}
