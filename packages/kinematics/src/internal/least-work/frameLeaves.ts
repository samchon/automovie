import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import { massGroup } from "../frame-reading/massGroup";
import { weighLinks } from "../tree-sweep/weighLinks";

const STILL: IAutoMovieResolvedFrameFixed["transform"] = {
  position: { x: 0, y: 0, z: 0 },
  rotation: AutoMovieGeometryQuaternion.identity(),
};

/**
 * List the frames of links whose movement moves a frame.
 *
 * A common mass is made of the links that weigh something or hold something, and of all links of
 * a body that weighs nothing, because they count alike. A frame that stays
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
    ): readonly IAutoMovieResolvedFrameFixed[] => {
      const { rig } = staging.bodies[body]!;
      const { masses } = weighLinks(rig);
      const holds: ReadonlySet<string> = new Set(
        rig.rig.links.flatMap(({ id, contents }) => (contents?.length ? [id] : [])),
      );
      const alike: boolean = masses.every(({ mass }) => mass === 0) && holds.size === 0;
      return rig.links.flatMap(({ id }, link) =>
        (alike || masses[link]!.mass > 0 || holds.has(id)
          ? [{ type: "fixed", body, link, site: -1, transform: STILL }]
          : []));
    });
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
