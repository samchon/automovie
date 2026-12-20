import {
  AutoMovieGeometryMatrix4,
  AutoMovieGeometrySceneGraphOperations,
} from "@automovie/geometry";
import { IAutoMovieNode, IAutoMovieTransform } from "@automovie/interface";

const compose = AutoMovieGeometryMatrix4.compose;
const multiply = AutoMovieGeometryMatrix4.multiply;
const deferPreparation = AutoMovieGeometrySceneGraphOperations.deferPreparation;

/**
 * Prepare parent-first world matrix composition over a fixed node hierarchy.
 *
 * Rest local matrices are composed once, and each static subtree's rest world
 * matrix is composed lazily once on its first unoverridden read so subsequent
 * frames copy its cached world matrix without calling `compose` or `multiply`
 * (modeled on ozz-animation's `LocalToModelJob::Run`, 744eb9d,
 * `src/animation/runtime/local_to_model_job.cc:61`, MIT). Returned matrices
 * remain fresh caller-owned 16-element arrays.
 */
export function prepareSceneComposition(
  nodes: readonly IAutoMovieNode[],
): (
  locals: readonly (IAutoMovieTransform | undefined)[],
) => Map<string, number[]> {
  const byId = indexNodes(nodes);
  const entries = nodes.map((node, index) => ({
    node,
    index,
    parent: node.parent === null ? -1 : byId.get(node.parent)!.index,
    rest: deferPreparation(() =>
      compose(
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

  // Lazily populated per node on its first completely static read so an
  // overridden node never revives a deferred rest-transform failure.
  const staticWorld: (number[] | undefined)[] = new Array<number[] | undefined>(
    entries.length,
  );

  return (locals): Map<string, number[]> => {
    const matrices: number[][] = new Array<number[]>(entries.length);
    const dirty = new Uint8Array(entries.length);
    const world = new Map<string, number[]>();
    for (const { node, index, parent, rest } of order) {
      const transform = locals[index];
      const staticSubtree: boolean =
        transform === undefined && (parent === -1 || dirty[parent] === 0);
      let matrix: number[];
      if (staticSubtree) {
        let cached: number[] | undefined = staticWorld[index];
        if (cached === undefined) {
          const local: number[] = rest();
          cached =
            parent === -1 ? local : multiply(staticWorld[parent]!, local);
          staticWorld[index] = cached;
        }
        matrix = cached.slice();
      } else {
        dirty[index] = 1;
        const local: number[] =
          transform === undefined
            ? rest()
            : compose(
                transform.translation,
                transform.rotation,
                transform.scale,
              );
        matrix = parent === -1 ? local : multiply(matrices[parent]!, local);
      }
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
