import {
  type IAutoMovieServiceSystemLoad,
  IAutoMovieServiceNode,
  IAutoMovieServicePort,
} from "@automovie/interface";

/** Sum the inlet or outlet demand counted by the declared system flow. */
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
