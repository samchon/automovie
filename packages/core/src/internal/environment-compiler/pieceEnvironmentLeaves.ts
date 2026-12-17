import { of } from "../rigid-transforms/transform/of";
import { identity } from "../rotation/quaternion/identity";
import type { IBuildingLeaf } from "./buildings/IBuildingLeaf";
import type { IBuildingPiece } from "./buildings/IBuildingPiece";

/**
 * The visible pieces of what joints move, each on the one that carries it.
 *
 * @param name Id of the piece that a joint moves, and for `null` of the one that
 *   carries the joints, in whose frame the leaves are measured.
 * @param kind What the record calls them.
 * @param space The space they stand in.
 * @param leaves The leaves, each after the one that carries it.
 */
export function pieceEnvironmentLeaves(
  name: (joint: string | null) => string,
  kind: string,
  space: string,
  leaves: readonly IBuildingLeaf[],
): IBuildingPiece[] {
  return leaves.map(({ joint, parent, origin, model }): IBuildingPiece => {
    const above = leaves.find((leaf): boolean => leaf.joint === parent)?.origin;
    return {
      id: name(joint),
      kind,
      parent: name(parent),
      space,
      transform: of(
        {
          x: origin.x - (above?.x ?? 0),
          y: origin.y - (above?.y ?? 0),
          z: origin.z - (above?.z ?? 0),
        },
        identity(),
      ),
      look: model,
      prop: true,
    };
  });
}
