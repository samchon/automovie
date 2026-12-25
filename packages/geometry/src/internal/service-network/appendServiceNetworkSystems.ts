import type {
  IAutoMovieServiceMedium,
  IAutoMovieServiceNetwork,
  IAutoMovieServiceNode,
  IAutoMovieServicePort,
  IAutoMovieServiceSystem,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

import { FLOWS } from "./FLOWS";

/** Admit the media of a network, and its systems against medium and flow. */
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
  const media: Map<string, IAutoMovieServiceMedium> = new Map();
  network.media.forEach((
    medium: IAutoMovieServiceMedium,
    index: number,
  ): void => {
    const path: string = `${root}.media[${index}]`;
    if (media.has(medium.id))
      out.push(
        "type",
        `${path}.id`,
        `service medium id "${medium.id}" must be unique`,
        medium.id,
      );
    else media.set(medium.id, medium);
    if (medium.units.length === 0)
      out.push(
        "type",
        `${path}.units`,
        `service medium "${medium.id}" must state a unit it is measured in`,
        medium.units,
      );
  });
  network.systems.forEach(
    (system: IAutoMovieServiceSystem, index: number): void => {
      const path: string = `${root}.systems[${index}]`;
      const medium: IAutoMovieServiceMedium | undefined = media.get(
        system.medium,
      );
      if (medium === undefined)
        out.push(
          "type",
          `${path}.medium`,
          `service medium "${system.medium}" is not declared by the network`,
          system.medium,
        );
      else if (!medium.units.includes(system.unit))
        out.push(
          "type",
          `${path}.unit`,
          `medium "${system.medium}" is measured in ${medium.units.join(
            " or ",
          )}, but the system declared "${system.unit}"`,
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
