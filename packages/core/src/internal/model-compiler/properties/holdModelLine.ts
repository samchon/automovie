import type {
  IAutoMovieAffordance,
  IAutoMovieVector3,
} from "@automovie/interface";

import { multiply } from "../../rotation/quaternion/multiply";
import { normalize } from "../../rotation/quaternion/normalize";
import { rotateVector } from "../../rotation/quaternion/rotateVector";
import { shortestArcBetween } from "../../rotation/shortestArcBetween";
import { TRANSFORM_TOLERANCE } from "../../shot-contract/TRANSFORM_TOLERANCE";
import { vectorClose } from "../../shot-contract/vectorClose";
import { dot } from "../../vectors/vector3/dot";
import { scale } from "../../vectors/vector3/scale";

/** A taut line as a holding site meets it. */
export interface IModelHeldLine {
  /** Unit direction of the line, either way. */
  readonly along: IAutoMovieVector3;

  /** Its whole length, metres. */
  readonly length: number;

  /** Metres it runs on beyond the site. */
  readonly overhang: number;
}

/**
 * Turn a site that holds a line so that its `+X` follows it.
 *
 * The turn is the least one, to the line's nearer direction. A site cannot hold
 * two lines that run apart, and a `rein` is held with its whole `length`.
 *
 * @param held The directions the sites of this pose already hold, by site id.
 * @returns The turned site.
 */
export function holdModelLine<Site extends IAutoMovieAffordance>(
  site: Site,
  line: IModelHeldLine,
  held: Map<string, IAutoMovieVector3>,
): Site {
  const old: IAutoMovieVector3 = rotateVector(site.frame.rotation, {
    x: 1,
    y: 0,
    z: 0,
  });
  const next: IAutoMovieVector3 =
    dot(old, line.along) < 0 ? scale(line.along, -1) : line.along;
  const other: IAutoMovieVector3 | undefined = held.get(site.id);
  if (
    other !== undefined &&
    !vectorClose(other, next) &&
    !vectorClose(scale(other, -1), next)
  )
    throw new Error(`"${site.id}" already holds a line that runs another way`);
  if (site.kind === "rein") {
    const side: number = Math.min(line.overhang, line.length - line.overhang);
    if (
      site.length === undefined ||
      site.length / 2 > side + TRANSFORM_TOLERANCE
    )
      throw new Error(
        `"${site.id}" holds ${site.length} m of it, but only ${side} m runs on to one side`,
      );
  }
  held.set(site.id, next);
  return {
    ...site,
    frame: {
      ...site.frame,
      rotation: normalize(
        multiply(shortestArcBetween(old, next), site.frame.rotation),
      ),
    },
  };
}
