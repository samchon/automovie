import type {
  IAutoMovieFluidDomain,
  IAutoMovieFluidDrain,
  IAutoMovieFluidSource,
  IAutoMovieLowerWetZoneDrainage,
  IAutoMovieServiceNode,
  IAutoMovieServiceSystem,
  IAutoMovieWetZone,
} from "@automovie/interface";
import type { ILowerWetZoneDrainageCell } from "./ILowerWetZoneDrainageCell";
import type {
  ILowerWetZoneDrainageCellShape,
} from "./ILowerWetZoneDrainageCellShape";
import { cellOf } from "./cellOf";
import { derivedId } from "./derivedId";
import { wastePortsOf } from "./wastePortsOf";

/** Append drains and sources to the declared wet-zone fluid domain. */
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
