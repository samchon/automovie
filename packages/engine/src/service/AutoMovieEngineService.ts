import {
  AutoMovieServiceDiscipline,
  AutoMovieServiceMedium,
  AutoMovieServiceNodeKind,
  AutoMovieServiceUnit,
  AutoMovieWetGrade,
  IAutoMovieBoundaryFace,
  IAutoMovieBuiltBoundary,
  IAutoMovieBuiltElement,
  IAutoMovieBuiltOpening,
  IAutoMovieBuiltSpace,
  IAutoMovieConstraintViolation,
  IAutoMovieFluidDomain,
  IAutoMovieFluidDrain,
  IAutoMovieFluidSource,
  IAutoMovieModel,
  IAutoMoviePlanarPoint,
  IAutoMoviePropBox,
  IAutoMovieServiceNetwork,
  IAutoMovieServiceNode,
  IAutoMovieServicePenetration,
  IAutoMovieServicePort,
  IAutoMovieServiceSegment,
  IAutoMovieServiceSystem,
  IAutoMovieStageSetPiece,
  IAutoMovieValidation,
  IAutoMovieVector3,
  IAutoMovieWetZone,
  type IAutoMovieAppendServiceInsideSpace,
  type IAutoMovieAppendServiceNetworkNodes,
  type IAutoMovieAppendServiceNetworkSegments,
  type IAutoMovieBuiltEnvironment,
  type IAutoMovieLowerServiceNetwork,
  type IAutoMovieLowerWetZoneDrainage,
  type IAutoMovieProfilePoint,
  type IAutoMovieServiceAnalysisSupport,
  type IAutoMovieServiceCheckReport,
  type IAutoMovieServiceClash,
  type IAutoMovieServiceEnvelopeObstructions,
  type IAutoMovieServiceNetworkSchematic,
  type IAutoMovieServiceSchematic,
  type IAutoMovieServiceSystemLoad,
  type IAutoMovieServiceSystemReach,
  type IAutoMovieSubjectContribution,
  type IAutoMovieValidateServiceNetwork,
  type IAutoMovieValidateWetZones,
  type IAutoMovieViolationAppendSink,
  type IAutoMovieViolationCollector,
} from "@automovie/interface";

import { AutoMovieEngineBuiltEnvironment } from "../architecture/AutoMovieEngineBuiltEnvironment";
import { AutoMovieEnginePlanarGeometry } from "../architecture/AutoMovieEnginePlanarGeometry";
import { AutoMovieEngineProp } from "../film/AutoMovieEngineProp";
import { AutoMovieEngineSweep } from "../geometry/AutoMovieEngineSweep";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEngineViolationCollector } from "../validation/AutoMovieEngineViolationCollector";
import { AutoMovieEngineServiceEpsilon } from "./AutoMovieEngineServiceEpsilon";
import { requireSystem } from "./internal/requireSystem";
import { wastePortsOf } from "./internal/wastePortsOf";

/** Public operations for Auto Movie Engine Service. */
export namespace AutoMovieEngineService {
  /**
   * Report a run that leaves the logical space it was in without a sleeve.
   *
   * The crossing is read off the logical space cells rather than off a wall
   * face. A boundary may now carry one, but it need not, and a run that leaves
   * a room has left it whether or not the separation it went through was ever
   * modelled; reading the rooms therefore finds crossings a face-intersection
   * would miss entirely. Losing or gaining a space between two consecutive
   * route points is exactly the moment a run left one region for another, and
   * the run is expected to name a sleeve on a boundary of one of them. Where
   * the sleeve's boundary does carry a face, that sleeve is separately held on
   * it. Where no space in the environment locates a volume at all, nothing can
   * be said and nothing is: a purely semantic partition is a name, not a wall
   * to drill.
   *
   * Only the first uncovered crossing of a run is reported. A riser that left
   * its chase undeclared crosses every floor it passes, and one located finding
   * is what the author fixes.
   */
  export function appendServiceCrossings(
    network: IAutoMovieServiceNetwork,
    environment: IAutoMovieBuiltEnvironment,
    segment: IAutoMovieServiceSegment,
    path: string,
    out: IAutoMovieViolationAppendSink,
  ): void {
    const located: IAutoMovieBuiltSpace[] = environment.spaces.filter(
      (space: IAutoMovieBuiltSpace): boolean => space.cells.length > 0,
    );
    if (located.length === 0) return;
    const covered: Set<string> = new Set<string>();
    for (const id of segment.penetrations) {
      const sleeve: IAutoMovieServicePenetration | undefined =
        network.penetrations.find(
          (candidate: IAutoMovieServicePenetration): boolean =>
            candidate.id === id,
        );
      if (sleeve === undefined) continue;
      const boundary: IAutoMovieBuiltBoundary | undefined =
        environment.boundaries.find(
          (candidate: IAutoMovieBuiltBoundary): boolean =>
            candidate.id === sleeve.boundary,
        );
      if (boundary === undefined) continue;
      for (const space of boundary.spaces) covered.add(space);
    }
    function at(point: IAutoMovieVector3): Set<string> {
      return new Set(
        located
          .filter((space: IAutoMovieBuiltSpace): boolean =>
            AutoMovieEngineBuiltEnvironment.environmentContainsPoint(environment, space.id, point),
          )
          .map((space: IAutoMovieBuiltSpace): string => space.id),
      );
    }
    for (let index: number = 0; index + 1 < segment.route.length; ++index) {
      const before: Set<string> = at(segment.route[index]!);
      const after: Set<string> = at(segment.route[index + 1]!);
      const changed: string[] = [
        ...[...before].filter((id: string): boolean => !after.has(id)),
        ...[...after].filter((id: string): boolean => !before.has(id)),
      ];
      if (changed.length === 0) continue;
      if (changed.some((id: string): boolean => covered.has(id))) continue;
      out.push(
        "type",
        `${path}.penetrations`,
        `a run crossing between logical spaces ${changed.join(
          ", ",
        )} at route point ${index + 1} must cite a penetration on a boundary of one of them`,
        changed,
      );
      return;
    }
  }

  /**
   * Hold one authored world point inside the logical space its node stands in.
   *
   * A node is placed in a room, and a port is the point a run is anchored to,
   * so the two answer the same question and are held by the same predicate the
   * architecture holds a prop with. A port allowed to drift out of its node's
   * room is the hole the crossing rule is evaded through: a crossing is read
   * _between_ consecutive route points, so a duct whose terminal port sits in
   * the plant room can be routed entirely inside that room, never appear to
   * leave anywhere, need no sleeve, and still render as the thing that serves
   * the hall.
   *
   * A point that is not finite has already been reported for being unreadable,
   * and a space that does not resolve has already been reported for not
   * existing. Neither is accused a second time of standing in the wrong place,
   * which would send an author looking for a second mistake at one address.
   */
  export function appendServiceInsideSpace(
    props: IAutoMovieAppendServiceInsideSpace.IProps,
  ): void {
    if (!props.spaceIds.has(props.space)) return;
    if (
      AutoMovieEngineProp.propSpaceContainsBounds({
        environment: props.environment,
        space: props.space,
        bounds: { min: props.point, max: props.point },
      })
    )
      return;
    props.out.push(
      "type",
      props.path,
      `${props.subject} stands outside logical space "${props.space}"`,
      props.point,
    );
  }

  /**
   * Append declared capacity and root-reach findings in system then node
   * declaration order.
   */
  export function appendServiceNetworkCapacity(
    network: IAutoMovieServiceNetwork,
    root: string,
    out: IAutoMovieViolationAppendSink,
  ): void {
    network.systems.forEach(
      (system: IAutoMovieServiceSystem, index: number): void => {
        // Read at the end facing away from the root, so a drainage stack is
        // measured by what discharges into it rather than by the zero a
        // supply-shaped reading would hand it. This is a declaration check, not a
        // hydraulic or electrical one: nothing here diversifies, and
        // `serviceAnalysisSupport` says so by name.
        const load: number = serviceSystemLoad({ network, system });
        if (load > system.capacity)
          out.push(
            "range",
            `${root}.systems[${index}].capacity`,
            `system "${system.id}" carries ${load} of declared demand against a capacity of ${system.capacity}`,
            system.capacity,
            load - system.capacity,
          );
        if (
          !network.nodes.some(
            (node: IAutoMovieServiceNode): boolean => node.id === system.root,
          )
        )
          return;
        const reached: Set<string> = new Set(
          serviceSystemReach({ network, system: system.id }),
        );
        network.nodes.forEach((node: IAutoMovieServiceNode, at: number): void => {
          if (
            !node.ports.some(
              (port: IAutoMovieServicePort): boolean => port.system === system.id,
            )
          )
            return;
          if (reached.has(node.id)) return;
          out.push(
            "type",
            `${root}.nodes[${at}]`,
            `service node "${node.id}" is not reached from the root of system "${system.id}"`,
            node.id,
          );
        });
      },
    );
  }

  /**
   * Append conservative run clashes and unrelated-run access obstructions in
   * their original diagnostic order.
   */
  export function appendServiceNetworkInterference(
    network: IAutoMovieServiceNetwork,
    root: string,
    out: IAutoMovieViolationAppendSink,
  ): void {
    const segmentIndex: Map<string, number> = new Map(
      network.segments.map(
        (segment: IAutoMovieServiceSegment, index: number): [string, number] => [
          segment.id,
          index,
        ],
      ),
    );
    for (const clash of serviceSegmentClashes(network))
      out.push(
        "physics",
        `${root}.segments[${segmentIndex.get(clash.left)!}].route`,
        `run "${clash.left}" occupies the same volume as run "${clash.right}"`,
        clash.right,
      );

    network.nodes.forEach((node: IAutoMovieServiceNode, index: number): void => {
      const envelope: IAutoMoviePropBox | null = serviceMaintenanceBounds(node);
      if (envelope === null) return;
      const own: Set<string> = new Set(
        node.ports.map((port: IAutoMovieServicePort): string => port.id),
      );
      for (const segment of network.segments) {
        if (own.has(segment.from) || own.has(segment.to)) continue;
        const spans: IAutoMoviePropBox[] = serviceSegmentSpanBounds(segment);
        if (
          !spans.some((span: IAutoMoviePropBox): boolean =>
            AutoMovieEngineProp.propBoundsOverlap(envelope, span),
          )
        )
          continue;
        out.push(
          "physics",
          `${root}.nodes[${index}].maintenance`,
          `run "${segment.id}" obstructs the maintenance envelope of service node "${node.id}"`,
          segment.id,
        );
      }
    });
  }

  /**
   * Check node placement and ports while retaining first declaration paths for
   * later connectivity diagnostics.
   */
  export function appendServiceNetworkNodes(
    props: IAutoMovieAppendServiceNetworkNodes.IProps,
  ): void {
    const {
      network,
      environment,
      spaceIds,
      elementIds,
      systems,
      portPaths,
      seenPorts,
      root,
      out,
      positive,
      nonNegative,
    }: typeof props = props;
    network.nodes.forEach((node: IAutoMovieServiceNode, index: number): void => {
      const path: string = `${root}.nodes[${index}]`;
      if (!NODE_KINDS.includes(node.kind))
        out.push(
          "type",
          `${path}.kind`,
          `unknown service node kind "${String(node.kind)}"`,
          node.kind,
        );
      if (!spaceIds.has(node.space))
        out.push(
          "type",
          `${path}.space`,
          `service node space "${node.space}" does not resolve in built environment "${environment.id}"`,
          node.space,
        );
      appendServiceInsideSpace({
        environment,
        spaceIds,
        space: node.space,
        point: node.position,
        path: `${path}.position`,
        subject: `service node "${node.id}"`,
        out,
      });
      if (node.element !== null && !elementIds.has(node.element))
        out.push(
          "type",
          `${path}.element`,
          `service node element "${node.element}" does not resolve in built environment "${environment.id}"`,
          node.element,
        );
      if (node.state !== null) {
        out.nonEmpty(`${path}.state.name`, node.state.name, "service state name");
        out.range(
          `${path}.state.opening`,
          node.state.opening,
          0,
          1,
          "service state opening",
        );
      }
      if (node.maintenance !== null)
        for (const axis of ["x", "y", "z"] as const)
          if (node.maintenance.max[axis] <= node.maintenance.min[axis])
            out.push(
              "range",
              `${path}.maintenance.max.${axis}`,
              `maintenance envelope must be positive on ${axis}, but spanned [${node.maintenance.min[axis]}, ${node.maintenance.max[axis]}]`,
              node.maintenance.max[axis],
            );

      node.ports.forEach((port: IAutoMovieServicePort, at: number): void => {
        const portPath: string = `${path}.ports[${at}]`;
        if (seenPorts.has(port.id))
          out.push(
            "type",
            `${portPath}.id`,
            `service port id "${port.id}" must be unique across the network`,
            port.id,
          );
        seenPorts.add(port.id);
        // First declaration wins, exactly as `portRecords` resolves it, so a
        // stub is reported at the port a run would actually have joined rather
        // than at whichever copy of a duplicated id came last.
        if (!portPaths.has(port.id)) portPaths.set(port.id, portPath);
        const system: IAutoMovieServiceSystem | undefined = systems.get(
          port.system,
        );
        if (system === undefined)
          out.push(
            "type",
            `${portPath}.system`,
            `service port system "${port.system}" does not resolve`,
            port.system,
          );
        else {
          if (port.medium !== system.medium)
            out.push(
              "type",
              `${portPath}.medium`,
              `a port on system "${system.id}" must carry "${system.medium}", but declared "${String(port.medium)}"`,
              port.medium,
            );
          if (port.unit !== system.unit)
            out.push(
              "type",
              `${portPath}.unit`,
              `a port on system "${system.id}" must be measured in "${system.unit}", but declared "${String(port.unit)}"`,
              port.unit,
            );
        }
        if (!DIRECTIONS.includes(port.direction))
          out.push(
            "type",
            `${portPath}.direction`,
            `unknown service port direction "${String(port.direction)}"`,
            port.direction,
          );
        nonNegative(port.demand, `${portPath}.demand`, "port demand", out);
        if (port.section !== null)
          positive(port.section, `${portPath}.section`, "port section", out);
        appendServiceInsideSpace({
          environment,
          spaceIds,
          space: node.space,
          point: port.position,
          path: `${portPath}.position`,
          subject: `service port "${port.id}" of node "${node.id}"`,
          out,
        });
      });
    });
  }

  /**
   * Check segment connectivity, admitted routes and cited sleeve fit,
   * collecting used penetration ids without changing diagnostic order.
   */
  export function appendServiceNetworkSegments(
    props: IAutoMovieAppendServiceNetworkSegments.IProps,
  ): Set<string> {
    const {
      network,
      environment,
      systems,
      ports,
      penetrationIds,
      root,
      out,
      positive,
      coincident,
      distance,
    }: typeof props = props;
    const citedPenetrations: Set<string> = new Set<string>();
    network.segments.forEach(
      (segment: IAutoMovieServiceSegment, index: number): void => {
        const path: string = `${root}.segments[${index}]`;
        if (!systems.has(segment.system))
          out.push(
            "type",
            `${path}.system`,
            `service segment system "${segment.system}" does not resolve`,
            segment.system,
          );
        positive(segment.radius, `${path}.radius`, "segment radius", out);
        positive(segment.section, `${path}.section`, "segment section", out);

        const from: IAutoMovieServicePort | undefined = ports.get(segment.from);
        const to: IAutoMovieServicePort | undefined = ports.get(segment.to);
        for (const end of ["from", "to"] as const)
          if (!ports.has(segment[end]))
            out.push(
              "type",
              `${path}.${end}`,
              `service segment ${end} port "${segment[end]}" does not resolve`,
              segment[end],
            );
        if (segment.from === segment.to)
          out.push(
            "type",
            `${path}.to`,
            "a service segment must join two different ports",
            segment.to,
          );
        if (from !== undefined && from.system !== segment.system)
          out.push(
            "type",
            `${path}.from`,
            `a run on system "${segment.system}" cites a from port on system "${from.system}"`,
            segment.from,
          );
        if (to !== undefined && to.system !== segment.system)
          out.push(
            "type",
            `${path}.to`,
            `a run on system "${segment.system}" cites a to port on system "${to.system}"`,
            segment.to,
          );
        if (from !== undefined && from.direction === "in")
          out.push(
            "type",
            `${path}.from`,
            `a run must leave an emitting port, but "${from.id}" faces "in"`,
            from.direction,
          );
        if (to !== undefined && to.direction === "out")
          out.push(
            "type",
            `${path}.to`,
            `a run must arrive at a consuming port, but "${to.id}" faces "out"`,
            to.direction,
          );
        for (const port of [from, to])
          if (
            port !== undefined &&
            port.section !== null &&
            Math.abs(port.section - segment.section) >
              AutoMovieEngineServiceEpsilon
          )
            out.push(
              "range",
              `${path}.section`,
              `a run must match the ${port.section} square-metre section of port "${port.id}", but was ${segment.section}`,
              segment.section,
              segment.section - port.section,
            );

        if (segment.route.length < 2)
          out.push(
            "range",
            `${path}.route`,
            `a run needs at least 2 route points, but had ${segment.route.length}`,
            segment.route.length,
          );
        let previous: IAutoMovieVector3 | undefined;
        for (const [at, point] of segment.route.entries()) {
          if (
            previous !== undefined &&
            distance(previous, point) <= AutoMovieEngineServiceEpsilon
          )
            out.push(
              "range",
              `${path}.route[${at}]`,
              "consecutive route points must be distinct",
              point,
            );
          previous = point;
        }
        const head: IAutoMovieVector3 = segment.route[0];
        const tail: IAutoMovieVector3 = segment.route[segment.route.length - 1];
        if (from !== undefined && head !== undefined)
          coincident(head, from.position, `${path}.route[0]`, from.id, out);
        if (to !== undefined && tail !== undefined)
          coincident(
            tail,
            to.position,
            `${path}.route[${segment.route.length - 1}]`,
            to.id,
            out,
          );

        const seen: Set<string> = new Set<string>();
        segment.penetrations.forEach((id: string, at: number): void => {
          const sleevePath: string = `${path}.penetrations[${at}]`;
          if (!penetrationIds.has(id)) {
            out.push(
              "type",
              sleevePath,
              `service penetration "${id}" does not resolve`,
              id,
            );
            return;
          }
          if (seen.has(id))
            out.push(
              "type",
              sleevePath,
              `service penetration "${id}" is cited twice by the same run`,
              id,
            );
          seen.add(id);
          citedPenetrations.add(id);
          const sleeve: IAutoMovieServicePenetration = network.penetrations.find(
            (candidate: IAutoMovieServicePenetration): boolean =>
              candidate.id === id,
          )!;
          if (segment.radius > sleeve.radius + AutoMovieEngineServiceEpsilon)
            out.push(
              "range",
              `${path}.radius`,
              `a run of ${segment.radius} m does not pass through the ${sleeve.radius} m sleeve "${id}"`,
              segment.radius,
              segment.radius - sleeve.radius,
            );
          if (segment.route.length >= 2) {
            const reach: number = sleeve.radius + segment.radius;
            if (routeDistanceSquared(segment, sleeve.position) > reach * reach)
              out.push(
                "range",
                sleevePath,
                `service penetration "${id}" does not sit on the run that cites it`,
                sleeve.position,
              );
          }
        });

        appendServiceCrossings(network, environment, segment, path, out);
      },
    );

    return citedPenetrations;
  }

  /**
   * Check system vocabulary, declared units and root port direction in source
   * order.
   */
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
    network.systems.forEach(
      (system: IAutoMovieServiceSystem, index: number): void => {
        const path: string = `${root}.systems[${index}]`;
        if (!DISCIPLINES.includes(system.discipline))
          out.push(
            "type",
            `${path}.discipline`,
            `unknown service discipline "${String(system.discipline)}"`,
            system.discipline,
          );
        else if (!DISCIPLINE_MEDIA[system.discipline].includes(system.medium))
          out.push(
            "type",
            `${path}.medium`,
            `discipline "${system.discipline}" carries one of ${DISCIPLINE_MEDIA[
              system.discipline
            ].join(", ")}, but the system declared "${String(system.medium)}"`,
            system.medium,
          );
        const units: readonly AutoMovieServiceUnit[] =
          MEDIUM_UNITS[system.medium];
        if (units === undefined)
          out.push(
            "type",
            `${path}.medium`,
            `unknown service medium "${String(system.medium)}"`,
            system.medium,
          );
        else if (!units.includes(system.unit))
          out.push(
            "type",
            `${path}.unit`,
            `medium "${system.medium}" is measured in ${units.join(
              " or ",
            )}, but the system declared "${String(system.unit)}"`,
            system.unit,
          );
        if (!FLOWS.includes(system.flow))
          out.push(
            "type",
            `${path}.flow`,
            `unknown service flow "${String(system.flow)}"`,
            system.flow,
          );
        positive(system.capacity, `${path}.capacity`, "system capacity", out);

        const rootNode: IAutoMovieServiceNode | undefined = network.nodes.find(
          (node: IAutoMovieServiceNode): boolean => node.id === system.root,
        );
        if (rootNode === undefined) {
          out.push(
            "type",
            `${path}.root`,
            `system root node "${system.root}" does not resolve`,
            system.root,
          );
          return;
        }
        const rootPorts: IAutoMovieServicePort[] = rootNode.ports.filter(
          (port: IAutoMovieServicePort): boolean => port.system === system.id,
        );
        if (rootPorts.length === 0)
          out.push(
            "type",
            `${path}.root`,
            `system root node "${system.root}" carries no port on system "${system.id}"`,
            system.root,
          );
        else if (
          system.flow === "from-root" &&
          !rootPorts.some(
            (port: IAutoMovieServicePort): boolean => port.direction !== "in",
          )
        )
          out.push(
            "type",
            `${path}.root`,
            `a "from-root" system must be rooted where the medium leaves, but "${system.root}" only receives on this system`,
            system.root,
          );
        else if (
          system.flow === "to-root" &&
          !rootPorts.some(
            (port: IAutoMovieServicePort): boolean => port.direction !== "out",
          )
        )
          out.push(
            "type",
            `${path}.root`,
            `a "to-root" system must be rooted where the medium arrives, but "${system.root}" only emits on this system`,
            system.root,
          );
      },
    );
  }

  /**
   * Hold a sleeve inside the face it claims to pierce.
   *
   * Until a boundary carried a face this could not be asked at all, and a
   * sleeve could only be held against the run that cited it. A face gives the
   * question an answer: the sleeve's world centre is read in the boundary's own
   * frame, where it must lie within the separation's thickness and inside its
   * outline, and a sleeve citing a declared opening must additionally sit
   * inside that opening's own void rather than merely somewhere on the same
   * wall.
   *
   * The sleeve is held as the square that bounds it rather than as its true
   * circle, which errs towards refusing a hole tucked into a corner of an
   * irregular face. That is the same direction every other tolerance here
   * leans: a refused sleeve is moved, an unrefused one leaks. It is held by the
   * very predicate the architecture holds a door inside a wall with, so a
   * sleeve and a window cannot come to disagree about what "inside this face"
   * means.
   *
   * A boundary with no face is not a failure. It is the pre-geometry record,
   * and `serviceAnalysisSupport` reports it as the reason this check is
   * `unsupported` rather than passing it silently.
   */
  export function appendServiceSleeveOnFace(
    environment: IAutoMovieBuiltEnvironment,
    sleeve: IAutoMovieServicePenetration,
    path: string,
    out: IAutoMovieViolationAppendSink,
  ): void {
    const boundary: IAutoMovieBuiltBoundary | undefined =
      environment.boundaries.find(
        (candidate: IAutoMovieBuiltBoundary): boolean =>
          candidate.id === sleeve.boundary,
      );
    const face: IAutoMovieBoundaryFace | undefined = boundary?.face;
    if (face === undefined) return;
    if (sleeve.radius <= 0) return;

    const offset: IAppendServiceSleeveOnFaceOffset = {
      x: sleeve.position.x - face.origin.x,
      y: sleeve.position.y - face.origin.y,
      z: sleeve.position.z - face.origin.z,
    };
    const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(face.rotation),
      offset,
    );
    if (Math.abs(local.z) > face.thickness / 2 + AutoMovieEngineServiceEpsilon)
      out.push(
        "range",
        `${path}.position`,
        `penetration "${sleeve.id}" stands ${Math.abs(local.z)} m off the face of boundary "${sleeve.boundary}", which is only ${face.thickness} m thick`,
        sleeve.position,
        Math.abs(local.z) - face.thickness / 2,
      );

    const corners: IAutoMoviePlanarPoint[] = sleeveCorners(
      local,
      sleeve.radius,
    );
    if (!AutoMovieEnginePlanarGeometry.polygonInside(corners, face.outline))
      out.push(
        "type",
        `${path}.position`,
        `penetration "${sleeve.id}" is not wholly inside the face of boundary "${sleeve.boundary}"`,
        sleeve.position,
      );

    if (sleeve.opening === null) return;
    const opening: IAutoMovieBuiltOpening | undefined = environment.openings.find(
      (candidate: IAutoMovieBuiltOpening): boolean =>
        candidate.id === sleeve.opening,
    );
    if (opening === undefined || opening.boundary !== sleeve.boundary) return;
    if (opening.profile === undefined) return;
    if (!AutoMovieEnginePlanarGeometry.polygonInside(corners, AutoMovieEnginePlanarGeometry.outlineHull(opening.profile)))
      out.push(
        "type",
        `${path}.opening`,
        `penetration "${sleeve.id}" does not pass through the void of opening "${sleeve.opening}"`,
        sleeve.position,
      );
  }

  /**
   * Lower a service network into world-space run models and set pieces.
   *
   * The network and its wet zones must pass admission against the supplied
   * built environment. Each route sweeps a smooth, capped polygon of its
   * radius. Sides default to eight and must be a safe integer of at least
   * three.
   *
   * Output IDs are network ID followed by segment ID. The mesh already uses
   * world coordinates and each piece is placed at the origin.
   */
  export function lowerServiceNetwork(
    props: IAutoMovieLowerServiceNetwork.IProps,
  ): IAutoMovieSubjectContribution {
    const { network, environment }: typeof props = props;
    const sides: number = props.sides ?? DEFAULT_SIDES;
    if (
      sides < 3 ||
      sides > Number.MAX_SAFE_INTEGER ||
      Math.floor(sides) !== sides
    )
      throw new Error(
        `a swept service run needs at least 3 sides, but ${sides} was requested`,
      );
    refuse(network, validateServiceNetwork({ network, environment }));
    refuse(network, validateWetZones({ network, environment }));

    const models: IAutoMovieModel[] = [];
    const set: IAutoMovieStageSetPiece[] = [];
    for (const segment of network.segments) {
      const id: string = `${network.id}/${segment.id}`;
      models.push({
        id,
        name: `service run ${segment.id}`,
        origin: "generated",
        skeleton: null,
        body: null,
        asset: null,
        materials: [],
        parts: [
          {
            id: "run",
            name: null,
            geometry: {
              type: "mesh",
              mesh: AutoMovieEngineSweep.meshSweep({
                sweep: {
                  spine: {
                    points: segment.route,
                    normal: across(segment.route),
                  },
                  stations: [
                    {
                      at: 0,
                      section: {
                        type: "polygon",
                        points: section(segment.radius, sides),
                      },
                    },
                  ],
                  correspondence: "parameter",
                },
                shading: "smooth",
              }),
            },
            material: null,
            attachedBone: null,
            transform: null,
          },
        ],
      });
      // The swept mesh is already world-space, so the piece states no rotation
      // and no scale at all: an identity written out is a transform a later
      // consumer could compose against, and there is nothing here to compose.
      set.push({ node: id, model: id, position: { x: 0, y: 0, z: 0 } });
    }
    return { models, set };
  }

  /**
   * Append a wet zone's plumbing sources and drains to a fluid domain.
   *
   * Use an admitted service network and a domain over the zone. Plumbing inlets
   * in its room become sources at their node's X/Z cell. Selected inlets
   * require cubic metres per second on both system and port. Listed drain nodes
   * contribute outgoing waste-water ports, with each sill at its cell's bed
   * elevation.
   *
   * Derived flows start at zero seconds with no end time. The new source and
   * drain arrays keep authored entries first. The function throws for an
   * unknown zone or listed drain, an off-lattice selected node, incompatible
   * inlet units or a derived ID already used by its authored flow array.
   */
  export function lowerWetZoneDrainage(
    props: IAutoMovieLowerWetZoneDrainage.IProps,
  ): IAutoMovieFluidDomain {
    const { network, domain }: typeof props = props;
    const zone: IAutoMovieWetZone | undefined = network.zones.find(
      (candidate: IAutoMovieWetZone): boolean => candidate.id === props.zone,
    );
    if (zone === undefined)
      throw new Error(
        `service network "${network.id}" has no wet zone "${props.zone}"`,
      );
    const systems: Map<string, IAutoMovieServiceSystem> = new Map(
      network.systems.map(
        (
          system: IAutoMovieServiceSystem,
        ): readonly [string, IAutoMovieServiceSystem] =>
          [system.id, system] as const,
      ),
    );

    const sources: IAutoMovieFluidSource[] = [];
    for (const node of network.nodes) {
      if (node.space !== zone.space) continue;
      for (const port of node.ports) {
        if (port.direction !== "in") continue;
        const system: IAutoMovieServiceSystem | undefined = systems.get(
          port.system,
        );
        if (system === undefined || system.discipline !== "plumbing") continue;
        if (
          system.unit !== "cubic-meter-per-second" ||
          port.unit !== "cubic-meter-per-second"
        )
          throw new Error(
            `wet zone "${zone.id}" inlet "${port.id}" requires cubic-meter-per-second demand`,
          );
        const cell: ILowerWetZoneDrainageCell = cellOf(domain, node, zone.id);
        sources.push({
          id: derivedId(zone.id, port.id, domain, "source"),
          column: cell.column,
          row: cell.row,
          flowRate: port.demand,
          start: 0,
          end: null,
        });
      }
    }

    const drains: IAutoMovieFluidDrain[] = [];
    for (const id of zone.drains) {
      const node: IAutoMovieServiceNode | undefined = network.nodes.find(
        (candidate: IAutoMovieServiceNode): boolean => candidate.id === id,
      );
      if (node === undefined)
        throw new Error(
          `wet zone "${zone.id}" cites drain node "${id}", which the network does not declare`,
        );
      const cell: ILowerWetZoneDrainageCellShape = cellOf(
        domain,
        node,
        zone.id,
      );
      for (const port of wastePortsOf(node, systems))
        drains.push({
          id: derivedId(zone.id, port.id, domain, "drain"),
          column: cell.column,
          row: cell.row,
          flowRate: port.demand,
          sillLevel: domain.bed[cell.row * domain.grid.columns + cell.column]!,
          start: 0,
          end: null,
        });
    }

    return {
      ...domain,
      sources: [...domain.sources, ...sources],
      drains: [...domain.drains, ...drains],
    };
  }

  /**
   * Map every port id to the node that declares it, first declaration winning.
   * Values alias source nodes; duplicate admission belongs to
   * validateServiceNetwork.
   */
  export function portOwners(
    network: IAutoMovieServiceNetwork,
  ): Map<string, IAutoMovieServiceNode> {
    const owners: Map<string, IAutoMovieServiceNode> = new Map<
      string,
      IAutoMovieServiceNode
    >();
    for (const node of network.nodes)
      for (const port of node.ports)
        if (!owners.has(port.id)) owners.set(port.id, node);
    return owners;
  }

  /** Map port ids to their source records, retaining the first declaration. */
  export function portRecords(
    network: IAutoMovieServiceNetwork,
  ): Map<string, IAutoMovieServicePort> {
    const ports: Map<string, IAutoMovieServicePort> = new Map<
      string,
      IAutoMovieServicePort
    >();
    for (const node of network.nodes)
      for (const port of node.ports)
        if (!ports.has(port.id)) ports.set(port.id, port);
    return ports;
  }

  /**
   * Measure the closest squared distance to a service route, in square metres.
   *
   * The closest point may lie inside a segment or at its endpoint. A segment
   * with coincident endpoints supplies one candidate point. A route with fewer
   * than two points returns Infinity. Use metre coordinates whose differences,
   * projection products and squared distances are representable.
   */
  export function routeDistanceSquared(
    segment: IAutoMovieServiceSegment,
    point: IAutoMovieVector3,
  ): number {
    let best: number = Number.POSITIVE_INFINITY;
    for (let index: number = 0; index + 1 < segment.route.length; ++index) {
      const one: IAutoMovieVector3 = segment.route[index]!;
      const next: IAutoMovieVector3 = segment.route[index + 1]!;
      const dx: number = next.x - one.x;
      const dy: number = next.y - one.y;
      const dz: number = next.z - one.z;
      const lengthSquared: number = dx * dx + dy * dy + dz * dz;
      const t: number =
        lengthSquared === 0
          ? 0
          : Math.min(
              1,
              Math.max(
                0,
                ((point.x - one.x) * dx +
                  (point.y - one.y) * dy +
                  (point.z - one.z) * dz) /
                  lengthSquared,
              ),
            );
      const ex: number = one.x + dx * t - point.x;
      const ey: number = one.y + dy * t - point.y;
      const ez: number = one.z + dz * t - point.z;
      best = Math.min(best, ex * ex + ey * ey + ez * ez);
    }
    return best;
  }

  /**
   * Sum the lengths of consecutive three-dimensional route spans, in metres.
   *
   * A route with fewer than two points has length zero. Coincident neighbours
   * contribute zero. Use finite metre coordinates whose differences and total
   * length are representable.
   */
  export function routeLength(segment: IAutoMovieServiceSegment): number {
    let total: number = 0;
    for (let index: number = 0; index + 1 < segment.route.length; ++index) {
      const one: IAutoMovieVector3 = segment.route[index]!;
      const next: IAutoMovieVector3 = segment.route[index + 1]!;
      total += Math.hypot(next.x - one.x, next.y - one.y, next.z - one.z);
    }
    return total;
  }

  /**
   * Report which service checks the supplied network and building can support.
   *
   * Placement and crossing require a declared space volume. Sleeve fit requires
   * a face on each cited boundary. Shared-endpoint run pairs are exempt along
   * their full routes. Each declared discipline adds an unsupported performance
   * row, in first-declaration order.
   *
   * The rows describe available checks. Run network and wet-zone admission
   * separately to obtain findings.
   */
  export function serviceAnalysisSupport(
    props: IAutoMovieServiceAnalysisSupport.IProps,
  ): IAutoMovieServiceCheckReport[] {
    const disciplines: AutoMovieServiceDiscipline[] = [];
    for (const system of props.network.systems)
      if (!disciplines.includes(system.discipline))
        disciplines.push(system.discipline);
    const located: boolean = props.environment.spaces.some(
      AutoMovieEngineBuiltEnvironment.spaceStatesVolume,
    );
    // A boundary that does not resolve is faceless too, and naming the boundary
    // the sleeve claimed is more use than naming nothing; the validator reports
    // the dangling reference itself, on its own path.
    const faceless: string | undefined = props.network.penetrations.find(
      (sleeve: IAutoMovieServicePenetration): boolean =>
        props.environment.boundaries.find(
          (boundary: IAutoMovieBuiltBoundary): boolean =>
            boundary.id === sleeve.boundary,
        )?.face === undefined,
    )?.boundary;
    return [
      {
        check: "port-connectivity",
        status: "supported",
        reason:
          "every port is required to carry a run and every node to be reached from its system root",
      },
      {
        check: "medium-direction-unit",
        status: "supported",
        reason:
          "a port must repeat its system's medium and unit, and a run must leave an out port and enter an in port",
      },
      {
        check: "segment-clash",
        status: "supported",
        reason:
          "runs are compared by radius-padded span boxes. Pairs sharing an endpoint node are exempt along their full routes",
      },
      {
        check: "maintenance-envelope",
        status: "supported",
        reason:
          "a node's access volume is checked against every run that does not terminate on it",
      },
      located
        ? {
            check: "node-placement",
            status: "supported",
            reason:
              "every node whose logical space declares a volume, and every port that node offers a run, is held inside it",
          }
        : {
            check: "node-placement",
            status: "unsupported",
            reason:
              "no logical space of this building declares a volume, so nothing can be shown to stand inside or outside one",
          },
      located
        ? {
            check: "boundary-penetration",
            status: "supported",
            reason:
              "a run leaving the logical space it was in must cite a sleeve on a boundary of one of those spaces",
          }
        : {
            check: "boundary-penetration",
            status: "unsupported",
            reason:
              "no logical space of this building declares a volume, so there is nothing a run can be seen to leave",
          },
      faceless === undefined
        ? {
            check: "penetration-on-boundary-face",
            status: "supported",
            reason:
              "every boundary a sleeve pierces carries a face, so each sleeve is held inside that face's outline and thickness",
          }
        : {
            check: "penetration-on-boundary-face",
            status: "unsupported",
            reason: `boundary "${faceless}" declares no face, so the sleeves through it can only be placed on the runs that cite them`,
          },
      {
        check: "waterproof-coverage",
        status: "supported",
        reason:
          "a wet zone must cover every boundary of its space and declare every handover to a drier one",
      },
      ...disciplines.map(
        (
          discipline: string,
        ): { check: string; status: "unsupported"; reason: string } => ({
          check: `${discipline}-performance`,
          status: "unsupported" as const,
          reason: `no ${discipline} solver runs here; capacity is compared against declared demand only, and pressure, head, voltage drop and throw are not computed`,
        }),
      ),
    ];
  }

  /**
   * List equipment whose maintenance envelopes overlap a world-space box.
   *
   * Supply axis-aligned metre bounds. Each minimum must lie strictly below the
   * other box's maximum on every axis. This admits a flat box strictly inside
   * an envelope and excludes exterior contact. The result gives node IDs in
   * declaration order, skipping absent envelopes.
   */
  export function serviceEnvelopeObstructions(
    props: IAutoMovieServiceEnvelopeObstructions.IProps,
  ): string[] {
    return props.network.nodes
      .filter((node: IAutoMovieServiceNode): boolean => {
        const envelope: IAutoMoviePropBox | null = serviceMaintenanceBounds(node);
        return envelope !== null && AutoMovieEngineProp.propBoundsOverlap(props.bounds, envelope);
      })
      .map((node: IAutoMovieServiceNode): string => node.id);
  }

  /**
   * Translate a node's maintenance box into world metres.
   *
   * Add the node's position to the local minimum and maximum corners. An absent
   * envelope returns null.
   */
  export function serviceMaintenanceBounds(
    node: IAutoMovieServiceNode,
  ): IAutoMoviePropBox | null {
    return node.maintenance === null
      ? null
      : {
          min: {
            x: node.position.x + node.maintenance.min.x,
            y: node.position.y + node.maintenance.min.y,
            z: node.position.z + node.maintenance.min.z,
          },
          max: {
            x: node.position.x + node.maintenance.max.x,
            y: node.position.y + node.maintenance.max.y,
            z: node.position.z + node.maintenance.max.z,
          },
        };
  }

  /**
   * Project one service system to a plan schematic with run lengths and demand.
   *
   * Plan X and Y read world X and Z. Each edge length uses the original
   * three-dimensional route in metres. Declared flow determines system demand
   * and unreachable nodes are listed in declaration order.
   *
   * An unknown system throws. When an endpoint has no owner, its authored port
   * ID remains in the schematic.
   */
  export function serviceNetworkSchematic(
    props: IAutoMovieServiceNetworkSchematic.IProps,
  ): IAutoMovieServiceSchematic {
    const system: IAutoMovieServiceSystem = requireSystem(
      props.network,
      props.system,
    );
    const owner: Map<string, IAutoMovieServiceNode> = portOwners(props.network);
    const nodes: IAutoMovieServiceNode[] = props.network.nodes.filter(
      (node: IAutoMovieServiceNode): boolean =>
        node.ports.some(
          (port: IAutoMovieServicePort): boolean => port.system === system.id,
        ),
    );
    const edges: IServiceNetworkSchematicEdge[] = props.network.segments
      .filter(
        (segment: IAutoMovieServiceSegment): boolean =>
          segment.system === system.id,
      )
      .map(
        (
          segment: IAutoMovieServiceSegment,
        ): {
          id: string;
          from: string;
          to: string;
          points: { x: number; y: number }[];
          length: number;
        } => ({
          id: segment.id,
          from: owner.get(segment.from)?.id ?? segment.from,
          to: owner.get(segment.to)?.id ?? segment.to,
          points: segment.route.map(
            (point: IAutoMovieVector3): { x: number; y: number } => ({
              x: point.x,
              y: point.z,
            }),
          ),
          length: routeLength(segment),
        }),
      );
    const reached: Set<string> = new Set(
      serviceSystemReach({ network: props.network, system: system.id }),
    );
    return {
      system: system.id,
      discipline: system.discipline,
      medium: system.medium,
      unit: system.unit,
      root: system.root,
      nodes: nodes.map(
        (
          node: IAutoMovieServiceNode,
        ): {
          id: string;
          kind: AutoMovieServiceNodeKind;
          x: number;
          y: number;
        } => ({
          id: node.id,
          kind: node.kind,
          x: node.position.x,
          y: node.position.z,
        }),
      ),
      edges,
      totalLength: edges.reduce(
        (
          sum: number,
          edge: {
            id: string;
            from: string;
            to: string;
            points: { x: number; y: number }[];
            length: number;
          },
        ): number => sum + edge.length,
        0,
      ),
      totalDemand: serviceSystemLoad({ network: props.network, system }),
      unreachable: nodes
        .filter((node: IAutoMovieServiceNode): boolean => !reached.has(node.id))
        .map((node: IAutoMovieServiceNode): string => node.id),
    };
  }

  /**
   * Enclose a service route in one world-space box padded by its radius.
   *
   * Use an admitted route and radius in metres. One route point gives a
   * radius-padded point box. An empty route throws. Use the span bounds for
   * clash comparisons.
   */
  export function serviceSegmentBounds(
    segment: IAutoMovieServiceSegment,
  ): IAutoMoviePropBox {
    const first: IAutoMovieVector3 = segment.route[0];
    if (first === undefined)
      throw new Error(
        `service segment "${segment.id}" has no route to take a bound from`,
      );
    const min: IServiceSegmentBoundsMin = {
      x: first.x,
      y: first.y,
      z: first.z,
    };
    const max: IServiceSegmentBoundsMax = {
      x: first.x,
      y: first.y,
      z: first.z,
    };
    for (const point of segment.route)
      for (const axis of ["x", "y", "z"] as const) {
        min[axis] = Math.min(min[axis], point[axis]);
        max[axis] = Math.max(max[axis], point[axis]);
      }
    return {
      min: {
        x: min.x - segment.radius,
        y: min.y - segment.radius,
        z: min.z - segment.radius,
      },
      max: {
        x: max.x + segment.radius,
        y: max.y + segment.radius,
        z: max.z + segment.radius,
      },
    };
  }

  /**
   * Report run pairs with overlapping radius-padded span boxes.
   *
   * Use admitted world-metre routes. Runs with no spans are skipped. Pairs
   * sharing any endpoint node are exempt along their full routes. The other
   * pairs are emitted once in segment declaration order.
   */
  export function serviceSegmentClashes(
    network: IAutoMovieServiceNetwork,
  ): IAutoMovieServiceClash[] {
    const owner: Map<string, IAutoMovieServiceNode> = portOwners(network);
    const measurable: IAutoMovieServiceSegment[] = network.segments.filter(
      (segment: IAutoMovieServiceSegment): boolean => segment.route.length > 1,
    );
    const spans: IAutoMoviePropBox[][] = measurable.map(
      (segment: IAutoMovieServiceSegment): IAutoMoviePropBox[] =>
        serviceSegmentSpanBounds(segment),
    );
    const touched: Set<string>[] = measurable.map(
      (segment: IAutoMovieServiceSegment): Set<string> =>
        new Set(
          [owner.get(segment.from), owner.get(segment.to)]
            .flatMap(
              (
                node: IAutoMovieServiceNode | undefined,
              ): IAutoMovieServiceNode[] => (node === undefined ? [] : [node]),
            )
            .map((node: IAutoMovieServiceNode): string => node.id),
        ),
    );
    const clashes: IAutoMovieServiceClash[] = [];
    for (let left: number = 0; left < measurable.length; ++left)
      for (let right: number = left + 1; right < measurable.length; ++right) {
        if (
          [...touched[left]!].some((id: string): boolean =>
            touched[right]!.has(id),
          )
        )
          continue;
        const hit: boolean = spans[left]!.some(
          (one: IAutoMoviePropBox): boolean =>
            spans[right]!.some((other: IAutoMoviePropBox): boolean =>
              AutoMovieEngineProp.propBoundsOverlap(one, other),
            ),
        );
        if (hit)
          clashes.push({
            left: measurable[left]!.id,
            right: measurable[right]!.id,
          });
      }
    return clashes;
  }

  /**
   * Return one radius-padded world-space box per consecutive route span.
   *
   * Bounds follow route order and use metre coordinates. Diagonal spans are
   * enclosed conservatively. A route with fewer than two points returns an
   * empty array.
   */
  export function serviceSegmentSpanBounds(
    segment: IAutoMovieServiceSegment,
  ): IAutoMoviePropBox[] {
    const spans: IAutoMoviePropBox[] = [];
    const pad: number = segment.radius;
    for (let index: number = 0; index + 1 < segment.route.length; ++index) {
      const one: IAutoMovieVector3 = segment.route[index]!;
      const next: IAutoMovieVector3 = segment.route[index + 1]!;
      spans.push({
        min: {
          x: Math.min(one.x, next.x) - pad,
          y: Math.min(one.y, next.y) - pad,
          z: Math.min(one.z, next.z) - pad,
        },
        max: {
          x: Math.max(one.x, next.x) + pad,
          y: Math.max(one.y, next.y) + pad,
          z: Math.max(one.z, next.z) + pad,
        },
      });
    }
    return spans;
  }

  /**
   * Sum one system's declared demand in the system's unit.
   *
   * A to-root system counts out ports. From-root and undirected systems count
   * in ports. Zero-demand fittings contribute zero and bidirectional ports
   * contribute nothing.
   */
  export function serviceSystemLoad(
    props: IAutoMovieServiceSystemLoad.IProps,
  ): number {
    const facing: string = props.system.flow === "to-root" ? "out" : "in";
    return props.network.nodes.reduce(
      (sum: number, node: IAutoMovieServiceNode): number =>
        sum +
        node.ports
          .filter(
            (port: IAutoMovieServicePort): boolean =>
              port.system === props.system.id && port.direction === facing,
          )
          .reduce(
            (total: number, port: IAutoMovieServicePort): number =>
              total + port.demand,
            0,
          ),
      0,
    );
  }

  /**
   * List the nodes reachable from one system's root in declaration order.
   *
   * Walk runs forward for from-root, backward for to-root and both ways for
   * undirected flow. With closedValvesBlock enabled, a reached node whose
   * opening is zero stops traversal through itself. The default traverses it.
   *
   * An unknown system throws. An unresolved root returns an empty list. Supply
   * a structurally admitted network.
   */
  export function serviceSystemReach(
    props: IAutoMovieServiceSystemReach.IProps,
  ): string[] {
    const system: IAutoMovieServiceSystem = requireSystem(
      props.network,
      props.system,
    );
    const nodes: Map<string, IAutoMovieServiceNode> = new Map(
      props.network.nodes.map(
        (node: IAutoMovieServiceNode): [string, IAutoMovieServiceNode] => [
          node.id,
          node,
        ],
      ),
    );
    if (!nodes.has(system.root)) return [];

    const owner: Map<string, IAutoMovieServiceNode> = portOwners(props.network);
    const forward: Map<string, string[]> = new Map<string, string[]>();
    const backward: Map<string, string[]> = new Map<string, string[]>();
    for (const segment of props.network.segments) {
      if (segment.system !== system.id) continue;
      const from: IAutoMovieServiceNode | undefined = owner.get(segment.from);
      const to: IAutoMovieServiceNode | undefined = owner.get(segment.to);
      if (from === undefined || to === undefined) continue;
      push(forward, from.id, to.id);
      push(backward, to.id, from.id);
    }

    const blocks: boolean = props.closedValvesBlock === true;
    const reached: Set<string> = new Set<string>([system.root]);
    const queue: string[] = [system.root];
    while (queue.length > 0) {
      const current: string = queue.shift()!;
      const node: IAutoMovieServiceNode = nodes.get(current)!;
      if (blocks && node.state !== null && node.state.opening === 0) continue;
      const next: string[] =
        system.flow === "from-root"
          ? (forward.get(current) ?? [])
          : system.flow === "to-root"
            ? (backward.get(current) ?? [])
            : [
                ...(forward.get(current) ?? []),
                ...(backward.get(current) ?? []),
              ];
      for (const candidate of next)
        if (!reached.has(candidate)) {
          reached.add(candidate);
          queue.push(candidate);
        }
    }
    return props.network.nodes
      .filter((node: IAutoMovieServiceNode): boolean => reached.has(node.id))
      .map((node: IAutoMovieServiceNode): string => node.id);
  }

  /**
   * Admit a typed service network against its served built environment.
   *
   * Findings cover schema, metre units, references, port compatibility,
   * declared capacity, root reach, route and sleeve geometry, and conservative
   * interference. Space containment uses route vertices, sleeve fit uses
   * authored faces and shared-endpoint run pairs are exempt along their full
   * routes.
   *
   * Success establishes structural admission. Use validateWetZones for the
   * zone's slope, membrane and drain declarations.
   */
  export function validateServiceNetwork(
    props: IAutoMovieValidateServiceNetwork.IProps,
  ): IAutoMovieValidation {
    const { network, environment }: typeof props = props;
    const out: IAutoMovieViolationCollector =
      new AutoMovieEngineViolationCollector();
    const root: string = "$input";

    if (network.version !== 1)
      out.push(
        "type",
        `${root}.version`,
        `service network schema version must be 1, but was ${network.version}`,
        network.version,
      );
    if (network.units !== "meter")
      out.push(
        "type",
        `${root}.units`,
        `service network units must be "meter", but was ${String(network.units)}`,
        network.units,
      );
    if (network.environment !== environment.id)
      out.push(
        "type",
        `${root}.environment`,
        `service network must cite its served built environment "${environment.id}"`,
        network.environment,
      );

    const spaceIds: Set<string> = new Set(
      environment.spaces.map((space: IAutoMovieBuiltSpace): string => space.id),
    );
    const elementIds: Set<string> = new Set(
      environment.elements.map(
        (item: IAutoMovieBuiltElement): string => item.id,
      ),
    );
    const boundaryIds: Set<string> = new Set(
      environment.boundaries.map(
        (boundary: IAutoMovieBuiltBoundary): string => boundary.id,
      ),
    );
    const openings: Map<string, IAutoMovieBuiltOpening> = new Map(
      environment.openings.map(
        (opening: IAutoMovieBuiltOpening): [string, IAutoMovieBuiltOpening] => [
          opening.id,
          opening,
        ],
      ),
    );

    collectIds(network.nodes, `${root}.nodes`, "service node", out);
    collectIds(network.systems, `${root}.systems`, "service system", out);
    collectIds(network.segments, `${root}.segments`, "service segment", out);
    const penetrationIds: Set<string> = collectIds(
      network.penetrations,
      `${root}.penetrations`,
      "service penetration",
      out,
    );
    const systems: Map<string, IAutoMovieServiceSystem> = new Map(
      network.systems.map(
        (
          system: IAutoMovieServiceSystem,
        ): readonly [string, IAutoMovieServiceSystem] =>
          [system.id, system] as const,
      ),
    );
    const ports: Map<string, IAutoMovieServicePort> = portRecords(network);

    appendServiceNetworkSystems(network, root, out, positive);

    const portPaths: Map<string, string> = new Map<string, string>();
    const seenPorts: Set<string> = new Set<string>();
    appendServiceNetworkNodes({
      network,
      environment,
      spaceIds,
      elementIds,
      systems,
      portPaths,
      seenPorts,
      root,
      out,
      positive,
      nonNegative,
    });

    const used: Set<string> = new Set<string>();
    for (const segment of network.segments) {
      used.add(segment.from);
      used.add(segment.to);
    }
    for (const [id, path] of portPaths)
      if (!used.has(id))
        out.push(
          "type",
          path,
          `service port "${id}" is joined to no run; a dangling port is a network that stops here`,
          id,
        );

    const citedPenetrations: Set<string> = appendServiceNetworkSegments({
      network,
      environment,
      systems,
      ports,
      penetrationIds,
      root,
      out,
      positive,
      coincident,
      distance,
    });

    network.penetrations.forEach(
      (sleeve: IAutoMovieServicePenetration, index: number): void => {
        const path: string = `${root}.penetrations[${index}]`;
        if (!boundaryIds.has(sleeve.boundary))
          out.push(
            "type",
            `${path}.boundary`,
            `penetration boundary "${sleeve.boundary}" does not resolve in built environment "${environment.id}"`,
            sleeve.boundary,
          );
        if (sleeve.opening !== null) {
          const opening: IAutoMovieBuiltOpening | undefined = openings.get(
            sleeve.opening,
          );
          if (opening === undefined)
            out.push(
              "type",
              `${path}.opening`,
              `penetration opening "${sleeve.opening}" does not resolve in built environment "${environment.id}"`,
              sleeve.opening,
            );
          else if (opening.boundary !== sleeve.boundary)
            out.push(
              "type",
              `${path}.opening`,
              `penetration opening "${sleeve.opening}" is cut through boundary "${opening.boundary}", not "${sleeve.boundary}"`,
              sleeve.opening,
            );
        }
        positive(sleeve.radius, `${path}.radius`, "penetration radius", out);
        appendServiceSleeveOnFace(environment, sleeve, path, out);
        if (!citedPenetrations.has(sleeve.id))
          out.warn(
            "coverage",
            path,
            `service penetration "${sleeve.id}" is cited by no run`,
            sleeve.id,
          );
        if (
          sleeve.sealed === false &&
          network.zones.some((zone: IAutoMovieWetZone): boolean =>
            zone.membrane.includes(sleeve.boundary),
          )
        )
          out.push(
            "type",
            `${path}.sealed`,
            `a penetration through waterproofed boundary "${sleeve.boundary}" must be sealed`,
            sleeve.sealed,
          );
      },
    );

    appendServiceNetworkCapacity(network, root, out);

    appendServiceNetworkInterference(network, root, out);

    return out.toValidation();
  }

  /**
   * Check wet-zone declarations against building boundaries and service nodes.
   *
   * Upturn and slope must be nonnegative. Wet and immersed zones require full
   * membrane coverage, positive declared slope and a drain. Thresholds cover
   * handovers to a lower grade, and each cited drain must stand in the zone and
   * declare outgoing waste-water.
   *
   * The check uses authored scalars for upturn and slope. Distinct declaration
   * errors retain their field paths.
   */
  export function validateWetZones(
    props: IAutoMovieValidateWetZones.IProps,
  ): IAutoMovieValidation {
    const { network, environment }: typeof props = props;
    const out: IAutoMovieViolationCollector =
      new AutoMovieEngineViolationCollector();
    const root: string = "$input";

    const spaceIds: Set<string> = new Set(
      environment.spaces.map((space: IAutoMovieBuiltSpace): string => space.id),
    );
    const boundaries: Map<string, IAutoMovieBuiltBoundary> = new Map(
      environment.boundaries.map(
        (
          boundary: IAutoMovieBuiltBoundary,
        ): [string, IAutoMovieBuiltBoundary] => [boundary.id, boundary],
      ),
    );
    const nodes: Map<string, IAutoMovieServiceNode> = new Map(
      network.nodes.map(
        (node: IAutoMovieServiceNode): [string, IAutoMovieServiceNode] => [
          node.id,
          node,
        ],
      ),
    );
    const systems: Map<string, IAutoMovieServiceSystem> = new Map(
      network.systems.map(
        (
          system: IAutoMovieServiceSystem,
        ): readonly [string, IAutoMovieServiceSystem] =>
          [system.id, system] as const,
      ),
    );

    // One space, one grade. A second zone over the same room would make "is the
    // far side of this wall drier" have two answers, so the first declaration
    // wins here and the contradiction is reported on the space that carries it.
    const gradeOf: Map<string, AutoMovieWetGrade> = new Map<
      string,
      AutoMovieWetGrade
    >();
    const zoneOf: Map<string, string> = new Map<string, string>();
    for (const zone of network.zones)
      if (!zoneOf.has(zone.space)) {
        zoneOf.set(zone.space, zone.id);
        gradeOf.set(zone.space, zone.grade);
      }

    const seen: Set<string> = new Set<string>();
    network.zones.forEach((zone: IAutoMovieWetZone, index: number): void => {
      const path: string = `${root}.zones[${index}]`;
      if (seen.has(zone.id))
        out.push(
          "type",
          `${path}.id`,
          `wet zone id "${zone.id}" must be unique`,
          zone.id,
        );
      seen.add(zone.id);

      const order: number = GRADE_ORDER.get(zone.grade)!;
      if (zone.upturn < 0)
        out.push(
          "range",
          `${path}.upturn`,
          `membrane upturn must be >= 0, but was ${zone.upturn}`,
          zone.upturn,
        );
      if (zone.slope < 0)
        out.push(
          "range",
          `${path}.slope`,
          `floor slope must be >= 0, but was ${zone.slope}`,
          zone.slope,
        );

      if (!spaceIds.has(zone.space)) {
        out.push(
          "type",
          `${path}.space`,
          `wet zone space "${zone.space}" does not resolve in built environment "${environment.id}"`,
          zone.space,
        );
        return;
      }
      // Only after the space is known to exist: a room that is not there cannot
      // already be carrying anything, and reporting both would send an author
      // looking for a second mistake at the same address.
      if (zoneOf.get(zone.space) !== zone.id)
        out.push(
          "type",
          `${path}.space`,
          `logical space "${zone.space}" already carries wet zone "${zoneOf.get(zone.space)}"`,
          zone.space,
        );

      const bounding: IAutoMovieBuiltBoundary[] = environment.boundaries.filter(
        (boundary: IAutoMovieBuiltBoundary): boolean =>
          boundary.spaces.includes(zone.space),
      );
      const membrane: Set<string> = citedBoundaries({
        cited: zone.membrane,
        zoneSpace: zone.space,
        boundaries,
        path: `${path}.membrane`,
        label: "membrane boundary",
        out,
      });
      const thresholds: Set<string> = citedBoundaries({
        cited: zone.thresholds,
        zoneSpace: zone.space,
        boundaries,
        path: `${path}.thresholds`,
        label: "threshold boundary",
        out,
      });

      const tanked: boolean = TANKED.includes(zone.grade);
      if (tanked)
        for (const boundary of bounding)
          if (!membrane.has(boundary.id))
            out.push(
              "coverage",
              `${path}.membrane`,
              `a "${zone.grade}" zone must waterproof every boundary of space "${zone.space}", but "${boundary.id}" is uncovered`,
              boundary.id,
            );

      for (const boundary of bounding) {
        // A boundary enclosing one region hands over to nothing this record
        // names, so an external wall of a wet room is covered by the membrane
        // rule above and is not a threshold. Only a separation between two
        // regions can be one, and the far side is read off whichever of the two
        // is not this zone's own space.
        if (boundary.spaces.length !== 2) continue;
        for (const other of boundary.spaces.filter(
          (id: string): boolean => id !== zone.space,
        )) {
          const otherOrder: number = GRADE_ORDER.get(
            gradeOf.get(other) ?? "dry",
          )!;
          if (otherOrder >= order) continue;
          if (thresholds.has(boundary.id)) continue;
          out.push(
            "coverage",
            `${path}.thresholds`,
            `boundary "${boundary.id}" hands a "${zone.grade}" zone over to drier space "${other}" and must be declared a threshold`,
            boundary.id,
          );
        }
      }

      const drains: Set<string> = new Set<string>();
      zone.drains.forEach((id: string, at: number): void => {
        const drainPath: string = `${path}.drains[${at}]`;
        const node: IAutoMovieServiceNode | undefined = nodes.get(id);
        if (node === undefined) {
          out.push(
            "type",
            drainPath,
            `wet zone drain "${id}" does not resolve to a service node`,
            id,
          );
          return;
        }
        if (drains.has(id))
          out.push(
            "type",
            drainPath,
            `wet zone drain "${id}" is declared twice`,
            id,
          );
        drains.add(id);
        if (node.space !== zone.space)
          out.push(
            "type",
            drainPath,
            `wet zone drain "${id}" stands in space "${node.space}", not in "${zone.space}"`,
            node.space,
          );
        if (wastePortsOf(node, systems).length === 0)
          out.push(
            "type",
            drainPath,
            `wet zone drain "${id}" carries no outgoing ${wastePortsOf.WASTE_MEDIUM} port, so the floor falls to nothing`,
            id,
          );
      });

      if (!tanked) return;
      if (zone.drains.length === 0)
        out.push(
          "coverage",
          `${path}.drains`,
          `a "${zone.grade}" zone must fall to at least one drain`,
          zone.drains,
        );
      if (zone.slope === 0)
        out.push(
          "range",
          `${path}.slope`,
          `a "${zone.grade}" zone must fall toward its drains, but its slope was ${zone.slope}`,
          zone.slope,
        );
    });

    return out.toValidation();
  }

  const DIRECTIONS: readonly ["in", "out", "bidirectional"] = [
    "in",
    "out",
    "bidirectional",
  ] as const;

  const NODE_KINDS: readonly [
    "source",
    "fixture",
    "equipment",
    "terminal",
    "junction",
    "valve",
  ] = [
    "source",
    "fixture",
    "equipment",
    "terminal",
    "junction",
    "valve",
  ] as const;

  const DISCIPLINES: readonly AutoMovieServiceDiscipline[] = [
    "plumbing",
    "drainage",
    "electrical",
    "data",
    "hvac",
    "fire",
    "control",
  ];

  const FLOWS: readonly ["from-root", "to-root", "undirected"] = [
    "from-root",
    "to-root",
    "undirected",
  ] as const;

  /*
   * Which media each discipline is allowed to carry.
   *
   * `other` sits in every row on purpose: it is the escape a production carrying
   * medical gas, vacuum or compressed air takes, and it opts out of the unit
   * check with it rather than forcing this table to grow before the production
   * can be authored at all.
   */
  const DISCIPLINE_MEDIA: Record<
    AutoMovieServiceDiscipline,
    readonly AutoMovieServiceMedium[]
  > = {
    plumbing: ["cold-water", "hot-water", "other"],
    drainage: ["waste-water", "vent-air", "other"],
    electrical: ["electric-power", "other"],
    data: ["data-signal", "other"],
    hvac: ["supply-air", "return-air", "exhaust-air", "other"],
    fire: ["fire-water", "control-signal", "other"],
    control: ["control-signal", "other"],
  };

  /*
   * Which units each medium may be measured in; `other` accepts any of them.
   */
  const MEDIUM_UNITS: Record<
    AutoMovieServiceMedium,
    readonly AutoMovieServiceUnit[]
  > = {
    "cold-water": ["cubic-meter-per-second"],
    "hot-water": ["cubic-meter-per-second"],
    "waste-water": ["cubic-meter-per-second"],
    "fire-water": ["cubic-meter-per-second"],
    "vent-air": ["cubic-meter-per-second"],
    "supply-air": ["cubic-meter-per-second"],
    "return-air": ["cubic-meter-per-second"],
    "exhaust-air": ["cubic-meter-per-second"],
    "electric-power": ["watt", "ampere"],
    "data-signal": ["bit-per-second"],
    "control-signal": ["dimensionless"],
    other: [
      "cubic-meter-per-second",
      "watt",
      "ampere",
      "bit-per-second",
      "dimensionless",
    ],
  };

  /*
   * The four corners of the square bounding a sleeve in its face's own frame.
   */
  function sleeveCorners(
    local: ISleeveCornersLocal,
    radius: number,
  ): IAutoMoviePlanarPoint[] {
    return [
      { x: local.x - radius, y: local.y - radius },
      { x: local.x + radius, y: local.y - radius },
      { x: local.x + radius, y: local.y + radius },
      { x: local.x - radius, y: local.y + radius },
    ];
  }

  interface IAppendServiceSleeveOnFaceOffset {
    x: number;
    y: number;
    z: number;
  }

  interface ISleeveCornersLocal {
    x: number;
    y: number;
  }

  /*
   * Default number of sides a swept run is drawn with.
   */
  const DEFAULT_SIDES: number = 8;

  /*
   * A direction across a route's first leg for the section plane's first axis:
   * the leg crossed with `+Y`, or with `+X` when the leg is nearly vertical.
   */
  function across(route: readonly IAutoMovieVector3[]): IAutoMovieVector3 {
    const leg: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.subtract(route[1]!, route[0]!),
    );
    return AutoMovieEngineVector3.cross(
      Math.abs(leg.y) < 0.9
        ? AutoMovieEngineVector3.create(0, 1, 0)
        : AutoMovieEngineVector3.create(1, 0, 0),
      leg,
    );
  }

  /*
   * A regular section of the given radius, in the sweep's own profile plane.
   */
  function section(radius: number, sides: number): IAutoMovieProfilePoint[] {
    return Array.from(
      { length: sides },
      (_unused: unknown, index: number): { x: number; y: number } => {
        const angle: number = (2 * Math.PI * index) / sides;
        return { x: radius * Math.cos(angle), y: radius * Math.sin(angle) };
      },
    );
  }

  function refuse(
    network: IAutoMovieServiceNetwork,
    validation: IAutoMovieValidation,
  ): void {
    if (validation.success === true) return;
    const first: IAutoMovieConstraintViolation = validation.violations[0]!;
    throw new Error(
      `service network "${network.id}" is invalid at ${first.path}: ${first.expected}`,
    );
  }

  /*
   * Resolve the lattice cell a node stands over, refusing one that stands off it.
   */
  function cellOf(
    domain: IAutoMovieFluidDomain,
    node: IAutoMovieServiceNode,
    zone: string,
  ): ICellOfResult {
    const column: number = Math.floor(
      (node.position.x - domain.grid.origin.x) / domain.grid.cellX,
    );
    const row: number = Math.floor(
      (node.position.z - domain.grid.origin.z) / domain.grid.cellZ,
    );
    if (
      column < 0 ||
      row < 0 ||
      column >= domain.grid.columns ||
      row >= domain.grid.rows
    )
      throw new Error(
        `wet zone "${zone}" node "${node.id}" stands off the lattice of fluid domain "${domain.id}"`,
      );
    return { column, row };
  }

  /*
   * Name a derived inflow or outflow, refusing to shadow an authored one.
   */
  function derivedId(
    zone: string,
    port: string,
    domain: IAutoMovieFluidDomain,
    kind: "source" | "drain",
  ): string {
    const id: string = `${zone}/${port}`;
    const taken: boolean =
      kind === "source"
        ? domain.sources.some(
            (entry: IAutoMovieFluidSource): boolean => entry.id === id,
          )
        : domain.drains.some(
            (entry: IAutoMovieFluidDrain): boolean => entry.id === id,
          );
    if (taken)
      throw new Error(
        `fluid domain "${domain.id}" already declares a ${kind} named "${id}"`,
      );
    return id;
  }

  interface ILowerWetZoneDrainageCell {
    column: number;
    row: number;
  }

  interface ICellOfResult {
    column: number;
    row: number;
  }

  interface ILowerWetZoneDrainageCellShape {
    column: number;
    row: number;
  }

  interface IServiceNetworkSchematicEdgePoint {
    x: number;
    y: number;
  }

  interface IServiceNetworkSchematicEdge {
    id: string;
    from: string;
    to: string;
    points: IServiceNetworkSchematicEdgePoint[];
    length: number;
  }

  interface IServiceSegmentBoundsMin {
    x: number;
    y: number;
    z: number;
  }

  interface IServiceSegmentBoundsMax {
    x: number;
    y: number;
    z: number;
  }

  function push(map: Map<string, string[]>, key: string, value: string): void {
    const bucket: string[] | undefined = map.get(key);
    if (bucket === undefined) map.set(key, [value]);
    else bucket.push(value);
  }

  /*
   * Tolerance for a run's end standing on the port it joins, in metres.
   */
  const ENDPOINT_EPSILON: number = 1e-6;

  /*
   * Preserve the first id set while collecting every duplicate-id finding in
   * source order.
   */
  function collectIds<T extends { id: string }>(
    records: readonly T[],
    path: string,
    label: string,
    out: IAutoMovieViolationAppendSink,
  ): Set<string> {
    const ids: Set<string> = new Set<string>();
    records.forEach((record: T, index: number): void => {
      if (ids.has(record.id))
        out.push(
          "type",
          `${path}[${index}].id`,
          `${label} id "${record.id}" must be unique`,
          record.id,
        );
      ids.add(record.id);
    });
    return ids;
  }

  /*
   * Compare a route endpoint with its port using the declared micrometre
   * tolerance, retaining the original measured gap in the finding.
   */
  function coincident(
    point: IAutoMovieVector3,
    target: IAutoMovieVector3,
    path: string,
    portId: string,
    out: IAutoMovieViolationAppendSink,
  ): void {
    const gap: number = distance(point, target);
    if (gap > ENDPOINT_EPSILON)
      out.push(
        "range",
        path,
        `a run must start and end on the ports it joins, but this end stood ${gap} m from port "${portId}"`,
        point,
        gap,
      );
  }

  /*
   * Three-dimensional metre distance with hypot's scaled norm; overflowed
   * endpoint subtraction remains nonfinite.
   */
  function distance(one: IAutoMovieVector3, other: IAutoMovieVector3): number {
    return Math.hypot(other.x - one.x, other.y - one.y, other.z - one.z);
  }

  /*
   * Append the service gate's strict-positive scalar diagnostic.
   */
  function positive(
    value: number,
    path: string,
    label: string,
    out: IAutoMovieViolationAppendSink,
  ): void {
    if (value <= 0)
      out.push("range", path, `${label} must be > 0, but was ${value}`, value);
  }

  /*
   * Append the service gate's inclusive-zero scalar diagnostic.
   */
  function nonNegative(
    value: number,
    path: string,
    label: string,
    out: IAutoMovieViolationAppendSink,
  ): void {
    if (value < 0)
      out.push("range", path, `${label} must be >= 0, but was ${value}`, value);
  }

  /*
   * How much water each grade expects, as the order a handover is measured in.
   *
   * The numbers are ordinal only: they say a shower is wetter than a lobby, which
   * is the entire question a threshold answers, and nothing about litres.
   */
  const GRADE_ORDER: Map<string, number> = new Map<string, number>([
    ["dry", 0],
    ["damp", 1],
    ["wet", 2],
    ["immersed", 3],
  ]);

  /*
   * Grades whose full waterproofing obligations apply.
   */
  const TANKED: readonly AutoMovieWetGrade[] = ["wet", "immersed"];

  /*
   * Resolve cited boundary ids, reporting unknown, duplicated and foreign ones.
   */
  function citedBoundaries(props: ICitedBoundariesProps): Set<string> {
    const resolved: Set<string> = new Set<string>();
    props.cited.forEach((id: string, at: number): void => {
      const where: string = `${props.path}[${at}]`;
      const boundary: IAutoMovieBuiltBoundary | undefined =
        props.boundaries.get(id);
      if (boundary === undefined) {
        props.out.push(
          "type",
          where,
          `${props.label} "${id}" does not resolve`,
          id,
        );
        return;
      }
      if (resolved.has(id))
        props.out.push(
          "type",
          where,
          `${props.label} "${id}" is declared twice`,
          id,
        );
      resolved.add(id);
      if (!boundary.spaces.includes(props.zoneSpace))
        props.out.push(
          "type",
          where,
          `${props.label} "${id}" does not bound zone space "${props.zoneSpace}"`,
          boundary.spaces,
        );
    });
    return resolved;
  }

  interface ICitedBoundariesProps {
    cited: readonly string[];
    zoneSpace: string;
    boundaries: ReadonlyMap<string, IAutoMovieBuiltBoundary>;
    path: string;
    label: string;
    out: IAutoMovieViolationCollector;
  }
}
