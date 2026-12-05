import {
  type IAutoMovieValidateServiceNetwork,
  IAutoMovieValidation,
  type IAutoMovieViolationCollector,
  IAutoMovieBuiltSpace,
  IAutoMovieBuiltElement,
  IAutoMovieBuiltBoundary,
  IAutoMovieBuiltOpening,
  IAutoMovieServiceSystem,
  IAutoMovieServicePort,
  IAutoMovieServicePenetration,
  IAutoMovieWetZone,
  IAutoMovieVector3,
  type IAutoMovieViolationAppendSink,
} from "@automovie/interface";
import {
  AutoMovieEngineViolationCollector,
} from "../../validation/AutoMovieEngineViolationCollector";
import { collectDeclaredIds } from "../validation-shared/collectDeclaredIds";
import { portRecords } from "./portRecords";
import { appendServiceNetworkSystems } from "./appendServiceNetworkSystems";
import { appendServiceNetworkNodes } from "./appendServiceNetworkNodes";
import { appendServiceNetworkSegments } from "./appendServiceNetworkSegments";
import {
  appendServiceSleeveOnFace,
} from "../service-crossings/appendServiceSleeveOnFace";
import { appendServiceNetworkCapacity } from "./appendServiceNetworkCapacity";
import {
  appendServiceNetworkInterference,
} from "./appendServiceNetworkInterference";

/** Collect the network violations in declaration and validation-phase order. */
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

  collectDeclaredIds(network.nodes, `${root}.nodes`, "service node", out);
  collectDeclaredIds(network.systems, `${root}.systems`, "service system", out);
  collectDeclaredIds(network.segments, `${root}.segments`, "service segment", out);
  const penetrationIds: Set<string> = collectDeclaredIds(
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
 * Tolerance for a run's end standing on the port it joins, in metres.
 */
const ENDPOINT_EPSILON: number = 1e-6;

/**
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

/**
 * Three-dimensional metre distance with hypot's scaled norm; overflowed
 * endpoint subtraction remains nonfinite.
 */
function distance(one: IAutoMovieVector3, other: IAutoMovieVector3): number {
  return Math.hypot(other.x - one.x, other.y - one.y, other.z - one.z);
}

/**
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

/**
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
