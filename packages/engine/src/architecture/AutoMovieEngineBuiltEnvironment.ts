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
import { ObservationGeometry } from "../internal/built-space-observation/ObservationGeometry";
import { prepareSpaceObservationStations } from "../internal/built-space-observation/prepareSpaceObservationStations";
import { boundWorldPoints } from "../internal/world-point-bounds/boundWorldPoints";
import { builtSpaceContainsPoint } from "../internal/built-space-volume/builtSpaceContainsPoint";
import { builtSpaceIsConvex } from "../internal/built-space-volume/builtSpaceIsConvex";
import { builtSpaceStatesVolume } from "../internal/built-space-volume/builtSpaceStatesVolume";
import { enumerateConvexCellVertices } from "../internal/built-space-volume/enumerateConvexCellVertices";
import { prepareBuiltSpaceContainment } from "../internal/built-space-volume/prepareBuiltSpaceContainment";
import { readBuiltSpaceVolumeBounds } from "../internal/built-space-volume/readBuiltSpaceVolumeBounds";
import { signedBuiltSpaceShellVolume } from "../internal/built-space-volume/signedBuiltSpaceShellVolume";

/*
 * The world up axis every population heading turns about.
 */
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
/** Public operations for Auto Movie Engine Built Environment. */
export namespace AutoMovieEngineBuiltEnvironment {
  /**
   * Lower a declared boundary face into a rectangular wall cut.
   *
   * Use profile hull bounds as rectangular void proxies. Their positions are
   * measured in metres from the panel's lower-left corner, in record order. An
   * unknown boundary or absent face throws.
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
   * Place one connector's carriages in world space and authored order.
   *
   * Default to the current state. A named state applies to every operation
   * declaring it, with unmatched operations at rest. Return an empty list for
   * an absent operation. Missing connectors, states or carriage elements
   * throw.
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
   * Measure traversal geometry and locate stations along the route.
   *
   * Rise is signed Y displacement, run is XZ length, and length is measured in
   * 3D, all in metres. Use arc-length fractions and preserve authored facing,
   * or `null` . Unknown connectors, short routes and zero length throw.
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
   * Read a connector's constant or piecewise-linear section in metres.
   *
   * Return `null` for an incomplete constant section. Varying sections hold
   * after the last station and extend the first segment before the first
   * station. The caller owns fraction validation.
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
   * Read a connector section in metres at one arc-length fraction.
   *
   * The width and headroom interpolate between authored stations. An unknown
   * connector, absent section or fraction outside `[0, 1]` throws.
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

  /** Read a connector's endpoints and landings in authored route order. */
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
   * Enumerate a convex cell's finite corners in first plane-triple order.
   *
   * Normalize the half-spaces first. An unbounded cell contributes only the finite vertices its constraints establish.
   */
  export function convexCellVertices(
    cell: IAutoMovieConvexSpaceCell,
  ): IAutoMovieVector3[] {
    return enumerateConvexCellVertices(cell);
  }

  /**
   * Visit roots and descendants breadth-first in discovery order.
   *
   * Include unknown roots. Visit each ID once, including in a cycle.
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
   * Estimate corner locations among placed facade faces.
   *
   * Pair nonparallel facades of one building within the thicker separation and
   * slack. Approximate nearest vertex-pair midpoints set location; negligible
   * probes omit unreadable pairs. Results sort by ID and do not establish
   * shared edges.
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
   * Find spaces joined directly by boundaries or connectors.
   *
   * Match exact stops and boundary sides. One-way connections reach later
   * stops only. Deduplicate in discovery order, boundaries first. An unknown
   * space throws.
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
   * Collect each building's envelope and traversal topology.
   *
   * Include exposed-boundary openings, descendants with declared volume and
   * connectors serving any descendant. Sort IDs by code unit. Unknown root or
   * unowned exposed space throws.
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
   * Find the building whose root is nearest in the space's ancestor chain.
   *
   * Include the space itself when checking roots. An unknown or unowned space
   * throws.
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
   * Test a world point against a space and its descendants' declared volumes.
   *
   * A subtree without volume contains nothing. An unknown space throws.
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
   * List a logical space and its descendants in code-unit order.
   *
   * An unknown space throws.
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
   * Bound one named element's static placed CPU geometry.
   *
   * Union its part boxes at the current operating state. Missing or
   * transform-only elements return `null` . Skinning, animation, external
   * geometry and GPU rounding are outside the measurement.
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
   * Bound one element's static placed CPU geometry, part by part.
   *
   * Missing or transform-only elements return `null` . Use the batch query for
   * multiple elements. Skinning, animation, external geometry and GPU rounding
   * are outside the measurement.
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
   * Estimate meetings of exposed facades of one building.
   *
   * Use nearby vertex pairs and probe-oriented normals. Results sort by paired
   * boundary ID. The proxy does not establish a shared edge or exact
   * intersection. An unowned exposed space throws.
   */
  export function environmentEnvelopeCorners(
    environment: IAutoMovieBuiltEnvironment,
  ): IAutoMovieBuiltEnvelopeCorner[] {
    return envelopeFaceCorners(environmentEnvelopeFaces(environment));
  }

  /**
   * Place exposed boundary faces of building units in world space.
   *
   * A boundary is exposed when it separates exactly one declared space. Flip
   * authored +Z if the positive centroid probe is inside. Sort by boundary ID.
   * An unowned exposed space throws.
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
   * Prepare part boxes for all elements at their current operating states.
   *
   * Entries follow element order. Transform-only entries are `undefined` .
   * Model-bearing entries without available vertices use a world-origin point.
   * Later edits do not change the snapshot.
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
   * Bound one element or compact population in world space.
   *
   * Use static CPU part geometry and keep population envelopes compact. A
   * missing or transform-only body returns `null` ; unavailable element
   * geometry uses its world origin. An along-route layout throws.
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
   * Compare two named bodies using their axis-aligned part-box proxies.
   *
   * Keep population operands compact. Exact face-only contact of positive
   * extents does not overlap. Interior point or plane proxies can overlap.
   * Unresolved operands are reported by side. Box overlap does not prove mesh
   * intersection.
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
   * Find positive-volume overlaps among placed part-box proxies.
   *
   * Population envelopes can include empty space. Report cubic metres and the
   * share of the smaller body's summed part volume, capped at one. Sort by
   * descending share and volume. Along-route populations throw.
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
   * Read the exact boundary records for one logical space.
   *
   * Preserve record identity and order. Descendant boundaries are excluded. An
   * unknown space throws.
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
   * Read connectors stopping in one logical space.
   *
   * Match endpoints and landings exactly without searching descendants.
   * Preserve record identity and order. An unknown space throws.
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
   * Bound staged contents in a space and its descendants.
   *
   * Fold static element part boxes and compact population envelopes using
   * current operating states. The result measures content proxies and does not
   * establish room containment or visibility.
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
   * Fold each space's declared volume fidelity across its descendants.
   *
   * Return `unstated` without volume, `faceted` when any stated volume
   * declares approximation, and `exact` otherwise. This reads authored claims.
   * An unknown space throws.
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
   * Read staged element IDs and compact population owner IDs in a space
   * subtree.
   *
   * Group elements before populations in record order. Omit transform-only
   * elements. Use authored space assignment. An unknown space throws.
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
   * Read compact populations authored in a space and its descendants.
   *
   * Preserve record identity and order. Membership follows the authored space
   * independently of member positions. An unknown space throws.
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
   * Read support patches owned by a space and its descendants.
   *
   * Return owner space, surface ID and authored walkability in record order.
   * An unknown space throws.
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
   * Classify an authored bearing or suspension relation by placement probes.
   *
   * Both named bodies must resolve. The finite probes measure visual placement
   * and cannot certify continuous mesh contact. Negative contact tolerance
   * throws `RangeError` .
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
   * Find placed bodies separated from their highest candidate support.
   *
   * Compare part-box footprints and select the highest admissible support top
   * below the underside plus tolerance. Report gaps and unresolved bodies.
   * Ground height and tolerance use metres.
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
   * Read root node IDs with no logical-space assignment in record order.
   *
   * Use an admitted element hierarchy. An unassigned root may still have a
   * building owner.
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
   * Compose column-major world matrices in element order.
   *
   * Use the current state by default, or the requested state where declared.
   * Missing values retain rest placement. Use a resolvable acyclic parent
   * hierarchy.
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
   * Test positive overlap of the boxes' XZ footprints.
   *
   * Edge or corner contact alone does not count.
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
   * Enclose a compact instance set's prototype in world metres.
   *
   * Placement bounds may include gaps and ignore visibility variation.
   * Along-route layouts throw because building scope cannot resolve production
   * routes. The first admission failure throws `RangeError` .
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
   * Place an opening's panels in world space and authored order.
   *
   * Use the current state when omitted. Explicit state also affects ancestors
   * whose operation declares it. Return an empty list without an operation.
   * Unknown opening, state or panel element throws.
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
   * Bound each opening panel's sweep at its ancestors' current placement.
   *
   * Return world-axis boxes in panel order without varying ancestors. Use
   * admitted finite travel containing rest. Invalid travel, missing panel
   * elements or an unknown opening throw.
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
   * Check the minimum corner count and spacing of a planar ring.
   *
   * Stop at the first failure. Compare successive corners, including the
   * closing pair, under `AutoMovieEngineBuiltPlanarEpsilon` .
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
   * Bound a placed element's static CPU vertices per drawn part.
   *
   * Preserve part order and omit empty parts. If no vertices are available,
   * return a degenerate box at the element's world origin. Animated, skinned
   * and GPU results may require separate bounds.
   */
  export function placedPartBoxes(
    model: IAutoMovieModel | undefined,
    world: number[],
  ): IAutoMovieSubjectBox[] {
    return preparePlacedPartBoxes(model)(world);
  }

  /**
   * Bound every supplied point with an owned world-axis box.
   *
   * Returns null for empty input and owns both resulting corners.
   */
  export function pointBounds(
    points: readonly IAutoMovieVector3[],
  ): IAutoMovieSubjectBox | null {
    return boundWorldPoints(points);
  }

  /**
   * Test one world point against a space's stated volume.
   *
   * Admits the boundary under the stated cell-plane or shell-winding tolerance.
   */
  export function spaceContainsPoint(
    space: IAutoMovieBuiltSpace,
    point: IAutoMovieVector3,
  ): boolean {
    return builtSpaceContainsPoint(space, point);
  }

  /**
   * Prepare an inclusive shell or half-space containment test.
   *
   * Shells use the mesh winding query. Cell limits use the shared per-plane slack.
   */
  export function prepareSpaceContainsPoint(
    space: IAutoMovieBuiltSpace,
  ): (point: IAutoMovieVector3) => boolean {
    return prepareBuiltSpaceContainment(space);
  }

  /** Identify a shell-free space with exactly one half-space cell. */
  export function spaceIsConvex(space: IAutoMovieBuiltSpace): boolean {
    return builtSpaceIsConvex(space);
  }

  /**
   * Lay out a logical space's centre, corner and threshold observations.
   *
   * Station eyes clear the section boundary by 0.25 m and intersecting-height
   * obstacles by 0.3 m in plan. A corner or threshold can move at most 80%
   * toward the anchor. Unplaceable stations retain their ids and null poses.
   * A volume-less space returns no stations, and an unknown space throws.
   */
  export function spaceObservationStations(
    environment: IAutoMovieBuiltEnvironment,
    spaceId: string,
    options: IAutoMovieSpaceObservationStation.IOptions | undefined = undefined,
  ): IAutoMovieSpaceObservationStation[] {
    return prepareSpaceObservationStations(
      environment,
      spaceId,
      options,
    );
  }

  /**
   * Measure the signed volume of an outward-wound triangle shell.
   *
   * Inward winding negates the result. Invalid triples and unfinished index groups are skipped.
   */
  export function spaceShellVolume(shell: IAutoMovieSpaceShell): number {
    return signedBuiltSpaceShellVolume(shell);
  }

  /**
   * Identify a space with a declared cell or shell.
   *
   * Presence also counts an unbounded cell. Geometry validation owns closure.
   */
  export function spaceStatesVolume(space: IAutoMovieBuiltSpace): boolean {
    return builtSpaceStatesVolume(space);
  }

  /**
   * Visit a space ID and its descendants in breadth-first discovery order.
   *
   * Include the root ID even if undeclared.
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
   * Bound the stated volume in world metres.
   *
   * Uses all listed shell vertices or the finite vertices of the stated cells.
   */
  export function spaceVolumeBounds(
    space: IAutoMovieBuiltSpace,
  ): IAutoMovieSubjectBox | null {
    return readBuiltSpaceVolumeBounds(space);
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
