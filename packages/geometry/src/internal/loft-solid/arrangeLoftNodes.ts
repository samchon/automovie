import type { ILoftArrangement } from "./ILoftArrangement";
import type { ILoftFrame } from "./ILoftFrame";
import type { ILoftNode } from "./ILoftNode";
import { assertLoftBlendDetail } from "./assertLoftBlendDetail";
import { relateLoftFrame } from "./relateLoftFrame";
import { widestLoftRoom } from "./widestLoftRoom";

/**
 * Set every part of a tree at its places without lofting any.
 *
 * @param view Frame from which all places are seen.
 */
export function arrangeLoftNodes(
  tree: ILoftNode,
  view: ILoftFrame | null,
): ILoftArrangement {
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
  const arrange = (node: ILoftNode): IGrown[] => {
    if (node.type !== "part") {
      const { type, radius, detail } = node;
      const [first = [], ...others] = node.children.map(arrange);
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
    const stands: readonly (ILoftFrame | null)[] = places?.length
      ? places
      : [null];
    return stands.map((place) => ({
      tree: { type: "part", name, sketch, frame: view ? relateLoftFrame(view, place) : place },
      coarsest: sketch.detail,
    }));
  };
  return join(arrange(tree)).tree;
}

/** An arrangement with the coarsest cell of its parts. */
interface IGrown {
  readonly tree: ILoftArrangement;
  readonly coarsest: number;
}
