import {
  type IAutoMovieLowerWetZoneDrainage,
  IAutoMovieFluidDomain,
  IAutoMovieWetZone,
  IAutoMovieServiceSystem,
  IAutoMovieFluidSource,
  IAutoMovieFluidDrain,
  IAutoMovieServiceNode,
} from "@automovie/interface";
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

/**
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

/**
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
