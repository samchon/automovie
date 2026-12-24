import type {
  IAutoMovieAppendServiceInsideSpace,
  IAutoMovieAppendServiceNetworkNodes,
  IAutoMovieAppendServiceNetworkSegments,
  IAutoMovieBuiltEnvironment,
  IAutoMovieConstraintError,
  IAutoMovieConstraintValidation,
  IAutoMovieLowerServiceNetwork,
  IAutoMovieLowerWetZoneDrainage,
  IAutoMoviePropBox,
  IAutoMovieResult,
  IAutoMovieServiceAnalysisSupport,
  IAutoMovieServiceCheckReport,
  IAutoMovieServiceClash,
  IAutoMovieServiceEnvelopeObstructions,
  IAutoMovieServiceNetwork,
  IAutoMovieServiceNetworkSchematic,
  IAutoMovieServiceNode,
  IAutoMovieServicePenetration,
  IAutoMovieServicePort,
  IAutoMovieServiceSegment,
  IAutoMovieServiceSystemLoad,
  IAutoMovieServiceSystemReach,
  IAutoMovieValidateServiceNetwork,
  IAutoMovieValidateWetZones,
  IAutoMovieVector3,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

import {
  appendServiceCrossings as appendServiceCrossingsImplementation,
} from "../internal/service-crossings/appendServiceCrossings";
import {
  appendServiceInsideSpace as appendServiceInsideSpaceImplementation,
} from "../internal/service-crossings/appendServiceInsideSpace";
import {
  appendServiceSleeveOnFace as appendServiceSleeveOnFaceImplementation,
} from "../internal/service-crossings/appendServiceSleeveOnFace";
import {
  lowerWetZoneDrainage as lowerWetZoneDrainageImplementation,
} from "../internal/service-drainage/lowerWetZoneDrainage";
import {
  validateWetZones as validateWetZonesImplementation,
} from "../internal/service-drainage/validateWetZones";
import {
  routeDistanceSquared as readRouteDistanceSquaredInternal,
} from "../internal/service-geometry/routeDistanceSquared";
import {
  routeLength as readRouteLengthInternal,
} from "../internal/service-geometry/routeLength";
import {
  serviceEnvelopeObstructions as readServiceEnvelopeObstructionsInternal,
} from "../internal/service-geometry/serviceEnvelopeObstructions";
import {
  serviceMaintenanceBounds as readServiceMaintenanceBoundsInternal,
} from "../internal/service-geometry/serviceMaintenanceBounds";
import {
  serviceSegmentBounds as readServiceSegmentBoundsInternal,
} from "../internal/service-geometry/serviceSegmentBounds";
import {
  serviceSegmentClashes as readServiceSegmentClashesInternal,
} from "../internal/service-geometry/serviceSegmentClashes";
import {
  serviceSegmentSpanBounds as readServiceSegmentSpanBoundsInternal,
} from "../internal/service-geometry/serviceSegmentSpanBounds";
import {
  appendServiceNetworkCapacity as appendServiceNetworkCapacityImplementation,
} from "../internal/service-network/appendServiceNetworkCapacity";
import {
  appendServiceNetworkInterference as appendServiceNetworkInterferenceImplementation,
} from "../internal/service-network/appendServiceNetworkInterference";
import {
  appendServiceNetworkNodes as appendServiceNetworkNodesImplementation,
} from "../internal/service-network/appendServiceNetworkNodes";
import {
  appendServiceNetworkSegments as appendServiceNetworkSegmentsImplementation,
} from "../internal/service-network/appendServiceNetworkSegments";
import {
  appendServiceNetworkSystems as appendServiceNetworkSystemsImplementation,
} from "../internal/service-network/appendServiceNetworkSystems";
import {
  portOwners as readPortOwnersInternal,
} from "../internal/service-network/portOwners";
import {
  portRecords as readPortRecordsInternal,
} from "../internal/service-network/portRecords";
import {
  serviceAnalysisSupport as serviceAnalysisSupportImplementation,
} from "../internal/service-network/serviceAnalysisSupport";
import {
  serviceSystemLoad as serviceSystemLoadImplementation,
} from "../internal/service-network/serviceSystemLoad";
import {
  serviceSystemReach as serviceSystemReachImplementation,
} from "../internal/service-network/serviceSystemReach";
import {
  validateServiceNetwork as validateServiceNetworkImplementation,
} from "../internal/service-network/validateServiceNetwork";
import {
  serviceNetworkSchematic as serviceNetworkSchematicImplementation,
} from "../internal/service-schematic/serviceNetworkSchematic";
import {
  lowerServiceNetwork as lowerServiceNetworkImplementation,
} from "../internal/service-staging/lowerServiceNetwork";

/** Service network admission, lowering and analysis. */
export namespace AutoMovieGeometryService {
  /**
   * Report a run's first crossing out of a logical space without a sleeve.
   *
   * Crossings are read from space cells, not wall faces, so an unmodelled
   * separation still counts. The run must name a sleeve on a boundary of either
   * space. Nothing is reported where no space locates a volume.
   */
  export function appendServiceCrossings(
    network: IAutoMovieServiceNetwork,
    environment: IAutoMovieBuiltEnvironment,
    segment: IAutoMovieServiceSegment,
    path: string,
    out: IAutoMovieViolationAppendSink,
  ): void {
    return appendServiceCrossingsImplementation(
      network,
      environment,
      segment,
      path,
      out,
    );
  }

  /**
   * Report an authored world point outside its node's logical space.
   *
   * Ports are held like nodes, since crossings are read only between route
   * points. A point already reported as unreadable, or a space that does not
   * resolve, is skipped.
   */
  export function appendServiceInsideSpace(
    props: IAutoMovieAppendServiceInsideSpace.IProps,
  ): void {
    return appendServiceInsideSpaceImplementation(props);
  }

  /** Append capacity and root-reach findings in system, then node, order. */
  export function appendServiceNetworkCapacity(
    network: IAutoMovieServiceNetwork,
    root: string,
    out: IAutoMovieViolationAppendSink,
  ): void {
    return appendServiceNetworkCapacityImplementation(network, root, out);
  }

  /** Append run clashes and unrelated-run access obstructions. */
  export function appendServiceNetworkInterference(
    network: IAutoMovieServiceNetwork,
    root: string,
    out: IAutoMovieViolationAppendSink,
  ): void {
    return appendServiceNetworkInterferenceImplementation(network, root, out);
  }

  /**
   * Check node placement and ports.
   *
   * Records each first declaration path for later connectivity diagnostics.
   */
  export function appendServiceNetworkNodes(
    props: IAutoMovieAppendServiceNetworkNodes.IProps,
  ): void {
    return appendServiceNetworkNodesImplementation(props);
  }

  /**
   * Check segment connectivity, admitted routes and cited sleeve fit.
   *
   * Returns the penetration ids the segments cite.
   */
  export function appendServiceNetworkSegments(
    props: IAutoMovieAppendServiceNetworkSegments.IProps,
  ): Set<string> {
    return appendServiceNetworkSegmentsImplementation(props);
  }

  /** Check system vocabulary, units and root port direction in source order. */
  export function appendServiceNetworkSystems(
    network: IAutoMovieServiceNetwork,
    root: string,
    out: IAutoMovieViolationAppendSink,
    positive: (
      value: number,
      path: string,
      label: string,
      out: IAutoMovieViolationAppendSink,
    ) => void,
  ): void {
    return appendServiceNetworkSystemsImplementation(
      network,
      root,
      out,
      positive,
    );
  }

  /**
   * Report a sleeve outside the face it claims to pierce.
   *
   * In the boundary's frame, the sleeve centre must lie within the separation's
   * thickness and outline, and inside the void of any opening it cites. The
   * sleeve is held as its bounding square, so the check errs toward refusal. It
   * shares the predicate that holds a door inside a wall. A boundary without a
   * face is skipped; `serviceAnalysisSupport` reports that check as
   * unsupported.
   */
  export function appendServiceSleeveOnFace(
    environment: IAutoMovieBuiltEnvironment,
    sleeve: IAutoMovieServicePenetration,
    path: string,
    out: IAutoMovieViolationAppendSink,
  ): void {
    return appendServiceSleeveOnFaceImplementation(
      environment,
      sleeve,
      path,
      out,
    );
  }

  /**
   * Lower a service network into world-space run models.
   *
   * Each route carries its section with mitred corners and capped ends. Output ids are the
   * network id followed by the segment id. Meshes use world coordinates, and
   * each piece is placed at the origin. What is wrong in the network and in its wet zones stands
   * beside the runs, and only a run without a length or a section is missing.
   */
  export function lowerServiceNetwork(
    props: IAutoMovieLowerServiceNetwork.IProps,
  ): IAutoMovieLowerServiceNetwork.IResult {
    return lowerServiceNetworkImplementation(props);
  }

  /**
   * Append a wet zone's liquid inlets and drains to a fluid domain.
   *
   * Inlets that bring a liquid to the zone's room become sources at their node's
   * X/Z cell, in cubic metres per second. Listed drain nodes add the outgoing
   * ports that take a liquid to its root, each sill at its cell's bed elevation. Derived flows start at zero
   * seconds with no end and follow the authored entries.
   *
   * Returns the placement findings without adding flows when any required node,
   * unit or id prevents the lowering.
   */
  export function lowerWetZoneDrainage(
    props: IAutoMovieLowerWetZoneDrainage.IProps,
  ): IAutoMovieLowerWetZoneDrainage.IResult {
    return lowerWetZoneDrainageImplementation(props);
  }

  /** Map each port id to its declaring node, the first declaration winning. */
  export function portOwners(
    network: IAutoMovieServiceNetwork,
  ): Map<string, IAutoMovieServiceNode> {
    return readPortOwnersInternal(network);
  }

  /** Map each port id to its record, the first declaration winning. */
  export function portRecords(
    network: IAutoMovieServiceNetwork,
  ): Map<string, IAutoMovieServicePort> {
    return readPortRecordsInternal(network);
  }

  /**
   * Measure the squared distance from a point to a service route.
   *
   * A route with fewer than two points returns `Infinity`.
   */
  export function routeDistanceSquared(
    segment: IAutoMovieServiceSegment,
    point: IAutoMovieVector3,
  ): number {
    return readRouteDistanceSquaredInternal(segment, point);
  }

  /** Sum the lengths of a route's consecutive spans, in metres. */
  export function routeLength(segment: IAutoMovieServiceSegment): number {
    return readRouteLengthInternal(segment);
  }

  /**
   * Report which service checks the network and building can support.
   *
   * Placement and crossing need a declared space volume, and sleeve fit a face
   * on each cited boundary. Each declared discipline adds an unsupported
   * performance row, in first-declaration order. The rows hold no findings.
   */
  export function serviceAnalysisSupport(
    props: IAutoMovieServiceAnalysisSupport.IProps,
  ): IAutoMovieServiceCheckReport[] {
    return serviceAnalysisSupportImplementation(props);
  }

  /**
   * List equipment whose maintenance envelopes overlap a world-space box.
   *
   * Overlap is strict on every axis, so exterior contact is excluded. Node ids
   * follow declaration order.
   */
  export function serviceEnvelopeObstructions(
    props: IAutoMovieServiceEnvelopeObstructions.IProps,
  ): string[] {
    return readServiceEnvelopeObstructionsInternal(props);
  }

  /**
   * Translate a node's maintenance box into world metres.
   *
   * Returns `null` for a node without an envelope.
   */
  export function serviceMaintenanceBounds(
    node: IAutoMovieServiceNode,
  ): IAutoMoviePropBox | null {
    return readServiceMaintenanceBoundsInternal(node);
  }

  /**
   * Project one service system to a plan schematic with run lengths and demand.
   *
   * Plan X and Y read world X and Z. Edge lengths follow the three-dimensional
   * routes. Unreachable nodes are listed in declaration order, and an endpoint
   * without an owner keeps its port id. An unknown system gives a finding and
   * a null report.
   */
  export function serviceNetworkSchematic(
    props: IAutoMovieServiceNetworkSchematic.IProps,
  ): IAutoMovieServiceNetworkSchematic.IResult {
    return serviceNetworkSchematicImplementation(props);
  }

  /**
   * Enclose a service run in one world-space box.
   *
   * An empty route produces a finding and a null bound.
   */
  export function serviceSegmentBounds(
    segment: IAutoMovieServiceSegment,
  ): IAutoMovieResult<IAutoMoviePropBox, IAutoMovieConstraintError, null> {
    return readServiceSegmentBoundsInternal(segment);
  }

  /**
   * Report pairs of runs that occupy one volume, each with its own section.
   *
   * Two runs with a common node overlap freely around it. They clash where they
   * meet again after they part, or when one runs on inside the other. Each pair
   * appears once, in segment declaration order. Runs that touch do not clash.
   */
  export function serviceSegmentClashes(
    network: IAutoMovieServiceNetwork,
  ): IAutoMovieServiceClash[] {
    return readServiceSegmentClashesInternal(network);
  }

  /**
   * Return the world-space box of each straight stretch of a run, in route order.
   *
   * A route with fewer than two points returns no boxes.
   */
  export function serviceSegmentSpanBounds(
    segment: IAutoMovieServiceSegment,
  ): IAutoMoviePropBox[] {
    return readServiceSegmentSpanBoundsInternal(segment);
  }

  /**
   * Sum one system's declared demand in the system's unit.
   *
   * A to-root system counts out ports; from-root and undirected systems count
   * in ports. Bidirectional ports contribute nothing.
   */
  export function serviceSystemLoad(
    props: IAutoMovieServiceSystemLoad.IProps,
  ): number {
    return serviceSystemLoadImplementation(props);
  }

  /**
   * List the nodes reachable from one system's root in declaration order.
   *
   * Runs are walked forward for from-root, backward for to-root and both ways
   * for undirected flow. With `closedValvesBlock`, a reached node with zero
   * opening stops the walk. An unresolved root yields an empty list, and an
   * unknown system yields a finding and null.
   */
  export function serviceSystemReach(
    props: IAutoMovieServiceSystemReach.IProps,
  ): IAutoMovieServiceSystemReach.IResult {
    return serviceSystemReachImplementation(props);
  }

  /**
   * Admit a service network against the built environment it serves.
   *
   * Findings cover schema, units, references, port compatibility, capacity,
   * root reach, route and sleeve geometry, and interference. Use
   * `validateWetZones` for wet-zone declarations.
   */
  export function validateServiceNetwork(
    props: IAutoMovieValidateServiceNetwork.IProps,
  ): IAutoMovieConstraintValidation {
    return validateServiceNetworkImplementation(props);
  }

  /**
   * Check wet-zone declarations against building boundaries and service nodes.
   *
   * A tanked zone needs full membrane coverage, a positive slope, a drain and a
   * threshold at each handover to a space with less water. A zone that is not
   * tanked owes none of these. Each cited drain must stand in the zone and take a
   * liquid to its root.
   */
  export function validateWetZones(
    props: IAutoMovieValidateWetZones.IProps,
  ): IAutoMovieConstraintValidation {
    return validateWetZonesImplementation(props);
  }
}
