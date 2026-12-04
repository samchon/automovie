import {
  type AutoMovieBuiltPlacementBasis,
  type IAutoMovieBoundaryFace,
  type IAutoMovieBoundaryWallCut,
  type IAutoMovieBuildingObservationCensus,
  type IAutoMovieBuildingUnit,
  type IAutoMovieBuiltBoundary,
  type IAutoMovieBuiltConnector,
  type IAutoMovieBuiltElement,
  type IAutoMovieBuiltEnvelopeCorner,
  type IAutoMovieBuiltEnvelopeFace,
  type IAutoMovieBuiltEnvironment,
  type IAutoMovieBuiltEnvironmentPlacementBounds,
  type IAutoMovieBuiltEnvironmentPlacementOverlap,
  type IAutoMovieBuiltEnvironmentPlacementOverlapSweep,
  type IAutoMovieBuiltEnvironmentSupportStatus,
  type IAutoMovieBuiltEnvironmentSupportSweep,
  type IAutoMovieBuiltFloatingBody,
  type IAutoMovieBuiltOpening,
  type IAutoMovieBuiltPlacementBody,
  type IAutoMovieBuiltPlacementBodyLocator,
  type IAutoMovieBuiltPlacementBounds,
  type IAutoMovieBuiltPlacementOverlapPair,
  type IAutoMovieBuiltPlacementOverlapReport,
  type IAutoMovieBuiltPlacementOverlapResult,
  type IAutoMovieBuiltPlacementSupportLocator,
  type IAutoMovieBuiltPopulation,
  type IAutoMovieBuiltSpace,
  type IAutoMovieBuiltSupportResult,
  type IAutoMovieBuiltSupportSweepReport,
  type IAutoMovieBuiltSurface,
  type IAutoMovieCarriageValue,
  type IAutoMovieConnectorCarriage,
  type IAutoMovieConnectorCarriagePlacement,
  type IAutoMovieConnectorGeometry,
  type IAutoMovieConnectorLanding,
  type IAutoMovieConnectorLandingAt,
  type IAutoMovieConnectorSection,
  type IAutoMovieConnectorSectionAt,
  type IAutoMovieConnectorState,
  type IAutoMovieConnectorStation,
  type IAutoMovieConstraintViolation,
  type IAutoMovieConvexSpaceCell,
  type IAutoMovieExplicitInstanceTransform,
  type IAutoMovieFootprint,
  type IAutoMovieInstanceSetDesign,
  type IAutoMovieInstanceSetLayoutGrid,
  type IAutoMovieInstanceSetLayoutLattice,
  type IAutoMovieMeshWinding,
  type IAutoMovieModel,
  type IAutoMovieMovablePanel,
  type IAutoMovieOpeningPanelPlacement,
  type IAutoMovieOpeningSweep,
  type IAutoMovieOperationState,
  type IAutoMoviePanelValue,
  type IAutoMoviePlanarPoint,
  type IAutoMoviePropSupportFace,
  type IAutoMovieQuaternion,
  type IAutoMovieSpaceObservationStation,
  type IAutoMovieSpaceShell,
  type IAutoMovieSubjectBox,
  type IAutoMovieTravelMotion,
  type IAutoMovieVector3,
  type IAutoMovieViolationAppendSink,
  type IAutoMovieViolationCollector,
  type IAutoMovieWallOpening,
} from "@automovie/interface";

import { AutoMovieEngineFraming } from "../film/AutoMovieEngineFraming";
import { AutoMovieEngineProp } from "../film/AutoMovieEngineProp";
import { AutoMovieEngineGeometry } from "../geometry/AutoMovieEngineGeometry";
import { AutoMovieEngineMatrix4 } from "../math/AutoMovieEngineMatrix4";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEngineRenderTarget } from "../render/AutoMovieEngineRenderTarget";
import { AutoMovieEngineSpace } from "../space";
import { AutoMovieEngineViolationCollector } from "../validation/AutoMovieEngineViolationCollector";
import { AutoMovieEngineArchitecture } from "./AutoMovieEngineArchitecture";
import { AutoMovieEngineBuiltEnvironmentWorkflow } from "./AutoMovieEngineBuiltEnvironmentWorkflow";
import { AutoMovieEngineBuiltPlanarEpsilon } from "./AutoMovieEngineBuiltPlanarEpsilon";
import { AutoMovieEngineEnvelopeFacadeLimit } from "./AutoMovieEngineEnvelopeFacadeLimit";
import { AutoMovieEngineFullTurnEpsilon } from "./AutoMovieEngineFullTurnEpsilon";
import { AutoMovieEnginePlanarGeometry } from "./AutoMovieEnginePlanarGeometry";
import { AutoMovieEngineSupportTolerance } from "./AutoMovieEngineSupportTolerance";
import { ObservationGeometry } from "./internal/ObservationGeometry";
import { builtSpaceContainmentSlack } from "./internal/builtSpaceContainmentSlack";
import { observationEye } from "./internal/observationEye";

/*
 * The world up axis every population heading turns about.
 */
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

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

/** Public operations for Auto Movie Engine Built Environment. */
export namespace AutoMovieEngineBuiltEnvironment {
  /**
   * Turn one boundary's declared face into the wall panel a mesh kernel can
   * cut.
   *
   * This is the join that stops the declared opening and the modelled hole from
   * being two unrelated facts: the returned voids carry the architectural
   * opening's own id, so `buildWall` cuts the wall against the same records
   * validation held inside the face.
   *
   * The rectangular kernel receives the bounds of the shared straight
   * arc-envelope ring, which can overstate an arched opening's profile-axis
   * extent. A concave face likewise becomes its bounding panel. Distinct void
   * outlines can therefore have overlapping rectangle proxies that the kernel
   * refuses by name; callers needing curved cuts must compose the profile
   * geometry separately.
   *
   * Void positions are measured in metres from the panel's lower-left corner in
   * the face's own planar frame, voids follow record order, and an opening
   * without a profile contributes no void. Throws when the boundary does not
   * exist or declares no face.
   */
  export function boundaryWallCut(
    environment: IAutoMovieBuiltEnvironment,
    boundaryId: string,
  ): IAutoMovieBoundaryWallCut {
    const boundary: IAutoMovieBuiltBoundary | undefined =
      environment.boundaries.find(
        (candidate: IAutoMovieBuiltBoundary): boolean =>
          candidate.id === boundaryId,
      );
    if (boundary === undefined)
      throw new Error(
        `built environment "${environment.id}" has no boundary "${boundaryId}"`,
      );
    const face: IAutoMovieBuiltBoundary["face"] = boundary.face;
    if (face === undefined)
      throw new Error(
        `boundary "${boundaryId}" of built environment "${environment.id}" declares no face to cut`,
      );
    const bounds: IBuiltBoundaryWallCutBounds = AutoMovieEnginePlanarGeometry.polygonBounds(
      face.outline,
    );
    const openings: IAutoMovieWallOpening[] = [];
    for (const opening of environment.openings) {
      if (opening.boundary !== boundaryId || opening.profile === undefined)
        continue;
      const hole: IBuiltBoundaryWallCutHole = AutoMovieEnginePlanarGeometry.polygonBounds(
        AutoMovieEnginePlanarGeometry.outlineHull(opening.profile),
      );
      openings.push({
        id: opening.id,
        x: hole.min.x - bounds.min.x,
        y: hole.min.y - bounds.min.y,
        width: hole.max.x - hole.min.x,
        height: hole.max.y - hole.min.y,
      });
    }
    return {
      width: bounds.max.x - bounds.min.x,
      height: bounds.max.y - bounds.min.y,
      depth: face.thickness,
      origin: AutoMovieEngineVector3.add(
        face.origin,
        AutoMovieEngineQuaternion.rotateVector(face.rotation, {
          x: (bounds.min.x + bounds.max.x) / 2,
          y: (bounds.min.y + bounds.max.y) / 2,
          z: 0,
        }),
      ),
      rotation: face.rotation,
      openings,
    };
  }

  /**
   * Where a run's carriages stand, in world space, at one named state.
   *
   * Omitting the state answers for the state the record itself stands in, which
   * is the placement {@link lowerBuiltEnvironment} stages. Naming another one
   * answers for that state without editing the record, so a shot can ask where
   * the car would be at the top landing while the design still holds it at the
   * bottom. Naming a state applies it to every opening and run that declares a
   * state with that id, and a member without such a state stands at rest, as
   * {@link builtEnvironmentWorldMatrices} states. The space each carriage serves
   * is handed back beside its placement, because "where the car is" and "which
   * floor that is" are one answer and making a caller rejoin them invites two.
   *
   * One placement per carriage in authored order. A connector without an
   * operation answers an empty list, and `serves` is null when the state names
   * no served space for that carriage. Throws when the connector does not
   * exist, the named state is not one of its states, or a carriage's element is
   * missing from the record.
   */
  export function connectorCarriagePlacements(
    environment: IAutoMovieBuiltEnvironment,
    connectorId: string,
    stateId?: string,
  ): IAutoMovieConnectorCarriagePlacement[] {
    const connector: IAutoMovieBuiltConnector = AutoMovieEngineBuiltEnvironmentWorkflow.requireConnector(
      environment,
      connectorId,
    );
    const operation: IAutoMovieBuiltConnector["operation"] = connector.operation;
    if (operation === undefined) return [];
    const wanted: string = stateId ?? operation.state;
    const state: IAutoMovieConnectorState | undefined = operation.states.find(
      (candidate: IAutoMovieConnectorState): boolean => candidate.id === wanted,
    );
    if (stateId !== undefined && state === undefined)
      throw new Error(
        `connector "${connectorId}" of built environment "${environment.id}" has no operating state "${stateId}"`,
      );
    const matrices: number[][] = environmentWorldMatrices(environment, stateId);
    return operation.carriages.map(
      (
        carriage: IAutoMovieConnectorCarriage,
      ): IAutoMovieConnectorCarriagePlacement => {
        const matrix: number[] | undefined =
          matrices[
            environment.elements.findIndex(
              (element: IAutoMovieBuiltElement): boolean =>
                element.id === carriage.element,
            )
          ];
        if (matrix === undefined)
          throw new Error(
            `built environment "${environment.id}" has no element "${carriage.element}" for carriage "${carriage.id}"`,
          );
        const world: IBuiltConnectorCarriagePlacementsWorld =
          AutoMovieEngineMatrix4.decompose(matrix);
        return {
          carriage: carriage.id,
          element: carriage.element,
          node: `${environment.id}/${carriage.element}`,
          position: world.position,
          rotation: AutoMovieEngineQuaternion.normalize(world.rotation),
          scale: world.scale,
          serves:
            (state?.carriages ?? []).find(
              (entry: IAutoMovieCarriageValue): boolean =>
                entry.carriage === carriage.id,
            )?.serves ?? null,
        };
      },
    );
  }

  /**
   * Measure one connector's traversal shape: climb, run, length, slope,
   * stations.
   *
   * A station's facing is answered as authored or as `null`, never as a heading
   * this function invented. A connector that declared no orientation has no
   * orientation, and saying so is what keeps a later analysis from reading a
   * derived guess as a design decision.
   *
   * Run is the horizontal (`x`, `z`) length of the route polyline and rise its
   * signed `y` change between the end points, both in metres; length is the 3D
   * polyline length. Stations and landings are placed by arc-length fraction,
   * so a landing on an unevenly spaced route stands where its author put it,
   * exactly as a connector section is placed. Throws when the connector does
   * not exist or its route has fewer than two points or zero length.
   */
  export function connectorGeometry(
    environment: IAutoMovieBuiltEnvironment,
    connectorId: string,
  ): IAutoMovieConnectorGeometry {
    const connector: IAutoMovieBuiltConnector = AutoMovieEngineBuiltEnvironmentWorkflow.requireConnector(
      environment,
      connectorId,
    );
    const route: readonly IAutoMovieVector3[] = connector.route;
    const cumulative: number[] = [0];
    let run: number = 0;
    for (let index: number = 0; index + 1 < route.length; ++index) {
      const delta: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        route[index + 1]!,
        route[index]!,
      );
      run += Math.hypot(delta.x, delta.z);
      cumulative.push(
        cumulative[index]! + AutoMovieEngineVector3.length(delta),
      );
    }
    const total: number = cumulative[cumulative.length - 1]!;
    if (route.length < 2 || total === 0)
      throw new Error(
        `connector "${connectorId}" of built environment "${environment.id}" has no measurable route`,
      );
    const rise: number = route[route.length - 1]!.y - route[0]!.y;
    return {
      rise,
      run,
      length: total,
      slope: Math.atan2(Math.abs(rise), run),
      stations: route.map(
        (
          position: IAutoMovieVector3,
          index: number,
        ): IAutoMovieConnectorStation => ({
          position,
          rotation: connector.orientations?.[index] ?? null,
          at: cumulative[index]! / total,
        }),
      ),
      landings: (connector.landings ?? []).map(
        (landing: IAutoMovieConnectorLanding): IAutoMovieConnectorLandingAt => ({
          space: landing.space,
          at: landing.at,
          position: routePointAt(route, cumulative, landing.at * total),
        }),
      ),
    };
  }

  /**
   * The usable section of one connector record, or null when it states none.
   *
   * This is the record-addressed form {@link builtConnectorSectionAt} answers
   * through. A caller already holding the record reads it here rather than
   * resolving an id a second time, because a work carrying two connectors under
   * one id would otherwise be sectioned against whichever one was declared
   * first, a contradiction validation refuses by name and one this function has
   * no business re-deciding. The route parameter is not range-checked here; the
   * id-addressed form owns that guard.
   *
   * A connector without `sections` answers its constant `width` and
   * `clearHeight`, or null when either is absent. A varying section is read as
   * linear between the two stations bracketing the fraction. Past the last
   * station it holds that station's values, and before the first it extends the
   * first segment's line, which validation rules out by starting stations at
   * `0`. Widths and clear heights are in metres.
   */
  export function connectorSection(
    connector: IAutoMovieBuiltConnector,
    at: number,
  ): IAutoMovieConnectorSectionAt | null {
    const sections: readonly IAutoMovieConnectorSection[] =
      connector.sections ?? [];
    if (sections.length === 0)
      return connector.width === undefined || connector.clearHeight === undefined
        ? null
        : { width: connector.width, clearHeight: connector.clearHeight };
    let index: number = 0;
    while (index + 1 < sections.length && sections[index + 1]!.at <= at)
      index += 1;
    const from: IAutoMovieConnectorSection = sections[index]!;
    const to: IAutoMovieConnectorSection = sections[index + 1] ?? from;
    const span: number = to.at - from.at;
    const ratio: number = span <= 0 ? 0 : (at - from.at) / span;
    return {
      width: from.width + (to.width - from.width) * ratio,
      clearHeight: from.clearHeight + (to.clearHeight - from.clearHeight) * ratio,
    };
  }

  /**
   * The usable section of a connector at one arc-length fraction of its route.
   *
   * A constant section answers the same pair everywhere; a varying one is read
   * as the piecewise-linear function its stations describe, so a corridor that
   * narrows between two stations narrows evenly rather than in a step nothing
   * declared.
   *
   * Widths and clear heights are in metres. Throws when the connector does not
   * exist, when `at` is non-finite or outside `[0, 1]`, and when the connector
   * states no section.
   */
  export function connectorSectionAt(
    environment: IAutoMovieBuiltEnvironment,
    connectorId: string,
    at: number,
  ): IAutoMovieConnectorSectionAt {
    const connector: IAutoMovieBuiltConnector = AutoMovieEngineBuiltEnvironmentWorkflow.requireConnector(
      environment,
      connectorId,
    );
    if (at < 0 || at > 1)
      throw new Error(
        `connector "${connectorId}" of built environment "${environment.id}" can only be sectioned within [0, 1], but was asked at ${at}`,
      );
    const section: IAutoMovieConnectorSectionAt | null = connectorSection(
      connector,
      at,
    );
    if (section === null)
      throw new Error(
        `connector "${connectorId}" of built environment "${environment.id}" states no usable section`,
      );
    return section;
  }

  /**
   * The spaces one connector serves, in the order its own route reaches them.
   *
   * A run stops at its `from` space, at every landing in declared order, and at
   * its `to` space. Adjacency, space-connector lookup and the building census
   * all read a run's stops through this one list, so a landing counts as a stop
   * in every answer or in none. Landings are not re-sorted by `at`; validation
   * requires them in route order.
   */
  export function connectorStops(
    connector: IAutoMovieBuiltConnector,
  ): string[] {
    return [
      connector.from,
      ...(connector.landings ?? []).map(
        (landing: IAutoMovieConnectorLanding): string => landing.space,
      ),
      connector.to,
    ];
  }

  /**
   * The corner points of one convex cell's own half-space intersection.
   *
   * A cell is stated as the planes that cut it rather than as the shape those
   * planes leave, so every question about where the room actually is starts by
   * solving them. Each triple of planes meets at one point when their normals
   * are independent, and the point belongs to the cell when every other plane
   * admits it. Unbounded cells simply produce fewer points, which is the honest
   * answer for a half-space that closes nothing.
   *
   * Planes are normalized first, a plane whose normal is shorter than
   * {@link ObservationGeometry.Epsilon} is ignored, a triple whose normals'
   * determinant is within that tolerance of zero yields no point, a point
   * outside any plane by more than it is dropped, and corners closer than it
   * are merged. Points are world-space in metres, in the order their first
   * plane triple was found.
   */
  export function convexCellVertices(
    cell: IAutoMovieConvexSpaceCell,
  ): IAutoMovieVector3[] {
    const planes: IPlane[] = [];
    for (const plane of cell.planes) {
      const unit: IPlane | null = unitPlane(plane);
      if (unit !== null) planes.push(unit);
    }
    const vertices: IAutoMovieVector3[] = [];
    for (let i: number = 0; i < planes.length; i++)
      for (let j: number = i + 1; j < planes.length; j++)
        for (let k: number = j + 1; k < planes.length; k++) {
          const a: IPlane = planes[i]!;
          const b: IPlane = planes[j]!;
          const c: IPlane = planes[k]!;
          const bc: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
            b.normal,
            c.normal,
          );
          const determinant: number = AutoMovieEngineVector3.dot(a.normal, bc);
          if (Math.abs(determinant) <= ObservationGeometry.Epsilon) continue;
          const point: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
            AutoMovieEngineVector3.add(
              AutoMovieEngineVector3.add(
                AutoMovieEngineVector3.scale(bc, a.offset),
                AutoMovieEngineVector3.scale(
                  AutoMovieEngineVector3.cross(c.normal, a.normal),
                  b.offset,
                ),
              ),
              AutoMovieEngineVector3.scale(
                AutoMovieEngineVector3.cross(a.normal, b.normal),
                c.offset,
              ),
            ),
            1 / determinant,
          );
          if (
            planes.some(
              (plane: IPlane): boolean =>
                AutoMovieEngineVector3.dot(plane.normal, point) >
                plane.offset + ObservationGeometry.Epsilon,
            )
          )
            continue;
          if (
            vertices.some(
              (known: IAutoMovieVector3): boolean =>
                AutoMovieEngineVector3.length(AutoMovieEngineVector3.subtract(known, point)) <=
                ObservationGeometry.Epsilon,
            )
          )
            continue;
          vertices.push(point);
        }
    return vertices;
  }

  /**
   * The ids of some elements and of every element below them through `parent`
   * links.
   *
   * The roots are always included, even when no declared element carries them,
   * so the caller decides whether an undeclared root is an error. A parent
   * cycle in an unvalidated record terminates, because each id enters the set
   * once. The set's iteration order is breadth-first discovery order from the
   * roots in the order given.
   *
   * @param elements Every element of one environment.
   * @param roots Element ids to start from.
   * @returns The roots and all their descendants.
   */
  export function elementSubtree(
    elements: readonly IAutoMovieBuiltElement[],
    roots: readonly string[],
  ): string[] {
    const queue: string[] = roots.filter(
      (id: string, index: number): boolean => roots.indexOf(id) === index,
    );
    for (let index: number = 0; index < queue.length; ++index)
      for (const element of elements)
        if (
          element.parent === queue[index]! &&
          !queue.includes(element.id)
        )
          queue.push(element.id);
    return queue;
  }

  /**
   * Proximity-based corner records among already placed envelope facades.
   *
   * Only non-parallel `facade` pairs of one building qualify. Vertex proximity
   * within the thicker separation plus numeric slack supplies an allowance
   * rather than proof of a shared edge. The position averages approximately
   * nearest vertex-pair midpoints; it equals a shared edge midpoint only when
   * those pairs describe its ends. Boundary ids fix pair order. The first
   * probe-oriented normal's sign toward the second centroid determines
   * exterior/reentrant; negligible direction or dot product skips an unreadable
   * pair. Results sort by id.
   *
   * {@link builtEnvironmentEnvelopeCorners} answers for a whole environment, and
   * the building census passes the faces it already placed so they are not
   * placed twice.
   */
  export function envelopeFaceCorners(
    faces: readonly IAutoMovieBuiltEnvelopeFace[],
  ): IAutoMovieBuiltEnvelopeCorner[] {
    const facades: IAutoMovieBuiltEnvelopeFace[] = faces.filter(
      (face: IAutoMovieBuiltEnvelopeFace): boolean => face.aspect === "facade",
    );
    const corners: IAutoMovieBuiltEnvelopeCorner[] = [];
    for (let i: number = 0; i < facades.length; i++)
      for (let j: number = i + 1; j < facades.length; j++) {
        const ordered: boolean =
          AutoMovieEngineRenderTarget.compareAutoMovieRenderIds(facades[i]!.boundary, facades[j]!.boundary) <=
          0;
        const a: IAutoMovieBuiltEnvelopeFace = ordered
          ? facades[i]!
          : facades[j]!;
        const b: IAutoMovieBuiltEnvelopeFace = ordered
          ? facades[j]!
          : facades[i]!;
        if (a.building !== b.building) continue;
        if (
          AutoMovieEngineVector3.length(AutoMovieEngineVector3.cross(a.normal, b.normal)) <=
          ObservationGeometry.Epsilon
        )
          continue;
        const tolerance: number =
          Math.max(a.thickness, b.thickness) + ObservationGeometry.Epsilon;
        // Average approximately nearest vertex-pair midpoints as the corner proxy.
        // Proximity alone does not establish a shared geometric edge.
        let best: number = Number.POSITIVE_INFINITY;
        const meetings: IAutoMovieVector3[] = [];
        for (const left of a.vertices)
          for (const right of b.vertices) {
            const gap: number = AutoMovieEngineVector3.length(
              AutoMovieEngineVector3.subtract(left, right),
            );
            if (gap > Math.min(tolerance, best + ObservationGeometry.Epsilon))
              continue;
            if (gap < best - ObservationGeometry.Epsilon) {
              best = gap;
              meetings.length = 0;
            }
            meetings.push(
              AutoMovieEngineVector3.scale(
                AutoMovieEngineVector3.add(left, right),
                0.5,
              ),
            );
          }
        if (meetings.length === 0) continue;
        const meeting: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
          meetings.reduce(
            (
              sum: IAutoMovieVector3,
              point: IAutoMovieVector3,
            ): IAutoMovieVector3 => AutoMovieEngineVector3.add(sum, point),
            { x: 0, y: 0, z: 0 },
          ),
          1 / meetings.length,
        );
        const toB: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          b.centroid,
          meeting,
        );
        if (AutoMovieEngineVector3.length(toB) <= ObservationGeometry.Epsilon) continue;
        const turn: number = AutoMovieEngineVector3.dot(
          a.normal,
          AutoMovieEngineVector3.normalize(toB),
        );
        if (Math.abs(turn) <= ObservationGeometry.Epsilon) continue;
        corners.push({
          id: `${a.boundary}+${b.boundary}`,
          building: a.building,
          facades: [a.boundary, b.boundary],
          kind: turn < 0 ? "exterior" : "reentrant",
          position: meeting,
          normal: AutoMovieEngineVector3.normalize(
            AutoMovieEngineVector3.add(a.normal, b.normal),
          ),
        });
      }
    return corners.sort(
      (
        left: IAutoMovieBuiltEnvelopeCorner,
        right: IAutoMovieBuiltEnvelopeCorner,
      ): number => AutoMovieEngineRenderTarget.compareAutoMovieRenderIds(left.id, right.id),
    );
  }

  /**
   * Return spaces directly joined by a boundary or traversal connector.
   *
   * A run reaches every stop it declares, not only its two ends: a lift serving
   * four floors makes all four reachable from each other, because the floors it
   * stops at are the floors it joins. A one-way run reaches only stops further
   * along its own route.
   *
   * A shared boundary joins two spaces whether or not any opening passes
   * through it, so a closed partition still makes its rooms adjacent. Stops and
   * boundary sides are matched exactly, not through containment, so asking a
   * storey does not return what its rooms touch. Ids come back once each in
   * discovery order, boundaries first and then connectors, without sorting.
   * Throws for an undeclared space id.
   */
  export function environmentAdjacentSpaces(
    environment: IAutoMovieBuiltEnvironment,
    spaceId: string,
  ): string[] {
    const space: IAutoMovieBuiltSpace = AutoMovieEngineBuiltEnvironmentWorkflow.requireSpace(
      environment,
      spaceId,
    );
    const adjacent: string[] = [];
    for (const boundary of environment.boundaries)
      if (boundary.spaces.includes(space.id))
        for (const candidate of boundary.spaces)
          if (candidate !== space.id && !adjacent.includes(candidate))
            adjacent.push(candidate);
    for (const connector of environment.connectors) {
      const stops: string[] = connectorStops(connector);
      const here: number = stops.indexOf(space.id);
      if (here === -1) continue;
      stops.forEach((stop: string, index: number): void => {
        if (
          index !== here &&
          (connector.bidirectional || index > here) &&
          !adjacent.includes(stop)
        )
          adjacent.push(stop);
      });
    }
    return adjacent;
  }

  /**
   * The complete observation topology of every building unit in one
   * environment.
   *
   * This is the building aggregate a review counts against. A building is not
   * the sum of the rooms a space tree happens to index, so the census carries
   * the envelope, its corners, the openings cut through it, and the connectors
   * that cross it beside the spaces, and every one of those populations is
   * derived from the record rather than declared by whoever writes the review.
   *
   * Faces and corners are those of {@link builtEnvironmentEnvelopeFaces} and
   * {@link builtEnvironmentEnvelopeCorners} owned by the building. Entrances are
   * the openings on the building's exposed boundaries, spaces are the
   * descendants of its root that state a volume, and connectors are those
   * stopping at any descendant space, volume or not, each listed once. Every id
   * list and the census itself are sorted in code-unit order. Throws when a
   * building's root space is undeclared or an exposed face's space belongs to
   * no building unit.
   */
  export function environmentBuildingCensus(
    environment: IAutoMovieBuiltEnvironment,
  ): IAutoMovieBuildingObservationCensus[] {
    const faces: IAutoMovieBuiltEnvelopeFace[] =
      environmentEnvelopeFaces(environment);
    const corners: IAutoMovieBuiltEnvelopeCorner[] =
      envelopeFaceCorners(faces);
    return environment.buildings
      .map(
        (
          building: IAutoMovieBuildingUnit,
        ): IAutoMovieBuildingObservationCensus => {
          const owned: string[] = spaceSubtree(
            environment.spaces,
            AutoMovieEngineBuiltEnvironmentWorkflow.requireSpace(environment, building.space).id,
          );
          const mine: IAutoMovieBuiltEnvelopeFace[] = faces.filter(
            (face: IAutoMovieBuiltEnvelopeFace): boolean =>
              face.building === building.id,
          );
          return {
            building: building.id,
            facades: mine.filter(
              (face: IAutoMovieBuiltEnvelopeFace): boolean =>
                face.aspect === "facade",
            ),
            roofs: mine.filter(
              (face: IAutoMovieBuiltEnvelopeFace): boolean =>
                face.aspect === "roof",
            ),
            undersides: mine.filter(
              (face: IAutoMovieBuiltEnvelopeFace): boolean =>
                face.aspect === "underside",
            ),
            corners: corners.filter(
              (corner: IAutoMovieBuiltEnvelopeCorner): boolean =>
                corner.building === building.id,
            ),
            entrances: environment.openings
              .filter((opening: IAutoMovieBuiltOpening): boolean =>
                mine.some(
                  (face: IAutoMovieBuiltEnvelopeFace): boolean =>
                    face.boundary === opening.boundary,
                ),
              )
              .map((opening: IAutoMovieBuiltOpening): string => opening.id)
              .sort(AutoMovieEngineRenderTarget.compareAutoMovieRenderIds),
            spaces: environment.spaces
              .filter(
                (space: IAutoMovieBuiltSpace): boolean =>
                  owned.includes(space.id) && spaceStatesVolume(space),
              )
              .map((space: IAutoMovieBuiltSpace): string => space.id)
              .sort(AutoMovieEngineRenderTarget.compareAutoMovieRenderIds),
            connectors: environment.connectors
              .filter((connector: IAutoMovieBuiltConnector): boolean =>
                connectorStops(connector).some((stop: string): boolean =>
                  owned.includes(stop),
                ),
              )
              .map((connector: IAutoMovieBuiltConnector): string => connector.id)
              .filter(
                (id: string, index: number, ids: string[]): boolean =>
                  ids.indexOf(id) === index,
              )
              .sort(AutoMovieEngineRenderTarget.compareAutoMovieRenderIds),
          };
        },
      )
      .sort(
        (
          left: IAutoMovieBuildingObservationCensus,
          right: IAutoMovieBuildingObservationCensus,
        ): number => AutoMovieEngineRenderTarget.compareAutoMovieRenderIds(left.building, right.building),
      );
  }

  /**
   * Name the building unit that owns a logical space.
   *
   * A work holds several independently placed building units, so "which
   * building is this room in" is a real question rather than a constant. A
   * building owns its root space and every space below it, so the owner is
   * found by walking `parent` links up from the space to the first ancestor,
   * the space itself included, that some building names as its root. Validation
   * requires every building root to have no parent and every space to have
   * exactly one owner, so in a validated record that ancestor is the top of the
   * chain and the answer is unique; an unvalidated record whose building roots
   * nest answers the nearest one, and a parent cycle ends the walk without an
   * owner.
   *
   * Throws for an undeclared space id and for a space no building unit owns,
   * the same refusal validation makes for an unowned space.
   */
  export function environmentBuildingOfSpace(
    environment: IAutoMovieBuiltEnvironment,
    spaceId: string,
  ): string {
    AutoMovieEngineBuiltEnvironmentWorkflow.requireSpace(environment, spaceId);
    const visited: string[] = [];
    let current: string | null | undefined = spaceId;
    while (
      current !== null &&
      current !== undefined &&
      !visited.includes(current)
    ) {
      const here: string = current;
      const owner: IAutoMovieBuildingUnit | undefined =
        environment.buildings.find(
          (building: IAutoMovieBuildingUnit): boolean => building.space === here,
        );
      if (owner !== undefined) return owner.id;
      visited.push(here);
      current = environment.spaces.find(
        (space: IAutoMovieBuiltSpace): boolean => space.id === here,
      )?.parent;
    }
    throw new Error(
      `built environment "${environment.id}" has no building unit owning logical space "${spaceId}"`,
    );
  }

  /**
   * Test whether a world point lies in a logical space or any of its child
   * spaces.
   *
   * A storey contains whatever its rooms contain, at any depth. Each space of
   * the subtree is read through {@link builtSpaceContainsPoint}, its own stated
   * volume and nothing else, so a subtree that states no volume anywhere
   * contains nothing. Throws for an undeclared space id.
   */
  export function environmentContainsPoint(
    environment: IAutoMovieBuiltEnvironment,
    spaceId: string,
    point: IAutoMovieVector3,
  ): boolean {
    AutoMovieEngineBuiltEnvironmentWorkflow.requireSpace(environment, spaceId);
    const included: string[] = spaceSubtree(environment.spaces, spaceId);
    return environment.spaces.some(
      (space: IAutoMovieBuiltSpace): boolean =>
        included.includes(space.id) && spaceContainsPoint(space, point),
    );
  }

  /** Prepare containment in a fixed logical space and its descendants. */
  export function prepareEnvironmentContainsPoint(
    environment: IAutoMovieBuiltEnvironment,
    spaceId: string,
  ): (point: IAutoMovieVector3) => boolean {
    AutoMovieEngineBuiltEnvironmentWorkflow.requireSpace(environment, spaceId);
    const included: string[] = spaceSubtree(environment.spaces, spaceId);
    const contains = environment.spaces
      .filter((space) => included.includes(space.id))
      .map(prepareSpaceContainsPoint);
    return (point) => contains.some((read) => read(point));
  }

  /**
   * Every logical space under one space, including that space itself.
   *
   * The containment fold the space queries perform, published so a caller
   * asking what a storey holds, what a building unit owns, or which rooms a
   * derived review population must charge for uses this walk instead of
   * rewriting it, because two walks over one hierarchy are two answers that
   * eventually disagree.
   *
   * Membership follows `parent` links at any depth. Sorted in code-unit order,
   * because a population is compared and printed rather than only tested for
   * membership. Throws for an undeclared space id.
   */
  export function environmentDescendantSpaces(
    environment: IAutoMovieBuiltEnvironment,
    spaceId: string,
  ): string[] {
    AutoMovieEngineBuiltEnvironmentWorkflow.requireSpace(environment, spaceId);
    return [...spaceSubtree(environment.spaces, spaceId)].sort(
      AutoMovieEngineRenderTarget.compareAutoMovieRenderIds,
    );
  }

  /**
   * The world box one named element's placed geometry fills.
   *
   * The box is the union of {@link builtEnvironmentElementPartBounds}, measured
   * at the current operating state from static CPU vertices: tessellated
   * primitives and stated meshes. Placement resolution shares that part query
   * directly through its body resolver; this function is the element-specific
   * union entry point.
   *
   * `null` has two ordinary readings, and neither is a fault. An id this record
   * never declared resolves to nothing, because the caller is usually resolving
   * a locator that project source authored and an unresolved locator is a
   * finding for that caller to report rather than an engine refusal, which is
   * why this answers `null` where the space queries such as
   * {@link builtEnvironmentSpaceContentBounds} throw. A transform-only element
   * draws nothing, so it has no geometry box either: a grouping node standing
   * eight metres up is not something a camera can be aimed at.
   *
   * An element citing a runtime model reference, whose bytes this record never
   * holds, or whose parts draw no vertex, answers a degenerate box at its own
   * world origin rather than nothing, because that is the place the record does
   * state.
   *
   * One call stages the whole work's transform hierarchy, because an element's
   * world matrix is its ancestors' product. A caller resolving many elements of
   * one environment reads {@link builtEnvironmentPartBoxes} once instead.
   *
   * These are CPU boxes of finite stated or tessellated vertices under
   * element-world and part-local TRS. Attached-bone transforms, skinning,
   * animation, loaded external geometry and GPU Float32 evaluation are outside
   * this measurement; enclosure of a rendered frame requires those extra
   * effects to be absent or separately bounded.
   */
  export function environmentElementBounds(
    environment: IAutoMovieBuiltEnvironment,
    elementId: string,
  ): IAutoMovieSubjectBox | null {
    const parts: IAutoMovieSubjectBox[] | null =
      environmentElementPartBounds(environment, elementId);
    return parts === null
      ? null
      : AutoMovieEngineFraming.unionSubjectBoxes(parts);
  }

  /**
   * The world boxes one element's drawn parts fill, one per part.
   *
   * Answers the question {@link builtEnvironmentElementBounds} cannot: how much
   * of a body's box is body. A shelf is a back panel and two boards, so its
   * union box spans floor to head height and is mostly air, and anything
   * standing on a board is inside it. A caller testing whether two placed
   * things intersect, or which face one rests on, reads these boxes rather than
   * the union. Every part box lies inside the union, so a part test can only
   * withdraw a contact the union invented, and a single-part body yields
   * exactly its union box.
   *
   * `null` for an element that was never declared and for a transform-only
   * element, which draws nothing. Boxes are world-space, one per part with at
   * least one vertex in the model's part order, measured where the
   * environment's current operating state puts the element. An element whose
   * model the record does not hold, or whose parts draw no vertex, gets one
   * degenerate box at its world origin.
   *
   * Each call stages the whole element hierarchy, so a caller measuring many
   * elements of one environment reads {@link builtEnvironmentPartBoxes} once
   * instead.
   *
   * These are CPU boxes of finite stated or tessellated vertices under
   * element-world and part-local TRS. Attached-bone transforms, skinning,
   * animation, loaded external geometry and GPU Float32 evaluation are outside
   * this measurement; enclosure of a rendered frame requires those extra
   * effects to be absent or separately bounded.
   */
  export function environmentElementPartBounds(
    environment: IAutoMovieBuiltEnvironment,
    elementId: string,
  ): IAutoMovieSubjectBox[] | null {
    const place: number = environment.elements.findIndex(
      (candidate: IAutoMovieBuiltElement): boolean => candidate.id === elementId,
    );
    const element: IAutoMovieBuiltElement | undefined =
      environment.elements[place];
    if (element === undefined || element.model === null) return null;
    const modelId: string = element.model;
    const model: IAutoMovieModel | undefined = environment.models.find(
      (candidate: IAutoMovieModel): boolean => candidate.id === modelId,
    );
    return placedPartBoxes(
      model,
      environmentWorldMatrices(environment)[place]!,
    );
  }

  /**
   * Every meeting of two exposed facades of one building unit.
   *
   * Facades of the same building qualify by vertex proximity within the thicker
   * separation plus numeric slack. This is an observation allowance, not a
   * construction-error proof. Exterior/reentrant classification uses the first
   * probe-oriented normal's sign toward the second centroid from the proxy
   * meeting point; it does not establish intersection or a global envelope
   * topology.
   *
   * A corner's id is `<boundary>+<boundary>` in code-unit order, its position
   * averages approximately nearest vertex-pair midpoints within the
   * wall-thickness proximity allowance, and its normal bisects the two
   * probe-oriented face normals. This proxy does not prove a shared edge or
   * exact geometric intersection. Results are sorted by id; an exposed face's
   * unowned space throws through {@link builtEnvironmentEnvelopeFaces}.
   */
  export function environmentEnvelopeCorners(
    environment: IAutoMovieBuiltEnvironment,
  ): IAutoMovieBuiltEnvelopeCorner[] {
    return envelopeFaceCorners(environmentEnvelopeFaces(environment));
  }

  /**
   * Every exposed separation of every building unit, placed in world space.
   *
   * A face is exposed when its boundary separates exactly one declared space.
   * Each result carries placed vertices, shoelace centroid, owning building and
   * a computed normal used for roof/underside/facade classification. Authored
   * +Z flips only if the positive-offset centroid probe is inside the space;
   * the opposite side is not tested. Off-volume faces, concave outlines and
   * numerical limitations preclude a general outward-orientation certificate.
   * Results sort by boundary id in code-unit order.
   *
   * Throws when an exposed face's space belongs to no building unit, which
   * validation refuses.
   */
  export function environmentEnvelopeFaces(
    environment: IAutoMovieBuiltEnvironment,
  ): IAutoMovieBuiltEnvelopeFace[] {
    const faces: IAutoMovieBuiltEnvelopeFace[] = [];
    for (const boundary of environment.boundaries) {
      const face: IAutoMovieBuiltBoundary["face"] = boundary.face;
      if (face === undefined || boundary.spaces.length !== 1) continue;
      const space: IAutoMovieBuiltSpace | undefined = environment.spaces.find(
        (candidate: IAutoMovieBuiltSpace): boolean =>
          candidate.id === boundary.spaces[0]!,
      );
      if (space === undefined) continue;
      const centroid: IAutoMovieVector3 = placeOnFace(
        face,
        AutoMovieEnginePlanarGeometry.outlineCentroid(face.outline),
      );
      const authored: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
        AutoMovieEngineQuaternion.rotateVector(face.rotation, {
          x: 0,
          y: 0,
          z: 1,
        }),
      );
      const normal: IAutoMovieVector3 = spaceContainsPoint(
        space,
        AutoMovieEngineVector3.add(
          centroid,
          AutoMovieEngineVector3.scale(
            authored,
            ObservationGeometry.ProbeMeters,
          ),
        ),
      )
        ? AutoMovieEngineVector3.scale(authored, -1)
        : authored;
      const building: string = environmentBuildingOfSpace(
        environment,
        space.id,
      );
      faces.push({
        boundary: boundary.id,
        building,
        space: space.id,
        kind: boundary.kind,
        aspect:
          normal.y > AutoMovieEngineEnvelopeFacadeLimit
            ? "roof"
            : normal.y < -AutoMovieEngineEnvelopeFacadeLimit
              ? "underside"
              : "facade",
        normal,
        centroid,
        vertices: face.outline.map(
          (point: IAutoMoviePlanarPoint): IAutoMovieVector3 =>
            placeOnFace(face, point),
        ),
        thickness: face.thickness,
      });
    }
    return faces.sort(
      (
        left: IAutoMovieBuiltEnvelopeFace,
        right: IAutoMovieBuiltEnvelopeFace,
      ): number => AutoMovieEngineRenderTarget.compareAutoMovieRenderIds(left.boundary, right.boundary),
    );
  }

  /**
   * Every drawn element's part boxes, resolved in one pass over the record.
   *
   * {@link builtEnvironmentElementPartBounds} stages the whole tree per element
   * query. This batch stages once and indexes models once, then measures each
   * element with the same shared part fold. Answers agree with the
   * single-element query.
   *
   * Transform-only elements are absent, matching the single-element query's
   * null answer; body resolution consequently reports them unresolved. A
   * model-bearing element with no available vertices instead receives the
   * shared world-origin point fallback.
   *
   * Places follow element declaration order, one per element, `undefined` for a
   * transform-only element. World boxes use current operating states, and the
   * returned list is a snapshot that does not follow later edits.
   */
  export function environmentPartBoxes(
    environment: IAutoMovieBuiltEnvironment,
  ): (IAutoMovieSubjectBox[] | undefined)[] {
    const matrices: number[][] = environmentWorldMatrices(environment);
    return environment.elements.map(
      (
        element: IAutoMovieBuiltElement,
        place: number,
      ): IAutoMovieSubjectBox[] | undefined => {
        if (element.model === null) return undefined;
        const modelId: string = element.model;
        return placedPartBoxes(
          environment.models.find(
            (model: IAutoMovieModel): boolean => model.id === modelId,
          ),
          matrices[place]!,
        );
      },
    );
  }

  /**
   * Resolve one building element or compact population to its current world
   * box.
   *
   * An environment-owned element is measured as the union of the part boxes its
   * spatial queries use, so this is not a second answer to "where does it
   * stand". A compact population delegates to its one placement-bounds fold, is
   * never expanded here, and throws for an `along-route` layout.
   *
   * A missing identity or a transform-only group answers `null`, because
   * neither states a place a body occupies. An element the record locates but
   * carries no vertices for, a runtime model reference or a model with no
   * parts, resolves to the single world origin the record does state, and says
   * so with the `element-origin-point` basis rather than passing a point off as
   * geometry. The caller keeps the position it asked for, and every overlap or
   * gap taken from that box carries the label that says it measured no volume.
   *
   * The point basis is selected by equal box corners and can also describe
   * genuine degenerate geometry; it does not independently prove that the
   * model's vertices were absent.
   *
   * These are CPU boxes of finite stated or tessellated vertices under
   * element-world and part-local TRS. Attached-bone transforms, skinning,
   * animation, loaded external geometry and GPU Float32 evaluation are outside
   * this measurement; enclosure of a rendered frame requires those extra
   * effects to be absent or separately bounded.
   */
  export function environmentPlacementBounds(
    props: IAutoMovieBuiltEnvironmentPlacementBounds.IProps,
  ): IAutoMovieBuiltPlacementBounds | null {
    const body: IAutoMovieBuiltPlacementBody | null = AutoMovieEngineBuiltEnvironmentWorkflow.resolvePlacementBody(
      {
        environment: props.environment,
        target: props.target,
        parts: (elementId: string): IAutoMovieSubjectBox[] | null =>
          environmentElementPartBounds(props.environment, elementId),
      },
    );
    return body === null ? null : body.bounds;
  }

  /**
   * Test two named building bodies with the placement kernel's AABB overlap
   * rule.
   *
   * The comparison delegates to {@link propBoundsOverlap}. For positive extents,
   * exact face contact is excluded; a zero-width plane or point strictly inside
   * another box can still pass its strict endpoint comparisons. Population
   * operands stay compact and each operand's basis identifies measured bounds
   * versus an extent-free fallback point.
   *
   * An element operand is tested part by part because a multi-part body's union
   * box can include gaps; a population keeps its one reported box. A missing
   * operand makes the status `unresolved`, is listed by side in left-then-right
   * order, and leaves its basis `null`.
   *
   * Parts are axis-aligned CPU box proxies, not mesh solids. Positive overlap
   * can over-admit actual geometry, and a population box can also include gaps
   * between members; `overlapping` is a bounds finding under those premises.
   */
  export function environmentPlacementOverlap(
    props: IAutoMovieBuiltEnvironmentPlacementOverlap.IProps,
  ): IAutoMovieBuiltPlacementOverlapResult {
    function parts(elementId: string): IAutoMovieSubjectBox[] | null {
      return environmentElementPartBounds(props.environment, elementId);
    }
    const left: IAutoMovieBuiltPlacementBody | null = AutoMovieEngineBuiltEnvironmentWorkflow.resolvePlacementBody(
      {
        environment: props.environment,
        target: props.left,
        parts,
      },
    );
    const right: IAutoMovieBuiltPlacementBody | null = AutoMovieEngineBuiltEnvironmentWorkflow.resolvePlacementBody(
      {
        environment: props.environment,
        target: props.right,
        parts,
      },
    );
    const unresolved: ("left" | "right")[] = [];
    if (left === null) unresolved.push("left");
    if (right === null) unresolved.push("right");
    return {
      status:
        left === null || right === null
          ? "unresolved"
          : left.solids.some((leftPart: IAutoMovieSubjectBox): boolean =>
                right.solids.some((rightPart: IAutoMovieSubjectBox): boolean =>
                  AutoMovieEngineProp.propBoundsOverlap(leftPart, rightPart),
                ),
              )
            ? "overlapping"
            : "separate",
      unresolved,
      leftBasis: left?.bounds.basis ?? null,
      rightBasis: right?.bounds.basis ?? null,
    };
  }

  /**
   * Find positive-volume intersections of placed bodies' axis-aligned part-box
   * proxies.
   *
   * Resolves each body from one building-wide part table, sorts lower x
   * corners, then sweeps an active list. The broad phase avoids narrow-phase
   * work for disjoint union boxes; compared counts active candidate comparisons
   * and is not a full operation or timing measurement.
   *
   * Exact box-face contact is excluded by {@link propBoundsOverlap}. Positive
   * overlap is a bounds finding, not proof of mesh interpenetration: part boxes
   * include empty space, and a population envelope includes gaps between
   * members. Volume and fraction grade these proxies, not occupied material.
   *
   * Every element and population is a body, elements first in declaration
   * order. A pair whose union boxes meet is confirmed part against part and
   * reported, left being the earlier body, with its summed shared part volume
   * in cubic metres and that volume's share of the smaller body's summed part
   * volume, clamped to `1` because two parts of one body may themselves meet.
   * Pairs are sorted by share and then by volume, both descending. `measured`
   * counts resolved bodies and `unresolved` lists the rest in body order. A
   * population with an `along-route` layout makes the placement fold throw.
   */
  export function environmentPlacementOverlapSweep(
    props: IAutoMovieBuiltEnvironmentPlacementOverlapSweep.IProps,
  ): IAutoMovieBuiltPlacementOverlapReport {
    const boxes: (IAutoMovieSubjectBox[] | undefined)[] =
      environmentPartBoxes(props.environment);
    const locators: IAutoMovieBuiltPlacementBodyLocator[] = [
      ...props.environment.elements.map(
        (
          element: IAutoMovieBuiltElement,
        ): IAutoMovieBuiltPlacementBodyLocator => ({
          kind: "element",
          id: element.id,
        }),
      ),
      ...(props.environment.populations ?? []).map(
        (
          population: IAutoMovieBuiltPopulation,
        ): IAutoMovieBuiltPlacementBodyLocator => ({
          kind: "population",
          id: population.set.id,
        }),
      ),
    ];
    const resolved: ISweptBody[] = [];
    const unresolved: IAutoMovieBuiltPlacementBodyLocator[] = [];
    for (const locator of locators) {
      const body: IAutoMovieBuiltPlacementBody | null = AutoMovieEngineBuiltEnvironmentWorkflow.resolvePlacementBody(
        {
          environment: props.environment,
          target: locator,
          parts: (elementId: string): IAutoMovieSubjectBox[] | undefined =>
            boxes[
              props.environment.elements.findIndex(
                (element: IAutoMovieBuiltElement): boolean =>
                  element.id === elementId,
              )
            ],
        },
      );
      if (body === null) unresolved.push(locator);
      else resolved.push({ ...body, locator, index: resolved.length });
    }
    const order: ISweptBody[] = resolved
      .slice()
      .sort((left: ISweptBody, right: ISweptBody): number =>
        left.bounds.min.x === right.bounds.min.x
          ? left.index - right.index
          : left.bounds.min.x - right.bounds.min.x,
      );
    const pairs: IAutoMovieBuiltPlacementOverlapPair[] = [];
    const active: ISweptBody[] = [];
    let compared: number = 0;
    for (const subject of order) {
      // Anything whose right edge is behind this body's left edge can meet neither
      // it nor anything after it, because the sweep only ever moves right.
      for (let index: number = active.length - 1; index >= 0; --index)
        if (active[index]!.bounds.max.x <= subject.bounds.min.x)
          active.splice(index, 1);
      for (const candidate of active) {
        ++compared;
        if (AutoMovieEngineProp.propBoundsOverlap(candidate.bounds, subject.bounds) === false)
          continue;
        const first: ISweptBody =
          candidate.index < subject.index ? candidate : subject;
        const second: ISweptBody =
          candidate.index < subject.index ? subject : candidate;
        let volume: number = 0;
        for (const left of first.solids)
          for (const right of second.solids) volume += sharedVolume(left, right);
        if (volume <= 0) continue;
        const smaller: number = Math.min(
          solidVolume(first.solids),
          solidVolume(second.solids),
        );
        pairs.push({
          left: first.locator,
          right: second.locator,
          leftBasis: first.bounds.basis,
          rightBasis: second.bounds.basis,
          volume,
          fraction: smaller === 0 ? 0 : Math.min(1, volume / smaller),
        });
      }
      active.push(subject);
    }
    return {
      measured: resolved.length,
      compared,
      pairs: pairs.sort(
        (
          left: IAutoMovieBuiltPlacementOverlapPair,
          right: IAutoMovieBuiltPlacementOverlapPair,
        ): number =>
          right.fraction === left.fraction
            ? right.volume - left.volume
            : right.fraction - left.fraction,
      ),
      unresolved,
    };
  }

  /**
   * Return every boundary that encloses or separates a logical space.
   *
   * {@link builtEnvironmentAdjacentSpaces} keeps only the far-side space ids,
   * which answers which rooms are next to this one and discards what stands
   * between them: the boundary's identity, its `kind`, and the elements
   * realizing it. This answers with what, as
   * {@link builtEnvironmentSpaceConnectors} does for traversal. A slab between
   * two storeys belongs to neither room alone, so a room whose ceiling is owned
   * by its storey reads like a room with no ceiling unless its enclosure can be
   * asked directly.
   *
   * Matched exactly rather than through containment, the rule adjacency and
   * connector lookup follow: asking a storey returns the storey's own enclosure
   * and not every partition standing inside its rooms. Boundaries are handed
   * back whole, because `kind` distinguishes a ceiling from a wall and
   * `elements` says whether anything visible realizes it; a boundary with an
   * empty `elements` is a separation the design declares and nothing builds.
   *
   * The returned boundaries are the record's own objects in record order, not
   * copies. Throws for an undeclared space id.
   */
  export function environmentSpaceBoundaries(
    environment: IAutoMovieBuiltEnvironment,
    spaceId: string,
  ): IAutoMovieBuiltBoundary[] {
    AutoMovieEngineBuiltEnvironmentWorkflow.requireSpace(environment, spaceId);
    return environment.boundaries.filter(
      (boundary: IAutoMovieBuiltBoundary): boolean =>
        boundary.spaces.includes(spaceId),
    );
  }

  /**
   * Return every connector stopping at a logical space, endpoints and route
   * intact.
   *
   * Adjacency answers which spaces are reachable; this answers with what. The
   * authored 3D centre route is handed back as written rather than reduced to a
   * pair of ids, because a stair's rise and a bridge's span are the part a shot
   * stages and `AutoMovieEngineBuiltRoute.plan` walks as written.
   *
   * Stops are matched exactly, not through containment: a connector declares
   * the spaces it actually lands in, its two ends and any landing between them,
   * so asking a building root returns the connectors declared on the root
   * itself rather than every connector inside it. That is the rule
   * {@link builtEnvironmentAdjacentSpaces} follows, and both read stops from one
   * list.
   *
   * The returned connectors are the record's own objects in record order.
   * Throws for an undeclared space id.
   */
  export function environmentSpaceConnectors(
    environment: IAutoMovieBuiltEnvironment,
    spaceId: string,
  ): IAutoMovieBuiltConnector[] {
    AutoMovieEngineBuiltEnvironmentWorkflow.requireSpace(environment, spaceId);
    return environment.connectors.filter(
      (connector: IAutoMovieBuiltConnector): boolean =>
        connectorStops(connector).includes(spaceId),
    );
  }

  /**
   * The world box the contents of a logical space and its descendants fill.
   *
   * Declared room volume and placed contents answer different questions. This
   * query folds content proxies for framing or inspection; it does not replace
   * the room's stated volume or prove that a chosen camera pose is inside the
   * room or has an unobstructed view.
   *
   * What is measured is exactly what {@link builtEnvironmentSpaceNodes} names:
   * the staged elements that draw a model and the compact populations of this
   * space and every space below it. Each element is measured by the same part
   * boxes as {@link builtEnvironmentElementPartBounds}, where the environment's
   * current operating state puts it, which is where
   * {@link lowerBuiltEnvironment} stages it, so a leaf authored open widens the
   * box by the leaf where it actually rests.
   *
   * A population widens this box. It contributes through
   * {@link builtInstanceSetPlacementBounds}, which measures the region its
   * declared placement law spans after folding the population's authored
   * prototype-local box through every scale and rotation that law permits, and
   * throws for an `along-route` layout. The building cannot inspect the model's
   * mesh, so the local box is the explicit geometry fact that keeps a
   * one-member table from collapsing to its origin.
   *
   * An element citing a runtime model reference, whose bytes this record never
   * holds, contributes its own world origin rather than nothing, exactly as one
   * whose parts draw no vertices does. A space furnished entirely by referenced
   * models therefore still reports where its content stands, and the horizontal
   * degeneracy is deliberate: a width the record never stated is a number that
   * would frame geometry nobody wrote down.
   *
   * `null` is a space with nothing placed in it at any depth. That is an
   * ordinary answer, not a fault: an undressed room and a purely semantic
   * container ("the west wing") are both legitimately empty, so refusing would
   * make every caller guard a normal case. An undeclared space id throws,
   * because that is the caller's own mistake. A degenerate box would be worse
   * than null, because nothing distinguishes it from one real element standing
   * at the origin.
   *
   * These are CPU boxes of finite stated or tessellated vertices under
   * element-world and part-local TRS. Attached-bone transforms, skinning,
   * animation, loaded external geometry and GPU Float32 evaluation are outside
   * this measurement; enclosure of a rendered frame requires those extra
   * effects to be absent or separately bounded.
   */
  export function environmentSpaceContentBounds(
    environment: IAutoMovieBuiltEnvironment,
    spaceId: string,
  ): IAutoMovieSubjectBox | null {
    return environmentSpacesContentBounds(environment, [spaceId]).get(spaceId) ?? null;
  }

  /** Measure contents for several spaces in one staging of the design. */
  export function environmentSpacesContentBounds(
    environment: IAutoMovieBuiltEnvironment,
    spaceIds: readonly string[],
  ): ReadonlyMap<string, IAutoMovieSubjectBox | null> {
    const spaces = new Map<string, IAutoMovieBuiltSpace>();
    for (const space of environment.spaces)
      if (!spaces.has(space.id)) spaces.set(space.id, space);
    const boxes = new Map<string, IAutoMovieSubjectBox[]>();
    for (const id of spaceIds) {
      if (!spaces.has(id)) AutoMovieEngineBuiltEnvironmentWorkflow.requireSpace(environment, id);
      boxes.set(id, []);
    }
    const targets = new Map<string, IAutoMovieSubjectBox[][]>();
    for (const id of spaces.keys()) {
      const visited = new Set<string>();
      const buckets: IAutoMovieSubjectBox[][] = [];
      for (let current: string | null = id; current !== null && !visited.has(current); ) {
        visited.add(current);
        const bucket = boxes.get(current);
        if (bucket !== undefined) buckets.push(bucket);
        current = spaces.get(current)?.parent ?? null;
      }
      if (buckets.length !== 0) targets.set(id, buckets);
    }
    const used = environment.elements.flatMap(
      (element: IAutoMovieBuiltElement, place: number): number[] =>
        element.model !== null && element.space !== null && targets.has(element.space)
          ? [place]
          : [],
    );
    if (used.length > 0) {
      const matrices: number[][] = environmentWorldMatrices(environment);
      const modelIds = new Set(
        used.map((place) => environment.elements[place]!.model!),
      );
      const models = new Map<string, ReturnType<typeof preparePlacedPartBoxes>>();
      for (const model of environment.models)
        if (modelIds.has(model.id) && !models.has(model.id))
          models.set(model.id, preparePlacedPartBoxes(model));
      const origin = preparePlacedPartBoxes(undefined);
      for (const place of used) {
        const element = environment.elements[place]!;
        const own = (models.get(element.model!) ?? origin)(matrices[place]!);
        for (const bucket of targets.get(element.space!)!)
          for (const box of own) bucket.push(box);
      }
    }
    for (const population of environment.populations ?? []) {
      const buckets = targets.get(population.space);
      if (buckets === undefined) continue;
      const box = instanceSetPlacementBounds(
        population.set,
        population.prototypeBounds,
      );
      for (const bucket of buckets) bucket.push(box);
    }
    const result = new Map<string, IAutoMovieSubjectBox | null>();
    for (const [space, contents] of boxes)
      result.set(space, AutoMovieEngineFraming.unionSubjectBoxes(contents));
    return result;
  }

  /**
   * What a logical space's own volume claims to be, folded over its
   * descendants.
   *
   * `"unstated"` is a subtree in which no space states a volume, `"faceted"` is
   * a subtree where at least one stated volume declares itself an approximation
   * of a curved region, and `"exact"` is everything else. Folding matters
   * because a storey holding one vaulted hall is a storey whose measured volume
   * is a facet count: the approximation does not stop at the space that
   * declared it. A space that states no volume does not count toward
   * `"faceted"` even when it sets `fidelity`.
   *
   * The result folds authored metadata; it neither detects curvature nor
   * certifies geometric or numerical accuracy. An omitted fidelity defaults to
   * the exact claim, even if the author used facets to approximate a curve.
   * Authors must declare that approximation as `"faceted"`.
   *
   * Contents do not enter the fold. The subtree matches
   * {@link builtEnvironmentContainsPoint}, so callers can read the contributing
   * volumes' authored fidelity beside containment without treating it as a
   * numerical error bound. Throws for an undeclared space id.
   */
  export function environmentSpaceFidelity(
    environment: IAutoMovieBuiltEnvironment,
    spaceId: string,
  ): "exact" | "faceted" | "unstated" {
    AutoMovieEngineBuiltEnvironmentWorkflow.requireSpace(environment, spaceId);
    const included: string[] = spaceSubtree(environment.spaces, spaceId);
    let stated: boolean = false;
    for (const space of environment.spaces) {
      if (!included.includes(space.id) || !spaceStatesVolume(space)) continue;
      if (space.fidelity === "faceted") return "faceted";
      stated = true;
    }
    return stated ? "exact" : "unstated";
  }

  /**
   * Name what is staged in a logical space and its descendants.
   *
   * This is the join that keeps the visible model and the semantic partition
   * from drifting apart: a room can be asked what is visibly inside it without
   * a second traversal that could answer differently.
   *
   * Two spellings come back, in this order, because two things are staged. An
   * element contributes exactly the `node` id {@link lowerBuiltEnvironment}
   * emits for it, `<environment>/<element>`. A population contributes
   * `instance-set:<set>`, the one owner id the render inventory and the
   * semantic mask already address a whole population by, because lowering emits
   * it as one compact set and not as `count` nodes. Naming the population
   * rather than its members is the difference between an answer and an
   * unbounded expansion: one authored field of roof slate is 2,392 members, and
   * a query a reviewer calls in a loop may not hand back 2,392 strings to say
   * "there is slate here". {@link builtEnvironmentSpacePopulations} hands back
   * the sets themselves for a caller that wants the placement law. Regeneration
   * names a procedural member `instance:<set>:slot:<six-digit-index>` and an
   * explicit member `instance:<set>:<transform-id>`, exactly as the production
   * materializer does.
   *
   * Membership is the authored `space` field folded through the space tree.
   * Transform-only elements are left out because they draw nothing. Each group
   * keeps record order. Throws an `Error` for an undeclared space id.
   *
   * @param environment Building record to read.
   * @param spaceId Logical space whose staged contents are named.
   * @returns Element node ids, then population owner ids.
   */
  export function environmentSpaceNodes(
    environment: IAutoMovieBuiltEnvironment,
    spaceId: string,
  ): string[] {
    AutoMovieEngineBuiltEnvironmentWorkflow.requireSpace(environment, spaceId);
    const included: string[] = spaceSubtree(environment.spaces, spaceId);
    return [
      ...environment.elements
        .filter(
          (element: IAutoMovieBuiltElement): boolean =>
            element.model !== null &&
            element.space !== null &&
            included.includes(element.space),
        )
        .map(
          (element: IAutoMovieBuiltElement): string =>
            `${environment.id}/${element.id}`,
        ),
      ...(environment.populations ?? [])
        .filter((population: IAutoMovieBuiltPopulation): boolean =>
          included.includes(population.space),
        )
        .map(
          (population: IAutoMovieBuiltPopulation): string =>
            `instance-set:${population.set.id}`,
        ),
    ];
  }

  /**
   * Report the compact populations standing in a logical space and its
   * descendants.
   *
   * {@link builtEnvironmentSpaceNodes} returns owner ids; this returns the
   * population records so callers can regenerate member transforms from the
   * renderer's declared placement law. Selection uses the authored space field
   * and its ancestors, independent of member positions. That semantic ownership
   * can include members intentionally crossing a geometric boundary and does
   * not imply every member lies in the space's stated volume.
   *
   * The records are the environment's own objects in record order. Throws an
   * `Error` for an undeclared space id.
   *
   * @param environment Building record to read.
   * @param spaceId Logical space whose populations are reported.
   * @returns The population records the space or a descendant declares.
   */
  export function environmentSpacePopulations(
    environment: IAutoMovieBuiltEnvironment,
    spaceId: string,
  ): IAutoMovieBuiltPopulation[] {
    AutoMovieEngineBuiltEnvironmentWorkflow.requireSpace(environment, spaceId);
    const included: string[] = spaceSubtree(environment.spaces, spaceId);
    return (environment.populations ?? []).filter(
      (population: IAutoMovieBuiltPopulation): boolean =>
        included.includes(population.space),
    );
  }

  /**
   * Report the support patches usable in a logical space and its descendants.
   *
   * Support and walkability are separate facts: a roof deck may carry a prop
   * without being somewhere a performer may walk. Both are answered by the
   * stable surface id the lowered stage space also cites, so a caller never has
   * to match geometry to learn which patch it is holding.
   *
   * Each entry names the space that owns the patch, which may be a descendant
   * of the asked space, the patch's surface id, and whether the record lists
   * that id as walkable; entries come back in the record's surface order.
   * Throws an `Error` for an undeclared space id.
   *
   * @param environment Building record to read.
   * @param spaceId Logical space whose support patches are reported.
   * @returns One entry per patch the space or a descendant owns.
   */
  export function environmentSpaceSurfaces(
    environment: IAutoMovieBuiltEnvironment,
    spaceId: string,
  ): IAutoMovieBuiltEnvironment.ISpaceSurface[] {
    AutoMovieEngineBuiltEnvironmentWorkflow.requireSpace(environment, spaceId);
    const included: string[] = spaceSubtree(environment.spaces, spaceId);
    return environment.surfaces
      .filter((entry: IAutoMovieBuiltSurface): boolean =>
        included.includes(entry.space),
      )
      .map(
        (
          entry: IAutoMovieBuiltSurface,
        ): IAutoMovieBuiltEnvironment.ISpaceSurface => ({
          space: entry.space,
          surface: entry.surface.id,
          walkable: environment.walkable.includes(entry.surface.id),
        }),
      );
  }

  /**
   * Classify one project-authored bearing or suspension relation.
   *
   * Bearing delegates to the prop placement kernel's two-sided footprint
   * probes, so a small plinth under a wide member and a small member on a wide
   * slab are the same measurement rather than two near-copies. A suspension is
   * accepted only after both named sides resolve. The query is a deterministic
   * visual placement check, not a structural load or safety analysis.
   *
   * A negative tolerance throws a `RangeError` rather than resolving to a
   * default, because it does not narrow or widen what "touching" means, it
   * withdraws the meaning: every distance would be outside a negative band, so
   * the answer would be a confident `floating` or `sunk` for a member that
   * rests exactly. An omitted tolerance is `AutoMovieEngineSupportTolerance`,
   * `1e-9` metres.
   *
   * Both bases travel with the verdict. A subject the record carries no
   * vertices for is probed as its stated origin, so its gap is measured from
   * that point rather than from an underside nobody declared, and
   * `element-origin-point` is how the caller reads a `floating` answer as "the
   * origin sits this high" instead of "this member hangs in the air".
   *
   * A support surface bears on its footprint polygon and height rule, and one
   * whose footprint encloses no area does not resolve. A support body bears on
   * the top of the drawn part nearest the subject's underside among the parts
   * its footprint covers; a subject over none of the parts is measured against
   * one of them, which answers `not-over-support`, because the body's union box
   * would claim the subject stands over a notch or the air beside a shelf.
   * `gap` is the signed metre distance from that face to the subject's
   * underside, null when unresolved, suspended, or not over the support, and
   * `unresolved` names each side that did not resolve.
   *
   * The delegated gap uses finite footprint and ring-corner probes. Thin
   * overlaps or deeper relief between probes can be missed; box proxies and a
   * resting verdict do not certify continuous mesh contact.
   *
   * @param props.environment Building record holding both sides.
   * @param props.query The subject, the claimed support, the relation kind and
   *   an optional tolerance.
   * @returns The verdict, the signed gap, the unresolved sides and both bases.
   */
  export function environmentSupportStatus(
    props: IAutoMovieBuiltEnvironmentSupportStatus.IProps,
  ): IAutoMovieBuiltSupportResult {
    const tolerance: number =
      props.query.tolerance ?? AutoMovieEngineSupportTolerance;
    if (tolerance < 0)
      throw new RangeError(
        `building support tolerance must be non-negative, but was ${String(tolerance)}`,
      );
    const subject: IAutoMovieBuiltPlacementBounds | null =
      environmentPlacementBounds({
        environment: props.environment,
        target: props.query.subject,
      });
    const support: IResolvedSupport | null = resolveSupport(
      props.environment,
      props.query.support,
      subject,
    );
    const unresolved: ("subject" | "support")[] = [];
    if (subject === null) unresolved.push("subject");
    if (support === null) unresolved.push("support");
    if (subject === null || support === null)
      return {
        status: "unresolved",
        gap: null,
        unresolved,
        subjectBasis: subject?.basis ?? null,
        supportBasis: support?.basis ?? null,
      };
    if (props.query.kind === "suspended")
      return {
        status: "suspended",
        gap: null,
        unresolved,
        subjectBasis: subject.basis,
        supportBasis: support.basis,
      };
    const gap: number | null = AutoMovieEngineProp.propSupportGap({
      face: support.face,
      bounds: subject,
    });
    return {
      status:
        gap === null
          ? "not-over-support"
          : Math.abs(gap) <= tolerance
            ? "resting"
            : gap > 0
              ? "floating"
              : "sunk",
      gap,
      unresolved,
      subjectBasis: subject.basis,
      supportBasis: support.basis,
    };
  }

  /**
   * Find every placed body in a building with clear air under it.
   *
   * The requirement this answers asks for two capabilities in one sentence:
   * express what supports what, and find the floating or disconnected elements.
   * {@link builtEnvironmentSupportStatus} is the first and cannot be the second,
   * because it judges a relation the author already named, and an oriel window
   * nobody suspected is a query nobody wrote. This sweeps the record instead
   * and needs no declaration at all.
   *
   * Reports a measurement rather than an authored support relation. For each
   * non-grounded body it chooses the highest candidate part-box top no higher
   * than underside plus tolerance with an overlapping footprint, then reports
   * signed clearance and owner. This identifies the nearest admitted proxy, not
   * a proven physical support.
   *
   * Candidate part boxes avoid treating a multi-part support's entire union as
   * material: a shelf board can support a subject below the shelf back's
   * highest point. The subject still uses its union box, so a notch or gap in
   * its footprint remains outside this approximation's ability to distinguish.
   *
   * Every element and population is a body. An underside at or below `groundY +
   * tolerance` is grounded, including bodies below the ground plane. Candidate
   * tops may reach tolerance above the underside; the first footprint overlap
   * yields a signed clearance, and clearance no greater than tolerance is
   * borne. Other bodies are floating. The subject's union footprint can bridge
   * notches, and candidate part boxes can include empty space, so these are
   * proxy classifications rather than mesh-contact certificates. `groundY`
   * defaults to zero, and the point basis accompanies degenerate bounds.
   *
   * Throws a `RangeError` when the tolerance is negative. `measured` counts
   * resolved bodies, `compared` the candidate parts examined, and `unresolved`
   * lists the bodies that occupy no place.
   *
   * @param props.environment Building record to sweep.
   * @param props.groundY World height a body may rest on directly, in metres.
   * @param props.tolerance Contact slack in metres;
   *   `AutoMovieEngineSupportTolerance` when omitted.
   * @returns The counts, the floating bodies and the unresolved bodies.
   */
  export function environmentSupportSweep(
    props: IAutoMovieBuiltEnvironmentSupportSweep.IProps,
  ): IAutoMovieBuiltSupportSweepReport {
    const tolerance: number = props.tolerance ?? AutoMovieEngineSupportTolerance;
    if (tolerance < 0)
      throw new RangeError(
        `building support tolerance must be non-negative, but was ${String(tolerance)}`,
      );
    const groundY: number = props.groundY ?? 0;

    const {
      resolved,
      unresolved,
    }: {
      resolved: IResolvedBody[];
      unresolved: IAutoMovieBuiltPlacementBodyLocator[];
    } = resolveBodies(props.environment);
    // Descending top heights make the first footprint hit below the slack-adjusted
    // ceiling the nearest admitted candidate.
    const descending: ICandidateSolid[] = resolved
      .flatMap((owner: IResolvedBody): ICandidateSolid[] =>
        owner.body.solids.map(
          (solid: IAutoMovieSubjectBox): ICandidateSolid => ({ solid, owner }),
        ),
      )
      .sort(
        (left: ICandidateSolid, right: ICandidateSolid): number =>
          right.solid.max.y - left.solid.max.y,
      );
    const floating: IAutoMovieBuiltFloatingBody[] = [];
    let grounded: number = 0;
    let borne: number = 0;
    let compared: number = 0;
    for (const subject of resolved) {
      const bounds: IAutoMovieSubjectBox = subject.body.bounds;
      if (bounds.min.y <= groundY + tolerance) {
        ++grounded;
        continue;
      }
      let nearest: IAutoMovieBuiltFloatingBody["below"] = null;
      for (
        let index: number = firstAtOrBelow(
          descending,
          bounds.min.y + tolerance,
        );
        index < descending.length;
        ++index
      ) {
        const candidate: ICandidateSolid = descending[index]!;
        if (candidate.owner === subject) continue;
        ++compared;
        if (footprintsOverlap(bounds, candidate.solid) === false) continue;
        nearest = {
          body: candidate.owner.locator,
          clearance: bounds.min.y - candidate.solid.max.y,
        };
        break;
      }
      if (nearest !== null && nearest.clearance <= tolerance) {
        ++borne;
        continue;
      }
      floating.push({
        body: subject.locator,
        basis: subject.body.bounds.basis,
        below: nearest,
      });
    }
    return {
      measured: resolved.length,
      compared,
      grounded,
      borne,
      floating,
      unresolved,
    };
  }

  /**
   * Hierarchy roots that carry no logical-space assignment.
   *
   * Logical-space assignment is an authored index, so an exterior wall or
   * foundation can correctly have no room assignment. This query filters only
   * `parent === null && space === null`; it does not diagnose missing
   * building-unit ownership.
   *
   * The reach path therefore belongs on the element hierarchy rather than on
   * the space tree, and that is the record's own arrangement:
   * {@link IAutoMovieBuiltEnvironment.buildings} states that ownership is total,
   * every element descending from exactly one unit's roots. A space is an index
   * over that hierarchy, so an unassigned element is not detached, only
   * unindexed.
   *
   * Building-unit root declarations can still name returned elements.
   * Descendants of these roots are intentionally absent from the result even
   * when they also have no space assignment; consumers must not read this as
   * the complete set of unassigned or unowned elements.
   *
   * A resolvable hierarchy is the precondition, which
   * `validateBuiltEnvironment` enforces by rejecting an unresolved parent and a
   * parent cycle.
   *
   * @param environment Building record to read.
   * @returns `<environment>/<element>` node ids of every root element with no
   *   space, in record order.
   */
  export function environmentUnclaimedElements(
    environment: IAutoMovieBuiltEnvironment,
  ): string[] {
    return environment.elements
      .filter(
        (element: IAutoMovieBuiltElement): boolean =>
          element.space === null && element.parent === null,
      )
      .map(
        (element: IAutoMovieBuiltElement): string =>
          `${environment.id}/${element.id}`,
      );
  }

  /**
   * The column-major world matrix of every element, displaced by its selected
   * operating state.
   *
   * The local matrix is rest transform times joint displacement; the world
   * matrix is parent world times local. Travel consequently carries
   * descendants, and {@link lowerBuiltEnvironment} and element measurements
   * share this staging.
   *
   * Omitting stateId selects each operation's current state. A string selects
   * that name wherever declared; an operation without it, or a member without a
   * value, stays at rest. A selector chooses a name or null per operation.
   * State and value lookup preserve the first matching entry. Validated records
   * require every member value and prohibit multiple members driving one
   * element; otherwise later operation iteration overwrites a shared driven
   * element's displacement.
   *
   * Parents must resolve and be acyclic: an unresolved parent throws a
   * TypeError and a cycle or sufficiently deep chain can exhaust the call
   * stack. The result holds one world matrix per element, by the element's
   * place in `environment.elements`.
   */
  export function environmentWorldMatrices(
    environment: IAutoMovieBuiltEnvironment,
    stateId?: IAutoMovieBuiltEnvironment.StateSelection,
  ): number[][] {
    const matrices: number[][] = [];
    const joints: (number[] | undefined)[] = operationDeltas(
      environment,
      stateId,
    );
    function read(place: number): number[] {
      const cached: number[] | undefined = matrices[place];
      if (cached !== undefined) return cached;
      const element: IAutoMovieBuiltElement = environment.elements[place]!;
      const rest: number[] = AutoMovieEngineMatrix4.compose(
        element.transform.translation,
        element.transform.rotation,
        element.transform.scale,
      );
      const joint: number[] | undefined = joints[place];
      const local: number[] =
        joint === undefined
          ? rest
          : AutoMovieEngineMatrix4.multiply(rest, joint);
      const world: number[] =
        element.parent === null
          ? local
          : AutoMovieEngineMatrix4.multiply(
              read(
                environment.elements.findIndex(
                  (candidate: IAutoMovieBuiltElement): boolean =>
                    candidate.id === element.parent,
                ),
              ),
              local,
            );
      matrices[place] = world;
      return world;
    }
    environment.elements.forEach(
      (_: IAutoMovieBuiltElement, place: number): number[] => read(place),
    );
    return matrices;
  }

  /**
   * Whether two world boxes share plan area on the ground plane.
   *
   * Only the `x` and `z` extents are compared, because a support question asks
   * whether one body stands over another, not whether they meet in height. The
   * comparisons are strict, so two footprints that only touch along an edge or
   * at a corner share no area and answer false.
   *
   * @param left One world box, in metres.
   * @param right The other world box, in metres.
   * @returns True when the two plan rectangles overlap with positive area.
   */
  export function footprintsOverlap(
    left: IAutoMovieSubjectBox,
    right: IAutoMovieSubjectBox,
  ): boolean {
    return (
      Math.max(left.min.x, right.min.x) < Math.min(left.max.x, right.max.x) &&
      Math.max(left.min.z, right.min.z) < Math.min(left.max.z, right.max.z)
    );
  }

  /**
   * The world box one compact population and its prototype geometry occupy.
   *
   * The placement law and authored prototype-local box define an envelope. Grid
   * and lattice folds use occupied hull slots, including a short final row;
   * scatter uses its declared disk, independent of realized seed samples.
   * Prototype-box corners use fixed rotations directly, or an enclosing
   * origin-centred sphere for a varying rotation range. Explicit layouts fold
   * the first count stored transforms, while validation reads all stored
   * transforms. These envelopes may include empty space, and binary64
   * arithmetic is not outward rounded. Visibility variation does not shrink the
   * envelope.
   *
   * `along-route` throws an `Error`: its slots follow a production-world route,
   * and a building record carries no field that can reach one.
   * `validateBuiltEnvironment` refuses such a population outright, so this
   * throws only for a caller handing over a world set directly.
   *
   * Every other input is checked by {@link validateBuiltPopulation}, the same
   * rules the building validator applies, and the first violation is thrown as
   * a `RangeError` naming its path under `$input`. The box is world-space, in
   * metres, and inclusive.
   *
   * @param set The population's instance-set design.
   * @param prototypeBounds The prototype's model-local box, in metres.
   * @returns A new world box enclosing every member the set can place.
   */
  export function instanceSetPlacementBounds(
    set: IAutoMovieInstanceSetDesign,
    prototypeBounds: IAutoMovieBuiltPopulation["prototypeBounds"],
  ): IAutoMovieSubjectBox {
    const layout: IAutoMovieInstanceSetDesign["layout"] = set.layout;
    if (layout.kind === "along-route")
      throw new Error(
        `instance set "${set.id}" is placed along world route "${layout.route}", which a built environment carries no field to resolve`,
      );
    const collector: IAutoMovieViolationCollector =
      new AutoMovieEngineViolationCollector();
    AutoMovieEngineArchitecture.validateBuiltPopulation(
      { set, prototypeBounds },
      "$input",
      collector,
    );
    const first: IAutoMovieConstraintViolation | undefined = collector.items[0];
    if (first !== undefined)
      throw new RangeError(
        `instance set "${set.id}" cannot be bounded: ${first.path} ${first.expected}`,
      );
    const corners: IAutoMovieVector3[] = prototypeBoxCorners(prototypeBounds);
    const facing: IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareAxisAngle(UP)(set.facingDeg);
    if (layout.kind === "explicit")
      return pointBounds(
        layout.transforms
          .slice(0, set.count)
          .flatMap(
            (
              transform: IAutoMovieExplicitInstanceTransform,
            ): IAutoMovieVector3[] => {
              const position: IAutoMovieVector3 = placeInstancePoint(
                set,
                transform.translation,
              );
              const rotation: IAutoMovieQuaternion =
                AutoMovieEngineQuaternion.normalize(
                  AutoMovieEngineQuaternion.multiply(
                    facing,
                    transform.rotation,
                  ),
                );
              return corners.map(
                (corner: IAutoMovieVector3): IAutoMovieVector3 =>
                  AutoMovieEngineVector3.add(
                    position,
                    AutoMovieEngineQuaternion.rotateVector(
                      rotation,
                      scaled(corner, transform.scale),
                    ),
                  ),
              );
            },
          ),
      )!;
    const placement: IAutoMovieSubjectBox =
      layout.kind === "scatter"
        ? {
            min: {
              x: set.anchor.x - layout.radius,
              y: set.anchor.y,
              z: set.anchor.z - layout.radius,
            },
            max: {
              x: set.anchor.x + layout.radius,
              y: set.anchor.y,
              z: set.anchor.z + layout.radius,
            },
          }
        : pointBounds(
            instanceSetExtremeSlots(set, layout).map(
              (point: IAutoMovieVector3): IAutoMovieVector3 =>
                placeInstancePoint(set, point),
            ),
          )!;
    const offset: IAutoMovieSubjectBox = prototypeOffsetBounds(set, corners);
    return {
      min: AutoMovieEngineVector3.add(placement.min, offset.min),
      max: AutoMovieEngineVector3.add(placement.max, offset.max),
    };
  }

  /**
   * Where an opening's panels stand, in world space, at one named state.
   *
   * Omitting the state answers for the state the record itself stands in, which
   * is the placement {@link lowerBuiltEnvironment} stages. Naming another one
   * answers for that state without editing the record, so a shot can ask where
   * the leaf would be when open without a second building.
   *
   * A state is a configuration rather than a moment. A door that swings on
   * screen is a shot `objectMotions` clip over the
   * {@link IAutoMovieOpeningPanelPlacement.node} ids this answers with, so the
   * architecture record never grows a second clock beside the shot's own.
   *
   * Entries follow the opening's panel order, each with the decomposed world
   * transform of the element the panel drives and a normalized rotation. Naming
   * a state applies it to every opening and run that declares a state with that
   * id, through {@link builtEnvironmentWorldMatrices}, so an ancestor leaf of
   * another opening moves too. An opening without an operation answers an empty
   * list. Throws an `Error` when the opening does not exist, the named state is
   * not one of its states, or a panel's element is missing from the record.
   *
   * @param environment Building record holding the opening.
   * @param openingId Id of the opening whose panels are placed.
   * @param stateId Operating state to answer for; the record's own when
   *   omitted.
   * @returns One placement per panel, in panel order.
   */
  export function openingPanelPlacements(
    environment: IAutoMovieBuiltEnvironment,
    openingId: string,
    stateId?: string,
  ): IAutoMovieOpeningPanelPlacement[] {
    const opening: IAutoMovieBuiltOpening = AutoMovieEngineBuiltEnvironmentWorkflow.requireOpening(
      environment,
      openingId,
    );
    const operation: IAutoMovieBuiltOpening["operation"] = opening.operation;
    if (operation === undefined) return [];
    if (
      stateId !== undefined &&
      !operation.states.some(
        (state: IAutoMovieOperationState): boolean => state.id === stateId,
      )
    )
      throw new Error(
        `opening "${openingId}" of built environment "${environment.id}" has no operating state "${stateId}"`,
      );
    const matrices: number[][] = environmentWorldMatrices(environment, stateId);
    return operation.panels.map(
      (panel: IAutoMovieMovablePanel): IAutoMovieOpeningPanelPlacement => {
        const matrix: number[] | undefined =
          matrices[
            environment.elements.findIndex(
              (element: IAutoMovieBuiltElement): boolean =>
                element.id === panel.element,
            )
          ];
        if (matrix === undefined)
          throw new Error(
            `built environment "${environment.id}" has no element "${panel.element}" for panel "${panel.id}"`,
          );
        const world: IBuiltOpeningPanelPlacementsWorld =
          AutoMovieEngineMatrix4.decompose(matrix);
        return {
          panel: panel.id,
          element: panel.element,
          node: `${environment.id}/${panel.element}`,
          position: world.position,
          rotation: AutoMovieEngineQuaternion.normalize(world.rotation),
          scale: world.scale,
        };
      },
    );
  }

  /**
   * The world volume each panel of an opening sweeps across its whole travel.
   *
   * The envelope is solved rather than sampled. Every corner of a turning leaf
   * traces `A + B cos(t) + D sin(t)` under the panel's own placement, and an
   * affine world matrix keeps that form, so each axis is a single cosine whose
   * extremes are its endpoints and the critical angles the travel actually
   * crosses. A sliding leaf is linear and reaches its extremes at its limits.
   * Nothing here judges whether a person can pass the leaf: this is the volume
   * a later clearance or collision analysis reads, not its verdict.
   *
   * The answer is per panel, and only that panel's own travel. Ancestors stand
   * where the environment's current state puts them, so an inner folding leaf
   * is measured against the outer leaf as it currently stands. That is the
   * volume this leaf sweeps from where the design has it, not the union over
   * every configuration a chain of leaves could reach between its named states.
   * A caller wanting that union asks for each state in turn and takes the hull
   * itself; inventing it here would quietly report a chain's envelope under one
   * panel's name.
   *
   * Each entry is a world-space axis-aligned box over the four corners of the
   * panel's `width` by `height` leaf, in panel order. An opening without an
   * operation answers an empty list. Throws an `Error` when the opening does
   * not exist, a panel's element is missing, or travel limits are non-finite,
   * unordered, empty, exclude rest at zero, or span more than a full revolute
   * turn plus `AutoMovieEngineFullTurnEpsilon`; these are the travel rules
   * `validateBuiltEnvironment` applies.
   *
   * @param environment Building record holding the opening.
   * @param openingId Id of the opening whose panels are swept.
   * @returns One swept box per panel, in panel order.
   */
  export function openingSweepEnvelope(
    environment: IAutoMovieBuiltEnvironment,
    openingId: string,
  ): IAutoMovieOpeningSweep[] {
    const opening: IAutoMovieBuiltOpening = AutoMovieEngineBuiltEnvironmentWorkflow.requireOpening(
      environment,
      openingId,
    );
    const operation: IAutoMovieBuiltOpening["operation"] = opening.operation;
    if (operation === undefined) return [];
    const staged: number[][] = environmentWorldMatrices(environment);
    return operation.panels.map(
      (panel: IAutoMovieMovablePanel): IAutoMovieOpeningSweep => {
        requireEnumerableTravel(environment, panel);
        const base: number[] = restingFrame(environment, staged, panel);
        const corners: IAutoMovieVector3[] = [
          { x: 0, y: 0, z: 0 },
          { x: panel.width, y: 0, z: 0 },
          { x: panel.width, y: panel.height, z: 0 },
          { x: 0, y: panel.height, z: 0 },
        ];
        const swept: IAutoMovieSubjectBox = AutoMovieEngineFraming.unionSubjectBoxes(
          corners.map(
            (corner: IAutoMovieVector3): IAutoMovieSubjectBox =>
              sweptCornerBounds(base, panel.motion, corner),
          ),
        )!;
        return {
          panel: panel.id,
          element: panel.element,
          min: swept.min,
          max: swept.max,
        };
      },
    );
  }

  /**
   * Whether a closed planar outline names enough distinct, finite corners,
   * reporting the first reason it does not.
   *
   * The minimum corner count differs by what the outline may carry: a straight
   * face needs three, while an outline whose edges may bulge needs only two,
   * because a full circle is two half-turn arcs and demanding a third corner
   * would outlaw a round oculus for no geometric reason. Then no two
   * consecutive corners, the closing pair included, may lie within
   * `AutoMovieEngineBuiltPlanarEpsilon` (1e-9 m) of each other. A failed count
   * stops before the later test, which could not be computed.
   *
   * @param outline Closed ring of corners, in metres.
   * @param least Fewest corners the outline may have.
   * @param path Violation path of the outline.
   * @param label Name of the outline in the messages.
   * @param collector Sink that receives the violations.
   * @returns True when the outline passed every check.
   */
  export function outlineIsClosed(
    outline: readonly IAutoMoviePlanarPoint[],
    least: number,
    path: string,
    label: string,
    collector: IAutoMovieViolationAppendSink,
  ): boolean {
    if (outline.length < least) {
      collector.push(
        "range",
        path,
        `${label} needs at least ${least} points, but had ${outline.length}`,
        outline.length,
      );
      return false;
    }

    if (AutoMovieEnginePlanarGeometry.polygonShortestEdge(outline) <= AutoMovieEngineBuiltPlanarEpsilon) {
      collector.push(
        "range",
        path,
        `${label} must not repeat a point at consecutive corners`,
        outline,
      );
      return false;
    }
    return true;
  }

  /**
   * One world box per drawn part of one placed element, in the model's part
   * order, or the element's world origin as a single degenerate box when it
   * draws no vertex.
   *
   * Each part is placed for this CPU measurement under its own transform and
   * then under the element's world matrix. The canonical geometry realizer
   * supplies primitive or bicubic vertices and borrows stated mesh vertices,
   * retaining finite partial recipe output. A part with no vertex adds no box.
   * A model the environment does not hold is `undefined`, because a runtime
   * model reference is a legal way to furnish a building whose bytes the record
   * never carries; such an element, and one whose parts draw nothing, keeps its
   * origin so the answer still says where the record put it.
   *
   * The union of the returned boxes is the element's whole world box, so the
   * per-element union query and the per-part queries read one measurement.
   *
   * These are CPU boxes of finite stated or tessellated vertices under
   * element-world and part-local TRS. Attached-bone transforms, skinning,
   * animation, loaded external geometry and GPU Float32 evaluation are outside
   * this measurement; enclosure of a rendered frame requires those extra
   * effects to be absent or separately bounded.
   */
  export function placedPartBoxes(
    model: IAutoMovieModel | undefined,
    world: number[],
  ): IAutoMovieSubjectBox[] {
    return preparePlacedPartBoxes(model)(world);
  }

  /**
   * The smallest axis-aligned box containing every given point, or null when
   * there is none.
   *
   * The corners are folded one point at a time rather than spread into
   * `Math.min`, so a list of any length, such as every vertex a space states,
   * returns a box instead of throwing a `RangeError` for too many call
   * arguments. A `NaN` coordinate propagates into the result. The box is new
   * and shares no object with the points.
   */
  export function pointBounds(
    points: readonly IAutoMovieVector3[],
  ): IAutoMovieSubjectBox | null {
    const first: IAutoMovieVector3 | undefined = points[0];
    if (first === undefined) return null;
    const min: IAutoMovieVector3 = { ...first };
    const max: IAutoMovieVector3 = { ...first };
    for (const point of points) {
      min.x = Math.min(min.x, point.x);
      min.y = Math.min(min.y, point.y);
      min.z = Math.min(min.z, point.z);
      max.x = Math.max(max.x, point.x);
      max.y = Math.max(max.y, point.y);
      max.z = Math.max(max.z, point.z);
    }
    return { min, max };
  }

  /**
   * Does one logical space's own stated volume contain a point?
   *
   * A celled space is the union of its half-space cells, a shelled space uses
   * its closed boundary, and a space with neither spelling contains nothing.
   * Descendant containment, room visibility, prop occupancy and basin
   * containment share this per-space reader.
   *
   * Boundary points are intended inside. Cell slack is 1e-9 in the plane's
   * scale, measured in metres only for unit normals. A shell is read by
   * `createMeshWindingQuery`: a point on a shell triangle within its
   * area-scaled slack is inside, and otherwise the winding number distinguishes
   * the outer region from inward-wound voids. Raw binary64 products and sums
   * can overflow or lose accuracy for extreme or nearly degenerate inputs; the
   * returned Boolean is not an exact containment certificate.
   *
   * @param space Logical space whose stated volume is tested.
   * @param point World point, in metres.
   * @returns True when the point lies inside or on the stated volume.
   */
  export function spaceContainsPoint(
    space: IAutoMovieBuiltSpace,
    point: IAutoMovieVector3,
  ): boolean {
    return prepareSpaceContainsPoint(space)(point);
  }

  /** Prepare the containment predicate for one logical space's stated volume. */
  export function prepareSpaceContainsPoint(
    space: IAutoMovieBuiltSpace,
  ): (point: IAutoMovieVector3) => boolean {
    if (space.shell !== undefined)
      return prepareSpaceShellContainsPoint(space.shell);
    const cells = space.cells.map((cell) =>
      cell.planes.map((plane) => ({
        normal: plane.normal,
        limit: plane.offset + builtSpaceContainmentSlack,
      })),
    );
    return (point) => cells.some((cell) =>
      cell.every(
        ({ normal, limit }): boolean =>
          normal.x * point.x +
            normal.y * point.y +
            normal.z * point.z <= limit,
      ),
    );
  }

  /**
   * Is the space's stated volume a single convex region?
   *
   * A caller deciding one rectangle against a convex region only has to test
   * its corners; against anything else the middle can fall through a notch, a
   * void, or the gap between two cells. This answers which of the two it is
   * holding, so the cheap test is taken exactly when it is exact.
   *
   * Only a celled space with exactly one cell answers true. A shell answers
   * false even when its triangles happen to bound a convex solid, and so does a
   * space that states no volume.
   *
   * @param space Logical space whose stated volume is classified.
   * @returns True only for a shell-less space with exactly one cell.
   */
  export function spaceIsConvex(space: IAutoMovieBuiltSpace): boolean {
    return space.shell === undefined && space.cells.length === 1;
  }

  /**
   * The closed interior observation population one logical space owes.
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
  export function spaceObservationStations(
    environment: IAutoMovieBuiltEnvironment,
    spaceId: string,
    options: IAutoMovieSpaceObservationStation.IOptions = {},
  ): IAutoMovieSpaceObservationStation[] {
    const space: IAutoMovieBuiltSpace = AutoMovieEngineBuiltEnvironmentWorkflow.requireSpace(
      environment,
      spaceId,
    );
    if (spaceStatesVolume(space) === false) return [];
    const obstacles: readonly IAutoMovieSubjectBox[] = options.obstacles ?? [];
    const bounds: IAutoMovieSubjectBox | null = spaceVolumeBounds(space);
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
   * Volume, in cubic metres, enclosed by a closed outward-wound shell.
   *
   * The divergence theorem over triangles: a sixth of the summed scalar triple
   * products. Voids subtract themselves through opposite winding. This is a
   * binary64 evaluation of the polyhedral formula, with cancellation and
   * overflow possible, especially for large coordinates far from the origin; it
   * is not an exact-arithmetic volume certificate.
   * {@link builtEnvironmentSpaceFidelity} reports the author's fidelity claim
   * for what the facets represent.
   *
   * A shell wound inward returns the negative of its volume, and a triangle
   * naming a missing vertex is skipped, as is a trailing index group shorter
   * than three; validation refuses an open shell and an out-of-range index
   * before this is reached.
   *
   * @param shell Closed triangle shell, in metres.
   * @returns Signed enclosed volume in cubic metres, positive for outward
   *   winding.
   */
  export function spaceShellVolume(shell: IAutoMovieSpaceShell): number {
    let sum: number = 0;
    for (let face: number = 0; face + 2 < shell.triangles.length; face += 3) {
      const a: IAutoMovieVector3 | undefined =
        shell.vertices[shell.triangles[face]!];
      const b: IAutoMovieVector3 | undefined =
        shell.vertices[shell.triangles[face + 1]!];
      const c: IAutoMovieVector3 | undefined =
        shell.vertices[shell.triangles[face + 2]!];
      if (a === undefined || b === undefined || c === undefined) continue;
      sum +=
        a.x * (b.y * c.z - b.z * c.y) +
        a.y * (b.z * c.x - b.x * c.z) +
        a.z * (b.x * c.y - b.y * c.x);
    }
    return sum / 6;
  }

  /**
   * Does a logical space bound a volume at all, in either spelling?
   *
   * A space with neither spelling is a semantic name, such as "the west wing".
   * Volume-dependent prop, visibility and fluid checks distinguish it from a
   * located region; using this query keeps shelled spaces from being mistaken
   * for unlocated ones.
   *
   * Tests presence, not closure or positive volume: a space whose only cells
   * are unbounded still answers true.
   *
   * @param space Logical space to classify.
   * @returns True when the space states at least one cell or a shell.
   */
  export function spaceStatesVolume(space: IAutoMovieBuiltSpace): boolean {
    return space.cells.length !== 0 || space.shell !== undefined;
  }

  /**
   * The ids of one space and of every space below it through `parent` links.
   *
   * The containment fold the space queries share: a storey contains what its
   * rooms contain, at any depth. The root id is always included, even when no
   * declared space carries it, so the caller decides whether an undeclared root
   * is an error. The set's iteration order is breadth-first discovery order;
   * callers that publish the population sort it.
   */
  export function spaceSubtree(
    spaces: readonly IAutoMovieBuiltSpace[],
    root: string,
  ): string[] {
    const queue: string[] = [root];
    for (let index: number = 0; index < queue.length; ++index)
      for (const space of spaces)
        if (space.parent === queue[index]! && !queue.includes(space.id))
          queue.push(space.id);
    return queue;
  }

  /**
   * The world box one logical space's own stated volume occupies.
   *
   * Both spellings answer here so no consumer has to know which one a space
   * used: a shelled space is bounded by its own vertices and a celled space by
   * the corners its half-spaces cut. A space that states no volume, and a space
   * whose cells close nothing, report null rather than a box of the origin.
   *
   * The box is world-space in metres. Every listed shell vertex counts, used by
   * a triangle or not, and an unbounded cell contributes only the corners it
   * has, so its extent can be understated.
   *
   * @param space Logical space whose stated volume is boxed.
   * @returns A new world box, or null when the space states no corner.
   */
  export function spaceVolumeBounds(
    space: IAutoMovieBuiltSpace,
  ): IAutoMovieSubjectBox | null {
    return pointBounds(
      space.shell !== undefined
        ? space.shell.vertices
        : space.cells.flatMap(
            (cell: IAutoMovieConvexSpaceCell): IAutoMovieVector3[] =>
              convexCellVertices(cell),
          ),
    );
  }
}

interface IBuiltBoundaryWallCutBounds {
  min: IAutoMoviePlanarPoint;
  max: IAutoMoviePlanarPoint;
}

interface IBuiltBoundaryWallCutHole {
  min: IAutoMoviePlanarPoint;
  max: IAutoMoviePlanarPoint;
}

interface IBuiltConnectorCarriagePlacementsWorld {
  position: IAutoMovieVector3;
  rotation: IAutoMovieQuaternion;
  scale: IAutoMovieVector3;
}

/*
 * The point an arc length reaches along a route polyline.
 *
 * The caller has already refused a route with no measurable length, so the
 * segment the length falls in always exists; a length past the end is
 * extrapolated along the last segment.
 */
function routePointAt(
  route: readonly IAutoMovieVector3[],
  cumulative: readonly number[],
  target: number,
): IAutoMovieVector3 {
  let index: number = 0;
  while (index + 2 < route.length && cumulative[index + 1]! < target)
    index += 1;
  const span: number = cumulative[index + 1]! - cumulative[index]!;
  const ratio: number = span <= 0 ? 0 : (target - cumulative[index]!) / span;
  const from: IAutoMovieVector3 = route[index]!;
  const to: IAutoMovieVector3 = route[index + 1]!;
  return {
    x: from.x + (to.x - from.x) * ratio,
    y: from.y + (to.y - from.y) * ratio,
    z: from.z + (to.z - from.z) * ratio,
  };
}

/*
 * A half-space `dot(normal, point) <= offset`.
 */
interface IPlane {
  /*
   * Outward normal; unit length once read through unitPlane.
   */
  normal: IAutoMovieVector3;

  /*
   * Offset along the normal, scaled with it.
   */
  offset: number;
}

/*
 * Read a plane as a unit normal and its matching offset, or null if degenerate.
 */
function unitPlane(plane: IPlane): IPlane | null {
  const length: number = AutoMovieEngineVector3.length(plane.normal);
  if (length <= ObservationGeometry.Epsilon) return null;
  return {
    normal: AutoMovieEngineVector3.scale(plane.normal, 1 / length),
    offset: plane.offset / length,
  };
}

/*
 * Place a point of a face's planar outline in world space.
 */
function placeOnFace(
  face: IAutoMovieBoundaryFace,
  point: IAutoMoviePlanarPoint,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.add(
    face.origin,
    AutoMovieEngineQuaternion.rotateVector(face.rotation, {
      x: point.x,
      y: point.y,
      z: 0,
    }),
  );
}

/*
 * One resolved body with its locator and its position in body order.
 */
interface ISweptBody extends IAutoMovieBuiltPlacementBody {
  /*
   * The locator the body was resolved from.
   */
  locator: IAutoMovieBuiltPlacementBodyLocator;

  /*
   * Position among resolved bodies, which breaks ties and orders each pair.
   */
  index: number;
}

/*
 * The volume of one box, zero when any extent is flat.
 */
function boxVolume(box: IAutoMovieSubjectBox): number {
  return (
    Math.max(0, box.max.x - box.min.x) *
    Math.max(0, box.max.y - box.min.y) *
    Math.max(0, box.max.z - box.min.z)
  );
}

/*
 * How much solid a body's parts hold, which is not the volume of its box.
 */
function solidVolume(parts: readonly IAutoMovieSubjectBox[]): number {
  return parts.reduce(
    (total: number, part: IAutoMovieSubjectBox): number =>
      total + boxVolume(part),
    0,
  );
}

/*
 * The volume two boxes share, zero when they only touch or miss.
 */
function sharedVolume(
  left: IAutoMovieSubjectBox,
  right: IAutoMovieSubjectBox,
): number {
  return (
    Math.max(
      0,
      Math.min(left.max.x, right.max.x) - Math.max(left.min.x, right.min.x),
    ) *
    Math.max(
      0,
      Math.min(left.max.y, right.max.y) - Math.max(left.min.y, right.min.y),
    ) *
    Math.max(
      0,
      Math.min(left.max.z, right.max.z) - Math.max(left.min.z, right.min.z),
    )
  );
}

/*
 * A resolved support: the face it bears on and how that face was derived.
 */
interface IResolvedSupport {
  /*
   * Polygon and height rule sampled by the gap query.
   */
  face: IAutoMoviePropSupportFace;

  /*
   * Provenance of the support's measured proxy.
   */
  basis: AutoMovieBuiltPlacementBasis;
}

/*
 * The face a support bears on, or null when it does not resolve.
 *
 * A support's union box puts the bearing face at the highest point of the whole
 * body, which for a shelf is the back panel rather than the board an object
 * rests on, so a correctly seated object would read as floating by the height
 * of a part it is nowhere near. The face is therefore the top of the part
 * bearingSolid picks.
 */
function resolveSupport(
  environment: IAutoMovieBuiltEnvironment,
  locator: IAutoMovieBuiltPlacementSupportLocator,
  subject: IAutoMovieBuiltPlacementBounds | null,
): IResolvedSupport | null {
  if (locator.kind === "surface") {
    const entry: IAutoMovieBuiltSurface | undefined = environment.surfaces.find(
      (candidate: IAutoMovieBuiltSurface): boolean =>
        candidate.surface.id === locator.id,
    );
    if (entry === undefined) return null;
    const polygon: IAutoMovieFootprint = AutoMovieEngineSpace.surfaceFootprint(
      entry.surface,
    );
    if (AutoMovieEngineSpace.footprintConvexPieces(polygon).length === 0)
      return null;
    return {
      face: { polygon, height: entry.surface },
      basis: "surface-height-rule",
    };
  }
  const body: IAutoMovieBuiltPlacementBody | null = AutoMovieEngineBuiltEnvironmentWorkflow.resolvePlacementBody(
    {
      environment,
      target: locator,
      parts: (elementId: string): IAutoMovieSubjectBox[] | null =>
        AutoMovieEngineBuiltEnvironment.environmentElementPartBounds(
          environment,
          elementId,
        ),
    },
  );
  if (body === null) return null;
  const { min, max }: IAutoMovieSubjectBox = bearingSolid(body, subject);
  return {
    face: {
      polygon: {
        outer: AutoMovieEngineSpace.footprintRing([
          { x: min.x, y: max.y, z: min.z },
          { x: max.x, y: max.y, z: min.z },
          { x: max.x, y: max.y, z: max.z },
          { x: min.x, y: max.y, z: max.z },
        ]),
        holes: [],
      },
      height: { height: { kind: "constant", value: max.y } },
    },
    basis: body.bounds.basis,
  };
}

/*
 * The solid a subject bears on, chosen from the solids it stands over.
 *
 * Nearest underside rather than highest: a subject resting on a low board and a
 * subject sunk into a high one are different answers, and choosing the highest
 * part would report the first as floating by the height of the second.
 *
 * A subject over none of the solids gets the first of them rather than the
 * union. It is over no part, so any part answers `not-over-support`, which is
 * the truth; the union would have said it stands over the body, and a notch in
 * an L-shaped body is exactly where that reappears. A single-solid body, and a
 * subject that did not resolve, yield the body's own box.
 */
function bearingSolid(
  body: IAutoMovieBuiltPlacementBody,
  subject: IAutoMovieBuiltPlacementBounds | null,
): IAutoMovieSubjectBox {
  if (subject === null || body.solids.length < 2) return body.bounds;
  const over: IAutoMovieSubjectBox[] = body.solids.filter(
    (solid: IAutoMovieSubjectBox): boolean =>
      AutoMovieEngineBuiltEnvironment.footprintsOverlap(solid, subject),
  );
  if (over.length === 0) return body.solids[0]!;
  return over.reduce(
    (
      best: IAutoMovieSubjectBox,
      solid: IAutoMovieSubjectBox,
    ): IAutoMovieSubjectBox =>
      Math.abs(solid.max.y - subject.min.y) <
      Math.abs(best.max.y - subject.min.y)
        ? solid
        : best,
  );
}

/*
 * One resolved body of the building, with the locator that names it.
 */
interface IResolvedBody {
  /*
   * Declared identity retained in the report.
   */
  locator: IAutoMovieBuiltPlacementBodyLocator;

  /*
   * Resolved CPU bounds and part-box proxies.
   */
  body: IAutoMovieBuiltPlacementBody;
}

/*
 * One solid a body fills, with the body that owns it.
 */
interface ICandidateSolid {
  /*
   * Axis-aligned part box whose top is considered for support.
   */
  solid: IAutoMovieSubjectBox;

  /*
   * Body excluded when the subject would otherwise support itself.
   */
  owner: IResolvedBody;
}

/*
 * Every element and population of one building, resolved once.
 *
 * The building is staged once for every element's parts, and each body is then
 * resolved from that table. Resolving an element means tessellating its model
 * and walking its transform chain, so repeating it per body is the cost that
 * would make a whole-building sweep unusable.
 */
function resolveBodies(
  environment: IAutoMovieBuiltEnvironment,
): IResolveBodiesResult {
  const parts: (IAutoMovieSubjectBox[] | undefined)[] =
    AutoMovieEngineBuiltEnvironment.environmentPartBoxes(environment);
  const locators: IAutoMovieBuiltPlacementBodyLocator[] = [
    ...environment.elements.map(
      (
        element: IAutoMovieBuiltElement,
      ): IAutoMovieBuiltPlacementBodyLocator => ({
        kind: "element",
        id: element.id,
      }),
    ),
    ...(environment.populations ?? []).map(
      (
        population: IAutoMovieBuiltPopulation,
      ): IAutoMovieBuiltPlacementBodyLocator => ({
        kind: "population",
        id: population.set.id,
      }),
    ),
  ];
  const resolved: IResolvedBody[] = [];
  const unresolved: IAutoMovieBuiltPlacementBodyLocator[] = [];
  for (const locator of locators) {
    const body: IAutoMovieBuiltPlacementBody | null = AutoMovieEngineBuiltEnvironmentWorkflow.resolvePlacementBody(
      {
        environment,
        target: locator,
        parts: (elementId: string): IAutoMovieSubjectBox[] | undefined =>
          parts[
            environment.elements.findIndex(
              (element: IAutoMovieBuiltElement): boolean =>
                element.id === elementId,
            )
          ],
      },
    );
    if (body === null) unresolved.push(locator);
    else resolved.push({ locator, body });
  }
  return { resolved, unresolved };
}

/*
 * The first index of a top-height-descending list at or below one height.
 *
 * A binary search rather than a scan, because the bodies above a subject are
 * the many in a tall building and reading past them is the cost this ordering
 * exists to avoid.
 */
function firstAtOrBelow(
  descending: readonly ICandidateSolid[],
  ceiling: number,
): number {
  let low: number = 0;
  let high: number = descending.length;
  while (low < high) {
    const middle: number = (low + high) >>> 1;
    if (descending[middle]!.solid.max.y > ceiling) low = middle + 1;
    else high = middle;
  }
  return low;
}

interface IResolveBodiesResult {
  resolved: IResolvedBody[];
  unresolved: IAutoMovieBuiltPlacementBodyLocator[];
}

/*
 * The element-local displacement every moving member carries in one state.
 */
function operationDeltas(
  environment: IAutoMovieBuiltEnvironment,
  stateId: IAutoMovieBuiltEnvironment.StateSelection | undefined,
): (number[] | undefined)[] {
  function choose(
    member: IAutoMovieBuiltEnvironment.IOperatingMember,
    current: string,
  ): string | null {
    return typeof stateId === "function"
      ? stateId(member)
      : (stateId ?? current);
  }
  const deltas: (number[] | undefined)[] = [];
  for (const opening of environment.openings) {
    const operation: IAutoMovieBuiltOpening["operation"] = opening.operation;
    if (operation === undefined) continue;
    const wanted: string | null = choose(opening, operation.state);
    const state: IAutoMovieOperationState | undefined = operation.states.find(
      (candidate: IAutoMovieOperationState): boolean => candidate.id === wanted,
    );
    if (state !== undefined) applyPanelState(environment.elements, operation.panels, state, deltas);
  }
  for (const connector of environment.connectors) {
    const operation: IAutoMovieBuiltConnector["operation"] =
      connector.operation;
    if (operation === undefined) continue;
    const wanted: string | null = choose(connector, operation.state);
    const state: IAutoMovieConnectorState | undefined = operation.states.find(
      (candidate: IAutoMovieConnectorState): boolean => candidate.id === wanted,
    );
    if (state !== undefined)
      applyCarriageState(
        environment.elements,
        operation.carriages,
        state,
        deltas,
      );
  }
  return deltas;
}

/*
 * Place every panel of one opening at the travel a state gives it.
 */
function applyPanelState(
  elements: readonly IAutoMovieBuiltElement[],
  panels: readonly IAutoMovieMovablePanel[],
  state: IAutoMovieOperationState,
  deltas: (number[] | undefined)[],
): void {
  for (const panel of panels) {
    const entry: IAutoMoviePanelValue | undefined = state.panels.find(
      (candidate: IAutoMoviePanelValue): boolean => candidate.panel === panel.id,
    );
    if (entry === undefined) continue;
    const place: number = elements.findIndex(
      (element: IAutoMovieBuiltElement): boolean => element.id === panel.element,
    );
    if (place >= 0) deltas[place] = travelDelta(panel.motion, entry.value);
  }
}

/*
 * Place every carriage of one run at the travel a state gives it.
 */
function applyCarriageState(
  elements: readonly IAutoMovieBuiltElement[],
  carriages: readonly IAutoMovieConnectorCarriage[],
  state: IAutoMovieConnectorState,
  deltas: (number[] | undefined)[],
): void {
  for (const carriage of carriages) {
    const entry: IAutoMovieCarriageValue | undefined = state.carriages.find(
      (candidate: IAutoMovieCarriageValue): boolean =>
        candidate.carriage === carriage.id,
    );
    if (entry === undefined) continue;
    const place: number = elements.findIndex(
      (element: IAutoMovieBuiltElement): boolean =>
        element.id === carriage.element,
    );
    if (place >= 0) deltas[place] = travelDelta(carriage.motion, entry.value);
  }
}

/*
 * The element-local displacement one moving member carries at one value.
 */
function travelDelta(motion: IAutoMovieTravelMotion, value: number): number[] {
  const axis: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(motion.axis);
  const unit: IAutoMovieVector3 = { x: 1, y: 1, z: 1 };
  if (motion.kind === "prismatic")
    return AutoMovieEngineMatrix4.compose(
      AutoMovieEngineVector3.scale(axis, value),
      { x: 0, y: 0, z: 0, w: 1 },
      unit,
    );
  const sine: number = Math.sin(value / 2);
  const rotation: IAutoMovieQuaternion = {
    x: axis.x * sine,
    y: axis.y * sine,
    z: axis.z * sine,
    w: Math.cos(value / 2),
  };
  // Turning about a pivot is a turn about the origin plus the offset that puts
  // the pivot back where it was.
  return AutoMovieEngineMatrix4.compose(
    AutoMovieEngineVector3.subtract(
      motion.pivot,
      AutoMovieEngineQuaternion.rotateVector(rotation, motion.pivot),
    ),
    rotation,
    unit,
  );
}

/*
 * A grid or lattice layout, the two kinds bounded by their hull slots.
 */
type IGridLayout =
  | IAutoMovieInstanceSetLayoutGrid
  | IAutoMovieInstanceSetLayoutLattice;

/*
 * Place one layout-local point under the set's anchor and base heading.
 */
function placeInstancePoint(
  set: IAutoMovieInstanceSetDesign,
  point: IAutoMovieVector3,
): IAutoMovieVector3 {
  const radians: number = (set.facingDeg * Math.PI) / 180;
  const cosine: number = Math.cos(radians);
  const sine: number = Math.sin(radians);
  return {
    x: set.anchor.x + point.x * cosine + point.z * sine,
    y: set.anchor.y + point.y,
    z: set.anchor.z - point.x * sine + point.z * cosine,
  };
}

/*
 * Scale one model-local point per axis.
 */
function scaled(
  point: IAutoMovieVector3,
  scale: IAutoMovieVector3,
): IAutoMovieVector3 {
  return {
    x: point.x * scale.x,
    y: point.y * scale.y,
    z: point.z * scale.z,
  };
}

/*
 * The eight corners of one model-local box, duplicates included when flat.
 */
function prototypeBoxCorners(
  bounds: IAutoMovieBuiltPopulation["prototypeBounds"],
): IAutoMovieVector3[] {
  return AutoMovieEngineVector3.boxCorners(bounds.min, bounds.max);
}

/*
 * The prototype offset shared by every compact, non-explicit layout slot.
 */
function prototypeOffsetBounds(
  set: IAutoMovieInstanceSetDesign,
  corners: readonly IAutoMovieVector3[],
): IAutoMovieSubjectBox {
  const scaleRange: IAutoMovieInstanceSetDesign["variation"]["scale3"] =
    set.variation.scale3;
  const scales: IAutoMovieVector3[] =
    scaleRange === undefined
      ? [set.variation.scale.min, set.variation.scale.max].map(
          (scale: number): IAutoMovieVector3 => ({
            x: scale,
            y: scale,
            z: scale,
          }),
        )
      : AutoMovieEngineVector3.boxCorners(scaleRange.min, scaleRange.max);
  const rotationRange: IAutoMovieInstanceSetDesign["variation"]["rotationDeg"] =
    set.variation.rotationDeg;
  const rotationVaries: boolean =
    rotationRange !== undefined &&
    (rotationRange.x.min !== rotationRange.x.max ||
      rotationRange.y.min !== rotationRange.y.max ||
      rotationRange.z.min !== rotationRange.z.max);
  if (rotationVaries) {
    let radius: number = 0;
    for (const corner of corners)
      for (const scale of scales) {
        const reach: IAutoMovieVector3 = scaled(corner, scale);
        radius = Math.max(radius, Math.hypot(reach.x, reach.y, reach.z));
      }
    return {
      min: { x: -radius, y: -radius, z: -radius },
      max: { x: radius, y: radius, z: radius },
    };
  }
  const variationRotation: IAutoMovieQuaternion =
    rotationRange === undefined
      ? AutoMovieEngineQuaternion.identity()
      : AutoMovieEngineQuaternion.prepareFromEuler()({
          x: rotationRange.x.min,
          y: rotationRange.y.min,
          z: rotationRange.z.min,
          order: "XYZ",
        });
  const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize(
    AutoMovieEngineQuaternion.multiply(
      AutoMovieEngineQuaternion.prepareAxisAngle(UP)(set.facingDeg),
      variationRotation,
    ),
  );
  return AutoMovieEngineBuiltEnvironment.pointBounds(
    corners.flatMap((corner: IAutoMovieVector3): IAutoMovieVector3[] =>
      scales.map((scale: IAutoMovieVector3): IAutoMovieVector3 =>
        AutoMovieEngineQuaternion.rotateVector(rotation, scaled(corner, scale)),
      ),
    ),
  )!;
}

/*
 * The set-local points that can carry a deterministic layout's extremes.
 *
 * A rotated point set's world box is the box of its convex hull's corners, so a
 * lattice needs its corners rather than its slots. The last row of a grid may
 * be short, which is why the corner list is not simply four: the hull then has
 * the full rows' far corner and the short row's own end, and taking the full
 * rectangle instead would report a column of slate nobody laid. A lattice's top
 * layer reuses the full layer's corners; the heading turns only about the
 * vertical, so the full layer below already sets the horizontal extent.
 */
function instanceSetExtremeSlots(
  set: IAutoMovieInstanceSetDesign,
  layout: IGridLayout,
): IAutoMovieVector3[] {
  const perLayer: number = layout.rows * layout.columns;
  const layers: number =
    layout.kind === "lattice" ? Math.ceil(set.count / perLayer) : 1;
  const withinLayer: number =
    layers > 1 ? perLayer : Math.min(set.count, perLayer);
  const top: number =
    layout.kind === "lattice" ? (layers - 1) * layout.spacing.y : 0;
  const heights: number[] = top === 0 ? [0] : [0, top];
  return gridExtremeCells(withinLayer, layout.columns).flatMap(
    (cell: { column: number; row: number }): IAutoMovieVector3[] =>
      heights.map(
        (y: number): IAutoMovieVector3 => ({
          x: (cell.column - (layout.columns - 1) / 2) * layout.spacing.x,
          y,
          z: cell.row * layout.spacing.z,
        }),
      ),
  );
}

/*
 * The hull corners of `count` slots laid row-major into `columns` columns.
 */
function gridExtremeCells(
  count: number,
  columns: number,
): Array<IGridExtremeCellsResultItem> {
  const rows: number = Math.ceil(count / columns);
  const last: number = count - (rows - 1) * columns;
  if (rows === 1)
    return [
      { column: 0, row: 0 },
      { column: last - 1, row: 0 },
    ];
  return [
    { column: 0, row: 0 },
    { column: columns - 1, row: 0 },
    { column: 0, row: rows - 1 },
    { column: last - 1, row: rows - 1 },
    ...(last === columns ? [] : [{ column: columns - 1, row: rows - 2 }]),
  ];
}

interface IGridExtremeCellsResultItem {
  column: number;
  row: number;
}

interface IBuiltOpeningPanelPlacementsWorld {
  position: IAutoMovieVector3;
  rotation: IAutoMovieQuaternion;
  scale: IAutoMovieVector3;
}

/*
 * The world frame a panel's leaf stands in with its own travel at rest.
 *
 * The panel's own displacement is the last factor of its local matrix and moves
 * nothing above it, so its parent's staged matrix times its rest transform is
 * exactly the staging with that one joint removed.
 */
function restingFrame(
  environment: IAutoMovieBuiltEnvironment,
  staged: readonly number[][],
  panel: IAutoMovieMovablePanel,
): number[] {
  const element: IAutoMovieBuiltElement | undefined =
    environment.elements.find(
      (candidate: IAutoMovieBuiltElement): boolean =>
        candidate.id === panel.element,
    );
  if (element === undefined)
    throw new Error(
      `built environment "${environment.id}" has no element "${panel.element}" for panel "${panel.id}"`,
    );
  const rest: number[] = AutoMovieEngineMatrix4.compose(
    element.transform.translation,
    element.transform.rotation,
    element.transform.scale,
  );
  return element.parent === null
    ? rest
    : AutoMovieEngineMatrix4.multiply(
        staged[
          environment.elements.findIndex(
            (candidate: IAutoMovieBuiltElement): boolean =>
              candidate.id === element.parent,
          )
        ]!,
        rest,
      );
}

/*
 * Refuse a panel whose travel the swept envelope could not enumerate.
 *
 * Travel must be ordered, nonempty and contain rest at zero, as
 * `validateBuiltEnvironment` requires. Together with the revolute full-turn cap
 * this bounds the absolute critical-angle indices, so incrementing an index
 * cannot stall at a large finite floating-point value. Direct callers receive a
 * named refusal instead of entering an enumeration outside those premises.
 */
function requireEnumerableTravel(
  environment: IAutoMovieBuiltEnvironment,
  panel: IAutoMovieMovablePanel,
): void {
  const { min, max }: IAutoMovieTravelMotion = panel.motion;
  if (
    min > 0 ||
    max < 0 ||
    max <= min ||
    (panel.motion.kind === "revolute" &&
      max - min > 2 * Math.PI + AutoMovieEngineFullTurnEpsilon)
  )
    throw new Error(
      `panel "${panel.id}" of built environment "${environment.id}" travels [${min}, ${max}], which no swept envelope can enumerate`,
    );
}

/*
 * Apply a column-major matrix to a point.
 */
function applyMatrix(
  matrix: readonly number[],
  point: IAutoMovieVector3,
): IAutoMovieVector3 {
  const moved: IAutoMovieVector3 = AutoMovieEngineMatrix4.transformDirection(
    matrix,
    point,
  );
  return {
    x: moved.x + matrix[12]!,
    y: moved.y + matrix[13]!,
    z: moved.z + matrix[14]!,
  };
}

/*
 * The world bounds one leaf corner reaches across a panel's whole travel.
 */
function sweptCornerBounds(
  base: readonly number[],
  motion: IAutoMovieTravelMotion,
  corner: IAutoMovieVector3,
): IAutoMovieSubjectBox {
  const axis: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(motion.axis);
  if (motion.kind === "prismatic")
    return AutoMovieEngineBuiltEnvironment.pointBounds(
      [motion.min, motion.max].map(
        (value: number): IAutoMovieVector3 =>
          applyMatrix(
            base,
            AutoMovieEngineVector3.add(
              corner,
              AutoMovieEngineVector3.scale(axis, value),
            ),
          ),
      ),
    )!;
  const offset: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    corner,
    motion.pivot,
  );
  const along: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    axis,
    AutoMovieEngineVector3.dot(axis, offset),
  );
  const center: IAutoMovieVector3 = applyMatrix(
    base,
    AutoMovieEngineVector3.add(motion.pivot, along),
  );
  const cosine: IAutoMovieVector3 = AutoMovieEngineMatrix4.transformDirection(
    base,
    AutoMovieEngineVector3.subtract(offset, along),
  );
  const sine: IAutoMovieVector3 = AutoMovieEngineMatrix4.transformDirection(
    base,
    AutoMovieEngineVector3.cross(axis, offset),
  );
  function reach(component: "x" | "y" | "z"): ISweptCornerBoundsReachResult {
    const phase: number = Math.atan2(sine[component], cosine[component]);
    const angles: number[] = [motion.min, motion.max];
    const first: number = Math.ceil((motion.min - phase) / Math.PI);
    const last: number = Math.floor((motion.max - phase) / Math.PI);
    for (let step: number = first; step <= last; ++step)
      angles.push(phase + step * Math.PI);
    const values: number[] = angles.map(
      (angle: number): number =>
        center[component] +
        cosine[component] * Math.cos(angle) +
        sine[component] * Math.sin(angle),
    );
    return { low: Math.min(...values), high: Math.max(...values) };
  }
  const x: { low: number; high: number } = reach("x");
  const y: { low: number; high: number } = reach("y");
  const z: { low: number; high: number } = reach("z");
  return {
    min: { x: x.low, y: y.low, z: z.low },
    max: { x: x.high, y: y.high, z: z.high },
  };
}

interface ISweptCornerBoundsReachResult {
  low: number;
  high: number;
}

/*
 * The world box one drawn part fills, or null when it has no vertex.
 */
function preparePlacedPartBoxes(
  model: IAutoMovieModel | undefined,
): (world: number[]) => IAutoMovieSubjectBox[] {
  const parts: IPreparedPartBox[] = [];
  for (const part of model?.parts ?? []) {
    const positions: readonly number[] = AutoMovieEngineGeometry.realizeGeometry(
      part.geometry,
    ).mesh.positions;
    if (positions.length < 3) continue;
    const local: number[] | null = part.transform === null
      ? null
      : AutoMovieEngineMatrix4.compose(
          part.transform.translation,
          part.transform.rotation,
          part.transform.scale,
        );
    parts.push({ positions, local });
  }
  return (world: number[]): IAutoMovieSubjectBox[] => {
    if (parts.length > 0) return parts.map(({ positions, local }) =>
      placedPartBox(positions, local === null ? world : AutoMovieEngineMatrix4.multiply(world, local)),
    );
    const origin: IAutoMovieVector3 = AutoMovieEngineMatrix4.position(world);
    return [{ min: { ...origin }, max: { ...origin } }];
  };
}

interface IPreparedPartBox {
  positions: readonly number[];
  local: number[] | null;
}

function placedPartBox(
  positions: readonly number[],
  m: number[],
): IAutoMovieSubjectBox {
  const box: IAutoMovieSubjectBox = {
    min: { x: Infinity, y: Infinity, z: Infinity },
    max: { x: -Infinity, y: -Infinity, z: -Infinity },
  };
  for (let index: number = 0; index + 2 < positions.length; index += 3) {
    const px: number = positions[index]!;
    const py: number = positions[index + 1]!;
    const pz: number = positions[index + 2]!;
    const x: number = m[0]! * px + m[4]! * py + m[8]! * pz + m[12]!;
    const y: number = m[1]! * px + m[5]! * py + m[9]! * pz + m[13]!;
    const z: number = m[2]! * px + m[6]! * py + m[10]! * pz + m[14]!;
    box.min.x = Math.min(box.min.x, x);
    box.min.y = Math.min(box.min.y, y);
    box.min.z = Math.min(box.min.z, z);
    box.max.x = Math.max(box.max.x, x);
    box.max.y = Math.max(box.max.y, y);
    box.max.z = Math.max(box.max.z, z);
  }
  return box;
}

/*
 * Is a point inside or on a closed shell?
 *
 * The shell is not validated here, so its triples are admitted as the
 * arithmetic can read them: a triple naming a missing vertex and
 * a trailing incomplete triple are dropped before the winding query, which
 * would refuse them, and a shell with no triangle left contains nothing. For a
 * closed consistently wound shell, inward void walls cancel the outer winding
 * in the void, so the void reads empty.
 */
function prepareSpaceShellContainsPoint(
  shell: IAutoMovieSpaceShell,
): (point: IAutoMovieVector3) => boolean {
  const positions: number[] = [];
  for (let face: number = 0; face + 2 < shell.triangles.length; face += 3) {
    const corners: IAutoMovieVector3[] = [];
    for (let corner: number = 0; corner < 3; ++corner) {
      const vertex: IAutoMovieVector3 | undefined =
        shell.vertices[shell.triangles[face + corner]!];
      if (vertex === undefined) break;
      corners.push(vertex);
    }
    if (corners.length < 3) continue;
    for (const corner of corners) positions.push(corner.x, corner.y, corner.z);
  }
  if (positions.length === 0) return () => false;
  try {
    const winding = AutoMovieEngineGeometry.createMeshWindingQuery({
      positions,
      normals: null,
      uvs: null,
      indices: null,
      skin: null,
    });
    return (point) => {
      const answer: IAutoMovieMeshWinding = winding([
        point.x,
        point.y,
        point.z,
      ]);
      return answer.surface || answer.inside;
    };
  } catch (error) {
    return (): never => {
      throw error;
    };
  }
}

/*
 * A station's aimed pose, or null when it could not be placed.
 */
type IStationPose = IAutoMovieSpaceObservationStation["pose"];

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
  return AutoMovieEngineBuiltEnvironment.spaceContainsPoint(space, eye)
    ? eye
    : interior;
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
