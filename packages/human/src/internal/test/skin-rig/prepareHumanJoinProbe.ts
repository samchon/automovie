import { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Measure a suspected contact against the placed parts of the new wearer.
 * A negative value puts the sample inside the part. Positive samples alone
 * cannot rule out a crossing between them. These lengths are in millimetres.
 */
export function prepareHumanJoinProbe(tree: AutoMovieGeometryLoftAssembly.INode) {
  const parts = new Map<string, Extract<AutoMovieGeometryLoftAssembly.INode, { type: "part" }>>();
  const read = new Map<string, ReturnType<typeof AutoMovieGeometryLoftAssembly.prepareDistance>>();
  function collect(node: AutoMovieGeometryLoftAssembly.INode): void {
    if (node.type === "part") parts.set(node.name, node);
    else node.children.forEach(collect);
  }
  collect(tree);

  return (name: string, point: AutoMovieVector3Tuple): number => {
    let distance = read.get(name);
    if (!distance) {
      const part = parts.get(name);
      if (!part) throw new RangeError(`Unknown skin part ${name}`);
      distance = AutoMovieGeometryLoftAssembly.prepareDistance(part);
      read.set(name, distance);
    }
    return distance(point);
  };
}
