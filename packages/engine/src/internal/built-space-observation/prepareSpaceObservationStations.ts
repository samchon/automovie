import type {
  IAutoMovieBuiltBoundary,
  IAutoMovieBuiltEnvironment,
  IAutoMovieBuiltOpening,
  IAutoMovieBuiltSpace,
  IAutoMoviePlanarPoint,
  IAutoMovieSpaceObservationStation,
  IAutoMovieSubjectBox,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineBuiltEnvironment } from "../../architecture/AutoMovieEngineBuiltEnvironment";
import { AutoMovieEngineBuiltEnvironmentWorkflow } from "../../architecture/AutoMovieEngineBuiltEnvironmentWorkflow";
import { AutoMovieEnginePlanarGeometry } from "../../architecture/AutoMovieEnginePlanarGeometry";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { AutoMovieEngineRenderTarget } from "../../render/AutoMovieEngineRenderTarget";
import { builtSpaceStatesVolume } from "../built-space-volume/builtSpaceStatesVolume";
import { readBuiltSpaceVolumeBounds } from "../built-space-volume/readBuiltSpaceVolumeBounds";
import { ObservationGeometry } from "./ObservationGeometry";
import { observationEye } from "./observationEye";

/**
 * The four outward centre views, along world `-x`, `+x`, `-z` and `+z`.
 */
const CENTRE_VIEWS: readonly (readonly [string, IAutoMovieVector3])[] = [
  ["center-x-minus", { x: -1, y: 0, z: 0 }],
  ["center-x-plus", { x: 1, y: 0, z: 0 }],
  ["center-z-minus", { x: 0, y: 0, z: -1 }],
  ["center-z-plus", { x: 0, y: 0, z: 1 }],
];

/**
 * The four inward corner views, by which box corner each starts from.
 */
const CORNER_VIEWS: readonly (readonly [
  string,
  "min" | "max",
  "min" | "max",
])[] = [
  ["corner-x-minus-z-minus", "min", "min"],
  ["corner-x-minus-z-plus", "min", "max"],
  ["corner-x-plus-z-minus", "max", "min"],
  ["corner-x-plus-z-plus", "max", "max"],
];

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
  const space: IAutoMovieBuiltSpace = AutoMovieEngineBuiltEnvironmentWorkflow.requireSpace(
    environment,
    spaceId,
  );
  if (builtSpaceStatesVolume(space) === false) return [];
  const obstacles: readonly IAutoMovieSubjectBox[] = options.obstacles ?? [];
  const bounds: IAutoMovieSubjectBox | null = readBuiltSpaceVolumeBounds(space);
  const interior: IAutoMovieVector3 | null =
    bounds === null ? null : interiorCentre(space, bounds);
  const anchor: IAutoMovieVector3 | null =
    bounds === null || interior === null
      ? null
      : readingAnchor(space, bounds, interior);
  // The centre eye is the anchor itself or nothing: moving it would leave the
  // stated reading height or the point every station aims at.
  const centre: IAutoMovieVector3 | null =
    anchor === null
      ? null
      : observationEye({
          space,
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
      obstacles,
      from,
      to,
      reach: ObservationGeometry.ReachFraction,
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
              AutoMovieEngineVector3.add(
                centre,
                AutoMovieEngineVector3.scale(
                  direction,
                  Math.max(
                    bounds.max.x - bounds.min.x,
                    bounds.max.z - bounds.min.z,
                    ObservationGeometry.ProbeMeters,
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
        AutoMovieEngineRenderTarget.compareAutoMovieRenderIds(left.id, right.id),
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

/**
 * A station's aimed pose, or null when it could not be placed.
 */
type IStationPose = IAutoMovieSpaceObservationStation["pose"];

/**
 * The point every interior station is measured against, at reading height.
 *
 * The eye stands at reading height above the space's own floor, and a space
 * whose stated volume narrows with height can leave that point outside itself,
 * so the interior point it was derived from is kept as the fallback.
 */
function readingAnchor(
  space: IAutoMovieBuiltSpace,
  bounds: IAutoMovieSubjectBox,
  interior: IAutoMovieVector3,
): IAutoMovieVector3 {
  const eye: IAutoMovieVector3 = {
    ...interior,
    y:
      bounds.min.y +
      Math.min(
        ObservationGeometry.EyeHeightMeters,
        (bounds.max.y - bounds.min.y) / 2,
      ),
  };
  return AutoMovieEngineBuiltEnvironment.spaceContainsPoint(space, eye)
    ? eye
    : interior;
}

/**
 * An interior point of the space, or null when none is found.
 */
function interiorCentre(
  space: IAutoMovieBuiltSpace,
  bounds: IAutoMovieSubjectBox,
): IAutoMovieVector3 | null {
  const middle: IAutoMovieVector3 = {
    x: (bounds.min.x + bounds.max.x) / 2,
    y: (bounds.min.y + bounds.max.y) / 2,
    z: (bounds.min.z + bounds.max.z) / 2,
  };
  if (AutoMovieEngineBuiltEnvironment.spaceContainsPoint(space, middle)) return middle;
  // Cell means are candidate interiors; numerical enumeration/averaging does
  // not replace checking the candidate through the space's own predicate.
  for (const cell of space.cells) {
    const vertices: IAutoMovieVector3[] = AutoMovieEngineBuiltEnvironment.convexCellVertices(
      cell,
    );
    if (vertices.length === 0) continue;
    const centre: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      vertices.reduce(
        (
          sum: IAutoMovieVector3,
          vertex: IAutoMovieVector3,
        ): IAutoMovieVector3 => AutoMovieEngineVector3.add(sum, vertex),
        { x: 0, y: 0, z: 0 },
      ),
      1 / vertices.length,
    );
    if (AutoMovieEngineBuiltEnvironment.spaceContainsPoint(space, centre)) return centre;
  }
  return null;
}

/**
 * Aim one station at a target, or refuse it when the two coincide.
 */
function aim(
  position: IAutoMovieVector3,
  target: IAutoMovieVector3,
): IStationPose {
  const offset: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    target,
    position,
  );
  const length: number = AutoMovieEngineVector3.length(offset);
  if (length <= ObservationGeometry.Epsilon) return null;
  return {
    position,
    direction: AutoMovieEngineVector3.scale(offset, 1 / length),
    target,
  };
}

/**
 * World centre of one opening's void, or of its host face when uncut, or null
 * when the host boundary states no face to place it on.
 */
function openingCentre(
  boundary: IAutoMovieBuiltBoundary,
  opening: IAutoMovieBuiltOpening,
): IAutoMovieVector3 | null {
  const face: IAutoMovieBuiltBoundary["face"] = boundary.face;
  if (face === undefined) return null;
  let planar: IAutoMoviePlanarPoint;
  if (opening.profile === undefined) planar = AutoMovieEnginePlanarGeometry.outlineCentroid(face.outline);
  else {
    const box: IOpeningCentreBox = AutoMovieEnginePlanarGeometry.polygonBounds(
      AutoMovieEnginePlanarGeometry.outlineHull(opening.profile),
    );
    planar = { x: (box.min.x + box.max.x) / 2, y: (box.min.y + box.max.y) / 2 };
  }
  return AutoMovieEngineVector3.add(
    face.origin,
    AutoMovieEngineQuaternion.rotateVector(face.rotation, {
      x: planar.x,
      y: planar.y,
      z: 0,
    }),
  );
}

interface IOpeningCentreBox {
  min: IAutoMoviePlanarPoint;
  max: IAutoMoviePlanarPoint;
}
