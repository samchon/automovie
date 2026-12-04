import { IAutoMovieNode, IAutoMovieTransform } from "@automovie/interface";
import { AutoMovieEngineMatrix4 } from "../../../math/AutoMovieEngineMatrix4";
import { deferPreparation } from "./deferPreparation";

export function prepareSceneComposition(
  nodes: readonly IAutoMovieNode[],
): (locals: readonly (IAutoMovieTransform | undefined)[]) => Map<string, number[]> {
  const byId = indexNodes(nodes);
  const entries = nodes.map((node, index) => ({
    node,
    index,
    parent: node.parent === null ? -1 : byId.get(node.parent)!.index,
    rest: deferPreparation(() =>
      AutoMovieEngineMatrix4.compose(
        node.transform.translation,
        node.transform.rotation,
        node.transform.scale,
      ),
    ),
  }));
  const order: (typeof entries)[number][] = [];
  const colour = new Uint8Array(entries.length);
  function visit(index: number): void {
    if (colour[index] === 2) return;
    const entry = entries[index]!;
    if (colour[index] === 1)
      throw new Error(`node parent cycle includes "${entry.node.id}"`);
    colour[index] = 1;
    if (entry.parent !== -1) visit(entry.parent);
    colour[index] = 2;
    order.push(entry);
  }
  for (const { index } of entries) visit(index);

  return (locals): Map<string, number[]> => {
    const matrices: number[][] = [];
    const world = new Map<string, number[]>();
    for (const { node, index, parent, rest } of order) {
      const transform = locals[index];
      const local = transform === undefined
        ? rest()
        : AutoMovieEngineMatrix4.compose(
            transform.translation,
            transform.rotation,
            transform.scale,
          );
      const matrix = parent === -1
        ? transform === undefined
          ? [...local]
          : local
        : AutoMovieEngineMatrix4.multiply(matrices[parent]!, local);
      matrices[index] = matrix;
      world.set(node.id, matrix);
    }
    return world;
  };
}

function indexNodes(
  nodes: readonly IAutoMovieNode[],
): Map<string, IIndexNodesResultEntry> {
  const byId: Map<string, IIndexNodesByIdEntry> = new Map<
    string,
    { node: IAutoMovieNode; index: number }
  >();
  nodes.forEach((node: IAutoMovieNode, index: number): void => {
    const existing: IIndexNodesExisting | undefined = byId.get(node.id);
    if (existing !== undefined)
      throw new Error(
        `node id "${node.id}" is duplicated at nodes[${index}].id; first declared at nodes[${existing.index}].id`,
      );
    byId.set(node.id, { node, index });
  });
  nodes.forEach((node: IAutoMovieNode, index: number): void => {
    if (node.parent !== null && !byId.has(node.parent))
      throw new Error(
        `node "${node.id}" references missing parent "${node.parent}" at nodes[${index}].parent`,
      );
  });
  return byId;
}

interface IIndexNodesResultEntry {
  node: IAutoMovieNode;
  index: number;
}

interface IIndexNodesByIdEntry {
  node: IAutoMovieNode;
  index: number;
}

interface IIndexNodesExisting {
  node: IAutoMovieNode;
  index: number;
}
