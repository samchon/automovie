import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import { rotateVector } from "../rotation/quaternion";
import type { ILooseSite } from "./ILooseSite";
import type { ILooseSitePlace } from "./ILooseSitePlace";
import { fitLooseSurface } from "./fitLooseSurface";
import { sumPoints } from "./sumPoints";
import { turnLooseCord } from "./turnLooseCord";

/**
 * Tell where a site on loose matter is and how it moves. Its place is the weighted mean of
 * the points that carry it.
 *
 * At rest the site has the attitude that the rig states in the axes of the part. In a sheet
 * and in a volume it turns by the rotation nearest to how the points around it have moved since. The
 * points of a cord say nothing of its twist, so there it turns by the least turn from the direction
 * of the cord at rest, carried by the root of the body, to its direction now.
 *
 * @param places World places of the points of the site, x, y, z of each, in their order.
 * @param speeds Their velocities in metres per second, or null for the pose alone.
 * @param root Attitude and turning speed of the root link of the body, in which the part was
 *   stated at rest.
 * @returns `null` where no single attitude is nearest.
 * @reference M. Müller, B. Heidelberger, M. Teschner, M. Gross, "Meshless deformations based
 *   on shape matching", ACM TOG 24(3), 2005: the attitude of a group of points as the
 *   rotation nearest to the sum of the products of their places now and at rest.
 */
export function placeLooseSite(
  site: ILooseSite,
  places: Float64Array,
  speeds: null,
  root: { readonly rotation: IAutoMovieQuaternion },
): Pick<ILooseSitePlace, "at"> | null;
export function placeLooseSite(
  site: ILooseSite,
  places: Float64Array,
  speeds: Float64Array,
  root: { readonly rotation: IAutoMovieQuaternion; readonly angular: IAutoMovieVector3 },
): ILooseSitePlace | null;
export function placeLooseSite(
  site: ILooseSite,
  places: Float64Array,
  speeds: Float64Array | null,
  root: { readonly rotation: IAutoMovieQuaternion; readonly angular?: IAutoMovieVector3 },
): Pick<ILooseSitePlace, "at"> | ILooseSitePlace | null {
  const position: IAutoMovieVector3 = sumPoints(places, site.weights);
  let spin: IAutoMovieVector3 | undefined;
  let turn: IAutoMovieQuaternion;
  if (site.tangent) {
    const turned: ReturnType<typeof turnLooseCord> = turnLooseCord(
      rotateVector(root.rotation, sumPoints(site.rest, site.tangent)),
      sumPoints(places, site.tangent),
    );
    if (!turned) return null;
    turn = AutoMovieGeometryQuaternion.multiply(turned.turn(), root.rotation);
    if (speeds)
      spin = turned.spin(
        sumPoints(speeds, site.tangent),
        AutoMovieGeometryVector3.scale(root.angular!, AutoMovieGeometryQuaternion.DEG2RAD),
      );
  } else {
    const fit: ReturnType<typeof fitLooseSurface> = fitLooseSurface(
      places,
      site.rest,
    );
    if (!fit) return null;
    turn = fit.rotation;
    if (speeds) spin = fit.speed(speeds);
  }
  const at: ILooseSitePlace["at"] = {
    position,
    rotation: AutoMovieGeometryQuaternion.normalize(
      AutoMovieGeometryQuaternion.multiply(turn, site.rotation),
    ),
  };
  if (!speeds || !spin) return { at };
  return {
    at,
    velocity: {
      linear: sumPoints(speeds, site.weights),
      angular: AutoMovieGeometryVector3.scale(
        spin,
        1 / AutoMovieGeometryQuaternion.DEG2RAD,
      ),
    },
  };
}
