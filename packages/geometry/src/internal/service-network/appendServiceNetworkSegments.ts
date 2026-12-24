import type {
  IAutoMovieAppendServiceNetworkSegments,
  IAutoMovieServicePenetration,
  IAutoMovieServicePort,
  IAutoMovieServiceSegment,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readGeometryFailureReason } from "../geometry-result/readGeometryFailureReason";
import { placeWeldDistance } from "../mesh-topology/placeWeldDistance";
import { weldDistance } from "../mesh-topology/weldDistance";
import { planarRegionFailure } from "../planar-region/planarRegionFailure";
import {
  appendServiceCrossings,
} from "../service-crossings/appendServiceCrossings";
import { prepareServiceSpaces } from "../service-crossings/prepareServiceSpaces";
import { routeDistanceSquared } from "../service-geometry/routeDistanceSquared";
import { serviceReach } from "../service-geometry/serviceReach";

/** Admit each service run against its port endpoints and declared sleeves. */
export function appendServiceNetworkSegments(
  props: IAutoMovieAppendServiceNetworkSegments.IProps,
  spaces = prepareServiceSpaces(props.environment),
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
      const radius: number = serviceReach(segment);
      const size: string = "radius" in segment ? `${path}.radius` : `${path}.profile.outline`;
      if ("radius" in segment) {
        positive(radius, size, "segment radius", out);
        if ("profile" in segment)
          out.push("type", `${path}.profile`, "a run has a radius or a profile, and this one has both. It is taken as round", radius);
      } else {
        const failure = planarRegionFailure({ outer: segment.profile.outline }, "service profile");
        if (failure !== null)
          out.push("range", size, readGeometryFailureReason(failure), segment.profile.outline);
      }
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
          Math.abs(port.section - segment.section) > weldDistance(port.section)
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
        const length = previous && distance(previous, point);
        // Padding route coordinates by radius or measuring segment span can overflow to Infinity.
        if ([point.x, point.y, point.z].some((value) => Math.abs(value) + radius === Infinity) ||
            (length !== undefined && length === Infinity))
          out.push("range", `${path}.route[${at}]`, "the padded route point and span must be finite", point);
        else if (
          previous !== undefined && length !== undefined && length <= placeWeldDistance([previous, point])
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
        if (radius > sleeve.radius + weldDistance(sleeve.radius))
          out.push(
            "range",
            size,
            `a run of ${radius} m does not pass through the ${sleeve.radius} m sleeve "${id}"`,
            radius,
            radius - sleeve.radius,
          );
        if (segment.route.length >= 2) {
          const reach: number = sleeve.radius + radius;
          if (routeDistanceSquared(segment, sleeve.position) > reach * reach)
            out.push(
              "range",
              sleevePath,
              `service penetration "${id}" does not sit on the run that cites it`,
              sleeve.position,
            );
        }
      });

      appendServiceCrossings(network, environment, segment, path, out, spaces);
    },
  );

  return citedPenetrations;
}
