import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type {
  IAutoMoviePerformanceReader,
  IAutoMovieRigSite,
  IAutoMovieRigidTransform,
  IAutoMovieStagedMotion,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { AutoMovieKinematicsMotionNaming } from "@automovie/kinematics";

import type { IFilmResult } from "../binding/IFilmResult";
import { refuse } from "../diagnostics/refuse";
import type { IStagedFeature } from "./IStagedFeature";

/**
 * Find the link and the place in it of a feature that a shot names.
 *
 * A joint and a part are the link of that id, because a link has the id of the
 * joint that moves it. A site is found among the sites of the rig. The names of
 * a path or of a feature are joined with `/`. It is done once for each feature,
 * so that no frame looks up a name.
 *
 * @param offset Metres in the axes of the feature.
 */
export function resolveFeature(
  motion: Pick<IAutoMovieStagedMotion, "bodies">,
  names: AutoMovieKinematicsMotionNaming.INames,
  frame: Pick<IAutoMoviePerformanceReader.IFrameRequest, "type" | "performer" | "path" | "feature">,
  offset?: IAutoMovieVector3,
): IFilmResult<IStagedFeature> {
  function missing(
    what: string,
    value: string,
    known: Iterable<string>,
  ): ReturnType<typeof refuse> {
    return refuse(
      "film.frame",
      "framing",
      [],
      value,
      `One ${what} of the staging`,
      `The staging has no such ${what}. It has ${[...known].join(", ") || "none"}.`,
      `Name a ${what} that exists.`,
    );
  }
  const zero: IAutoMovieRigidTransform = {
    position: offset ?? { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const body: number | undefined = names.bodies.get(frame.performer);
  if (body === undefined)
    return missing("body", frame.performer, names.bodies.keys());
  const id: string = [...frame.path, ...(frame.feature === undefined ? [] : [frame.feature])].join(
    "/",
  );
  const site: number | undefined = names.sites[body]!.get(id);
  const link: number | undefined = names.links[body]!.get(id);
  // A joint or a part is a link. Only a named feature on a part is a site.
  if ((frame.type === "joint" || frame.type === "part") && link !== undefined)
    return { success: true, value: { body, link, local: zero } };
  if (site === undefined)
    return frame.type === "joint" ? missing("link", id, names.links[body]!.keys()) :
      missing("site", id, names.sites[body]!.keys());
  const { rig } = motion.bodies[body]!;
  const owner: IAutoMovieRigSite.IOwner = rig.rig.sites![site]!.on;
  if (owner.type === "loose")
    return refuse("film.frame", "framing", [], id, "A feature on a link", "The site lies on a loose part, which no link carries.",
      "Name a site on a link.");
  return {
    success: true,
    value: {
      body,
      link: rig.sites[site]!.link,
      local: AutoMovieGeometryRigidTransform.prepareCompose(owner.frame)(zero),
    },
  };
}
