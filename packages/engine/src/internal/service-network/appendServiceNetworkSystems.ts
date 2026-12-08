import type {
  AutoMovieServiceUnit,
  IAutoMovieServiceNetwork,
  IAutoMovieServiceNode,
  IAutoMovieServicePort,
  IAutoMovieServiceSystem,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

import { DISCIPLINES } from "./DISCIPLINES";
import { DISCIPLINE_MEDIA } from "./DISCIPLINE_MEDIA";
import { FLOWS } from "./FLOWS";
import { MEDIUM_UNITS } from "./MEDIUM_UNITS";

/** Admit service system declarations against their discipline and flow. */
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
