import type { ILoftComposition } from "./ILoftComposition";
import type { ILoftFrame } from "./ILoftFrame";
import type { ILoftNode } from "./ILoftNode";
import type { ILoftSolid } from "./ILoftSolid";
import type { ILoftSolidSketch } from "./ILoftSolidSketch";
import { assertLoftBlendDetail } from "./assertLoftBlendDetail";
import { prepareLoftSolid } from "./prepareLoftSolid";
import { relateLoftFrame } from "./relateLoftFrame";
import { widestLoftRoom } from "./widestLoftRoom";

/**
 * Loft every part of a tree and set it at its places. All places of a part share one loft.
 *
 * @param view Frame from which all places are seen.
 */
export function composeLoftNodes(
  tree: ILoftNode,
  view: ILoftFrame | null,
  retainSections: boolean = false,
): ILoftComposition {
  const solids: Map<ILoftSolidSketch, ILoftSolid> = new Map();
  const blend = (
    type: "union" | "difference",
    radius: number,
    children: readonly IGrown[],
    detail?: number,
  ): IGrown => {
    assertLoftBlendDetail(detail);
    const cells: number[] = children.map(({ coarsest }) => coarsest);
    return {
      tree: {
        type,
        radius,
        ...(detail !== undefined && { detail }),
        children: children.map(({ tree: child }) => child),
        room: widestLoftRoom(cells, detail),
      },
      coarsest: cells.reduce((most, cell) => Math.max(most, cell), 0),
    };
  };
  const join = (children: readonly IGrown[]): IGrown =>
    children.length === 1 ? children[0]! : blend("union", 0, children);
  const compose = (node: ILoftNode): IGrown[] => {
    if (node.type !== "part") {
      const { type, radius, detail } = node;
      const [first = [], ...others] = node.children.map(compose);
      // A difference takes from the first child as a whole.
      return [
        blend(
          type,
          radius,
          [
            ...(type === "union" ? first : [join(first)]),
            ...others.flat(),
          ],
          detail,
        ),
      ];
    }
    const { name, sketch, places } = node;
    const solid: ILoftSolid = solids.get(sketch) ?? prepareLoftSolid(sketch, false, retainSections);
    solids.set(sketch, solid);
    const stands: readonly (ILoftFrame | null)[] = places?.length
      ? places
      : [null];
    return stands.map((place) => ({
      tree: { type: "part", name, solid, frame: view ? relateLoftFrame(view, place) : place, root: 0 },
      coarsest: solid.detail,
    }));
  };
  return join(compose(tree)).tree;
}

/** A composition with the coarsest cell of its parts. */
interface IGrown {
  readonly tree: ILoftComposition;
  readonly coarsest: number;
}
