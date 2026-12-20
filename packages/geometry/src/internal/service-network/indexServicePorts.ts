import type {
  IAutoMovieServiceNetwork,
  IAutoMovieServiceNode,
  IAutoMovieServicePort,
} from "@automovie/interface";

/** Index the first declaration of each port in network order. */
export function indexServicePorts<Value>(
  network: IAutoMovieServiceNetwork,
  valueOf: (node: IAutoMovieServiceNode, port: IAutoMovieServicePort) => Value,
): Map<string, Value> {
  const indexed: Map<string, Value> = new Map();
  for (const node of network.nodes)
    for (const port of node.ports)
      if (!indexed.has(port.id)) indexed.set(port.id, valueOf(node, port));
  return indexed;
}
