import type {
  IAutoMovieConstraintError,
  IAutoMovieFluidDomain,
  IAutoMovieFluidDrain,
  IAutoMovieFluidSource,
  IAutoMovieLowerWetZoneDrainage,
  IAutoMovieServiceNode,
  IAutoMovieServicePort,
  IAutoMovieServiceSystem,
  IAutoMovieWetZone,
} from "@automovie/interface";

import type { ICellOfResult } from "./ICellOfResult";
import { carriesLiquid } from "./carriesLiquid";
import { cellOf } from "./cellOf";
import { derivedId } from "./derivedId";
import { wastePortsOf } from "./wastePortsOf";

/**
 * Append drains and sources to the declared wet-zone fluid domain.
 *
 * A flow that cannot be placed is told and left out alone, so the domain keeps
 * every other one.
 */
export function lowerWetZoneDrainage(
  props: IAutoMovieLowerWetZoneDrainage.IProps,
): IAutoMovieLowerWetZoneDrainage.IResult {
  const { network, domain }: typeof props = props;
  const zoneIndex: number = network.zones.findIndex(
    (candidate: IAutoMovieWetZone): boolean => candidate.id === props.zone,
  );
  if (zoneIndex === -1)
    return {
      success: false,
      value: domain,
      errors: [{
        domain: "constraint",
        kind: "type",
        severity: "error",
        path: "$input.zone",
        value: props.zone,
        expected: "An id of a wet zone declared by the network",
        reason: `Service network "${network.id}" has no wet zone "${props.zone}".`,
        fix: "Select a declared wet-zone id.",
      }],
    };
  const zone: IAutoMovieWetZone = network.zones[zoneIndex]!;
  const systems: Map<string, IAutoMovieServiceSystem> = new Map(
    network.systems.map(
      (
        system: IAutoMovieServiceSystem,
      ): readonly [string, IAutoMovieServiceSystem] =>
        [system.id, system] as const,
    ),
  );

  const errors: IAutoMovieConstraintError[] = [];
  const cells: Map<number, ICellOfResult | null> = new Map();
  function readCell(
    nodeIndex: number,
    node: IAutoMovieServiceNode,
  ): ICellOfResult | null {
    const cached: ICellOfResult | null | undefined = cells.get(nodeIndex);
    if (cached !== undefined) return cached;
    const located: ReturnType<typeof cellOf> = cellOf(
      domain,
      node,
      zone.id,
      `$input.network.nodes[${nodeIndex}].position`,
    );
    cells.set(nodeIndex, located.value);
    if (located.success === false) errors.push(...located.errors);
    return located.value;
  }
  /** Whether a flow is stated as a volume in each second, on its port and on its system. */
  function isVolumetric(
    system: IAutoMovieServiceSystem,
    nodeIndex: number,
    port: IAutoMovieServicePort,
    side: "inlet" | "outlet",
  ): boolean {
    const node: IAutoMovieServiceNode = network.nodes[nodeIndex]!;
    const stated: readonly (readonly [path: string, unit: string])[] = [
      [`systems[${network.systems.indexOf(system)}]`, system.unit],
      [`nodes[${nodeIndex}].ports[${node.ports.indexOf(port)}]`, port.unit],
    ];
    let volumetric: boolean = true;
    for (const [path, unit] of stated) {
      if (unit === "cubic-meter-per-second") continue;
      volumetric = false;
      errors.push({
        domain: "constraint",
        kind: "type",
        severity: "error",
        path: `$input.network.${path}.unit`,
        value: unit,
        expected: `Volumetric demand on both the system and its ${side}`,
        reason: `Wet zone "${zone.id}" ${side} "${port.id}" requires cubic-meter-per-second demand.`,
        fix: `Specify cubic-meter-per-second on the ${side} and its system.`,
        location: { point: node.position },
      });
    }
    return volumetric;
  }

  const sources: IAutoMovieFluidSource[] = [];
  for (const [nodeIndex, node] of network.nodes.entries()) {
    if (node.space !== zone.space) continue;
    for (const port of node.ports) {
      if (port.direction !== "in") continue;
      const system: IAutoMovieServiceSystem | undefined = systems.get(
        port.system,
      );
      if (
        system === undefined ||
        system.flow === "to-root" ||
        !carriesLiquid(system, network.media)
      ) continue;
      if (!isVolumetric(system, nodeIndex, port, "inlet")) continue;
      const cell: ICellOfResult | null = readCell(nodeIndex, node);
      const id: ReturnType<typeof derivedId> = derivedId(
        zone.id,
        port.id,
        domain,
        "source",
      );
      if (id.success === false) errors.push(...id.errors);
      if (cell === null || id.success === false) continue;
      sources.push({
        id: id.value,
        column: cell.column,
        row: cell.row,
        flowRate: port.demand,
        start: 0,
        end: null,
      });
    }
  }

  const drains: IAutoMovieFluidDrain[] = [];
  for (const [drainIndex, id] of zone.drains.entries()) {
    const nodeIndex: number = network.nodes.findIndex(
      (candidate: IAutoMovieServiceNode): boolean => candidate.id === id,
    );
    if (nodeIndex === -1) {
      errors.push({
        domain: "constraint",
        kind: "type",
        severity: "error",
        path: `$input.network.zones[${zoneIndex}].drains[${drainIndex}]`,
        value: id,
        expected: "An id of a drain node declared by the network",
        reason: `Wet zone "${zone.id}" cites drain node "${id}", which the network does not declare.`,
        fix: "Name a declared drain node in the wet zone.",
      });
      continue;
    }
    const node: IAutoMovieServiceNode = network.nodes[nodeIndex]!;
    const cell: ICellOfResult | null = readCell(nodeIndex, node);
    for (const port of wastePortsOf(node, systems, network.media)) {
      if (!isVolumetric(systems.get(port.system)!, nodeIndex, port, "outlet"))
        continue;
      const drainId: ReturnType<typeof derivedId> = derivedId(
        zone.id,
        port.id,
        domain,
        "drain",
      );
      if (drainId.success === false) errors.push(...drainId.errors);
      if (cell === null || drainId.success === false) continue;
      drains.push({
        id: drainId.value,
        column: cell.column,
        row: cell.row,
        flowRate: port.demand,
        sillLevel: domain.bed[cell.row * domain.grid.columns + cell.column]!,
        start: 0,
        end: null,
      });
    }
  }

  const value: IAutoMovieFluidDomain = {
    ...domain,
    sources: [...domain.sources, ...sources],
    drains: [...domain.drains, ...drains],
  };
  return errors.length === 0
    ? { success: true, value }
    : { success: false, value, errors };
}
