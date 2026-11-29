import {
  IAutoMovieBuiltBoundary,
  IAutoMovieBuiltEnvironment,
  IAutoMovieBuiltOpening,
  IAutoMovieBuiltSpace,
  IAutoMoviePlanarPoint,
  type IAutoMovieSpaceObservationStation,
  IAutoMovieSubjectBox,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { compareRenderIds } from "../../render/internal/compareRenderIds";
import { ObservationGeometry } from "./ObservationGeometry";
import { builtConvexCellVertices } from "./builtConvexCellVertices";
import { builtSpaceContainsPoint } from "./builtSpaceContainsPoint";
import { builtSpaceStatesVolume } from "./builtSpaceStatesVolume";
import { builtSpaceVolumeBounds } from "./builtSpaceVolumeBounds";
import { outlineCentroid } from "./outlineCentroid";
import { outlineHull } from "./outlineHull";
import { polygonBounds } from "./polygonBounds";
import { requireBuiltSpace } from "./requireBuiltSpace";

/*
 * The closed interior observation population one logical space owes.
 *
 * Four outward views from the interior centre and four inward views from the
 * corners of the space's own extent read the room's proportion, its junctions,
 * and the parts a single flattering angle hides. One threshold view for every
 * opening on one of the space's boundaries reads the arrival, which is the
 * observation a sweep taken from inside can never substitute for. A space that
 * states no volume is a name rather than a room and owes nothing here.
 *
 * Every returned eye passes the space's numerical containment predicate and
 * stands clear of every obstacle; this is the stated interior-placement check,
 * not proof of visibility or exact-real containment.
 *
 * The interior candidate is the accepted volume-box centre, otherwise the first
 * enumerated cell-corner mean that passes containment. Enumeration does not
 * prove the cell closes a bounded volume. Reading height is the box floor plus
 * the lesser of ObservationGeometry.EyeHeightMeters and half box height.
 * A failed raised probe falls back to the interior candidate, and that point is
 * the anchor every station aims at. Centre views aim along world ±x/±z from the
 * anchor, or from the interior candidate when furniture blocks the anchor.
 * Corner/threshold eyes try the fixed inset ladder toward the anchor.
 * Thresholds start from the profile-box centre or host-face centroid at anchor
 * height. Order is centre, corner, then opening-id-sorted thresholds. Shelled
 * spaces have no cell fallback. Missing bounds/anchor/face, failed eye
 * placement or negligible aim yields null poses; an unknown space throws.
 *
 * An obstacle blocks an eye when it stands through the eye's height and the
 * eye lies inside its plan rectangle or within
 * ObservationGeometry.ObstacleClearanceMeters of it, after Pascal Editor's
 * interior eye (`pascalorg/editor` at `d1a23f1`, MIT License, Copyright (c)
 * 2026 Pascal Group Inc., `wiki/architecture/agent-surfaces.md#L116`), which
 * never stands inside or within 0.3 m of a floor piece standing through the
 * eye's height. A blocked rung passes to the next, so a wardrobe in a corner
 * moves that corner's eye inward. Without obstacles every pose is the one
 * containment alone gives.
 * Parameter environment: Building record holding the space.
 * Parameter spaceId: Logical space to observe.
 * Parameter options: The obstacles the eyes must stay clear of.
 * Returns: Eight interior stations plus one per opening on the space's
 * boundaries, or none for a volume-less space.
 */
export function builtSpaceObservationStations(
  environment: IAutoMovieBuiltEnvironment,
  spaceId: string,
  options: IAutoMovieSpaceObservationStation.IOptions = {},
): IAutoMovieSpaceObservationStation[] {
  const space: IAutoMovieBuiltSpace = requireBuiltSpace(environment, spaceId);
  if (builtSpaceStatesVolume(space) === false) return [];
  const obstacles: readonly IAutoMovieSubjectBox[] = options.obstacles ?? [];
  function placeable(point: IAutoMovieVector3): boolean {
    return builtSpaceContainsPoint(space, point) && clearOf(obstacles, point);
  }
  const bounds: IAutoMovieSubjectBox | null = builtSpaceVolumeBounds(space);
  const interior: IAutoMovieVector3 | null =
    bounds === null ? null : interiorCentre(space, bounds);
  const anchor: IAutoMovieVector3 | null =
    bounds === null || interior === null
      ? null
      : readingAnchor(space, bounds, interior);
  const centre: IAutoMovieVector3 | undefined =
    anchor === null || interior === null
      ? undefined
      : [anchor, interior].find(placeable);
  const stations: IAutoMovieSpaceObservationStation[] = [];
  for (const [id, direction] of CENTRE_VIEWS)
    stations.push({
      id,
      role: "center",
      opening: null,
      pose:
        bounds === null || centre === undefined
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
              placeable,
              { x: bounds[sx].x, y: anchor.y, z: bounds[sz].z },
              anchor,
            ),
    });
  const boundaries: Map<string, IAutoMovieBuiltBoundary> = new Map(
    environment.boundaries.map(
      (
        boundary: IAutoMovieBuiltBoundary,
      ): [string, IAutoMovieBuiltBoundary] => [boundary.id, boundary],
    ),
  );
  const openings: IAutoMovieBuiltOpening[] = environment.openings
    .filter(
      (opening: IAutoMovieBuiltOpening): boolean =>
        boundaries.get(opening.boundary)?.spaces.includes(spaceId) === true,
    )
    .sort(
      (left: IAutoMovieBuiltOpening, right: IAutoMovieBuiltOpening): number =>
        compareRenderIds(left.id, right.id),
    );
  for (const opening of openings) {
    const mouth: IAutoMovieVector3 | null =
      anchor === null
        ? null
        : openingCentre(boundaries.get(opening.boundary)!, opening);
    stations.push({
      id: `threshold-${opening.id}`,
      role: "threshold",
      opening: opening.id,
      pose:
        anchor === null || mouth === null
          ? null
          : settledPose(placeable, { ...mouth, y: anchor.y }, anchor),
    });
  }
  return stations;
}

/*
 * A station's aimed pose, or null when it could not be placed.
 */
type IStationPose = IAutoMovieSpaceObservationStation["pose"];

/*
 * The four outward centre views, along world `-x`, `+x`, `-z` and `+z`.
 */
const CENTRE_VIEWS: readonly (readonly [string, IAutoMovieVector3])[] = [
  ["center-x-minus", { x: -1, y: 0, z: 0 }],
  ["center-x-plus", { x: 1, y: 0, z: 0 }],
  ["center-z-minus", { x: 0, y: 0, z: -1 }],
  ["center-z-plus", { x: 0, y: 0, z: 1 }],
];

/*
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

/*
 * Fractions tried in order when nudging corner and threshold eyes inward.
 */
const INSET_FRACTIONS: readonly number[] = [0.05, 0.1, 0.2, 0.35, 0.5];

/*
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
  return builtSpaceContainsPoint(space, eye) ? eye : interior;
}

/*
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
  if (builtSpaceContainsPoint(space, middle)) return middle;
  // Cell means are candidate interiors; numerical enumeration/averaging does
  // not replace checking the candidate through the space's own predicate.
  for (const cell of space.cells) {
    const vertices: IAutoMovieVector3[] = builtConvexCellVertices(cell);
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
    if (builtSpaceContainsPoint(space, centre)) return centre;
  }
  return null;
}

/*
 * Pull an eye toward the anchor until it lands inside and clear of furniture,
 * then aim it there.
 */
function settledPose(
  placeable: (point: IAutoMovieVector3) => boolean,
  from: IAutoMovieVector3,
  anchor: IAutoMovieVector3,
): IStationPose {
  for (const fraction of INSET_FRACTIONS) {
    const point: IAutoMovieVector3 = AutoMovieEngineVector3.lerp(
      from,
      anchor,
      fraction,
    );
    if (placeable(point)) return aim(point, anchor);
  }
  return null;
}

/*
 * Whether an eye stands clear of every obstacle: none standing through its
 * height holds it inside or within the clearance of its plan rectangle.
 */
function clearOf(
  obstacles: readonly IAutoMovieSubjectBox[],
  eye: IAutoMovieVector3,
): boolean {
  return obstacles.every(
    (box: IAutoMovieSubjectBox): boolean =>
      box.min.y > eye.y ||
      box.max.y < eye.y ||
      Math.hypot(
        Math.max(box.min.x - eye.x, 0, eye.x - box.max.x),
        Math.max(box.min.z - eye.z, 0, eye.z - box.max.z),
      ) > ObservationGeometry.ObstacleClearanceMeters,
  );
}

/*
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

/*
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
  if (opening.profile === undefined) planar = outlineCentroid(face.outline);
  else {
    const box: IOpeningCentreBox = polygonBounds(outlineHull(opening.profile));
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
