import {
  type IAutoMovieServiceSystemReach,
  IAutoMovieServiceSystem,
  IAutoMovieServiceNode,
} from "@automovie/interface";
import { requireSystem } from "./requireSystem";
import { portOwners } from "./portOwners";

/** Find the declared nodes reachable through a service system. */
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

function push(map: Map<string, string[]>, key: string, value: string): void {
  const bucket: string[] | undefined = map.get(key);
  if (bucket === undefined) map.set(key, [value]);
  else bucket.push(value);
}
