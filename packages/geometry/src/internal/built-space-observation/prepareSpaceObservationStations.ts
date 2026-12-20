import { AutoMovieGeometryText } from "../../text/AutoMovieGeometryText";
import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import type {
  IAutoMovieBuiltBoundary,
  IAutoMovieBuiltEnvironment,
  IAutoMovieBuiltOpening,
  IAutoMovieBuiltSpace,
  IAutoMovieSpaceObservationStation,
  IAutoMovieSubjectBox,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  builtSpaceStatesVolume,
} from "../built-space-volume/builtSpaceStatesVolume";
import {
  prepareBuiltSpaceContainment,
} from "../built-space-volume/prepareBuiltSpaceContainment";
import {
  readBuiltSpaceVolumeBounds,
} from "../built-space-volume/readBuiltSpaceVolumeBounds";
import { requireBuiltSpace } from "../built-space-volume/requireBuiltSpace";

import { CENTRE_VIEWS } from "./CENTRE_VIEWS";
import { CORNER_VIEWS } from "./CORNER_VIEWS";
import type { IStationPose } from "./IStationPose";
import { PROBE_METERS } from "./PROBE_METERS";
import { REACH_FRACTION } from "./REACH_FRACTION";
import { aim } from "./aim";
import { interiorCentre } from "./interiorCentre";
import { observationEye } from "./observationEye";
import { openingCentre } from "./openingCentre";
import { readingAnchor } from "./readingAnchor";

const compareCodeUnits = AutoMovieGeometryText.compareCodeUnits;
const add = AutoMovieGeometryVector3.add;
const scale = AutoMovieGeometryVector3.scale;

/**
 * Place an ordered population of observations in one logical space.
 *
 * Four outward views from the interior centre and four inward views from the
 * corners of the space's own extent read the room's proportion, its
 * junctions, and the parts a single flattering angle hides. One threshold
 * view for every opening on one of the space's boundaries reads the arrival,
 * which is the observation a sweep taken from inside can never substitute
 * for. A space that states no volume is a name rather than a room and owes
 * nothing here.
 *
 * Every returned eye is placeable: it passes the space's numerical
 * containment predicate, stands at least 0.25 m in plan from the boundary of
 * the space's section at the eye's height, and at least 0.3 m in plan from
 * every stated obstacle standing through that height (its bottom at or below
 * the eye, its top at or above it). These are Pascal Editor's interior eye
 * clearances from a room's outline and from a tall piece. This is the stated
 * interior-placement check, not proof of visibility or exact-real
 * containment.
 *
 * The interior candidate is the accepted volume-box centre, otherwise the
 * first enumerated cell-corner mean that passes containment. Enumeration does
 * not prove the cell closes a bounded volume. Reading height is the box floor
 * plus the lesser of 1.6 m and half box height. A failed raised probe falls
 * back to the interior candidate, and that point is the anchor every station
 * aims at. Centre views stand at the anchor and aim along world ±x/±z; when
 * the anchor is not placeable they have null poses rather than an eye moved
 * off it. A corner or threshold eye is the placeable point nearest its start
 * on the level segment toward the anchor, within 0.8 of the way (Pascal
 * Editor's reach from a corner toward a room's middle), computed in closed
 * form rather than sampled. In a clear box room a corner eye therefore stands
 * where it first comes 0.25 m from both walls, a wardrobe in a corner moves
 * that eye to exactly 0.3 m past the wardrobe, and a wardrobe filling a small
 * room leaves its stations with null poses. Thresholds start from the
 * profile-box centre or host-face centroid at anchor height. Order is centre,
 * corner, then opening-id-sorted thresholds. Shelled spaces have no cell
 * fallback. Missing bounds/anchor/face, no placeable eye or negligible aim
 * yields null poses; an unknown space throws. Without obstacles every pose is
 * the one the space alone gives.
 *
 * @param environment Building record holding the space.
 * @param spaceId Logical space to observe.
 * @param options The world boxes of the staged pieces the eyes must stay
 *   clear of; omitted, none.
 * @returns Eight interior stations plus one per opening on the space's
 *   boundaries, or none for a volume-less space.
 */
export function prepareSpaceObservationStations(
  environment: IAutoMovieBuiltEnvironment,
  spaceId: string,
  options: IAutoMovieSpaceObservationStation.IOptions = {},
): IAutoMovieSpaceObservationStation[] {
  const space: IAutoMovieBuiltSpace = requireBuiltSpace(environment, spaceId);
  if (builtSpaceStatesVolume(space) === false) return [];
  const obstacles: readonly IAutoMovieSubjectBox[] = options.obstacles ?? [];
  const bounds: IAutoMovieSubjectBox | null = readBuiltSpaceVolumeBounds(space);
  const contains: (point: IAutoMovieVector3) => boolean = prepareBuiltSpaceContainment(
    space,
  );
  const interior: IAutoMovieVector3 | null =
    bounds === null ? null : interiorCentre(space, bounds, contains);
  const anchor: IAutoMovieVector3 | null =
    bounds === null || interior === null
      ? null
      : readingAnchor(contains, bounds, interior);
  // The centre eye is the anchor itself or nothing: moving it would leave the
  // stated reading height or the point every station aims at.
  const centre: IAutoMovieVector3 | null =
    anchor === null
      ? null
      : observationEye({
          space,
          contains,
          obstacles,
          from: anchor,
          to: anchor,
          reach: 0,
        });
  // The eye nearest its start on the way to the anchor, aimed at the anchor.
  function settledPose(
    from: IAutoMovieVector3,
    to: IAutoMovieVector3,
  ): IStationPose {
    const eye: IAutoMovieVector3 | null = observationEye({
      space,
      contains,
      obstacles,
      from,
      to,
      reach: REACH_FRACTION,
    });
    return eye === null ? null : aim(eye, to);
  }
  const stations: IAutoMovieSpaceObservationStation[] = [];
  for (const [id, direction] of CENTRE_VIEWS)
    stations.push({
      id,
      role: "center",
      opening: null,
      pose:
        bounds === null || centre === null
          ? null
          : aim(
              centre,
              add(
                centre,
                scale(
                  direction,
                  Math.max(
                    bounds.max.x - bounds.min.x,
                    bounds.max.z - bounds.min.z,
                    PROBE_METERS,
                  ),
                ),
              ),
            ),
    });
  for (const [id, sx, sz] of CORNER_VIEWS)
    stations.push({
      id,
      role: "corner",
      opening: null,
      pose:
        bounds === null || anchor === null
          ? null
          : settledPose(
              { x: bounds[sx].x, y: anchor.y, z: bounds[sz].z },
              anchor,
            ),
    });
  const boundaryOf = (id: string): IAutoMovieBuiltBoundary | undefined =>
    environment.boundaries.find(
      (boundary: IAutoMovieBuiltBoundary): boolean => boundary.id === id,
    );
  const openings: IAutoMovieBuiltOpening[] = environment.openings
    .filter(
      (opening: IAutoMovieBuiltOpening): boolean =>
        boundaryOf(opening.boundary)?.spaces.includes(spaceId) === true,
    )
    .sort(
      (left: IAutoMovieBuiltOpening, right: IAutoMovieBuiltOpening): number =>
        compareCodeUnits(left.id, right.id),
    );
  for (const opening of openings) {
    const mouth: IAutoMovieVector3 | null =
      anchor === null
        ? null
        : openingCentre(boundaryOf(opening.boundary)!, opening);
    stations.push({
      id: `threshold-${opening.id}`,
      role: "threshold",
      opening: opening.id,
      pose:
        anchor === null || mouth === null
          ? null
          : settledPose({ ...mouth, y: anchor.y }, anchor),
    });
  }
  return stations;
}
