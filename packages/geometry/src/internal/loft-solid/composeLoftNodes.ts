import type { ILoftComposition } from "./ILoftComposition";
import type { ILoftFrame } from "./ILoftFrame";
import type { ILoftNode } from "./ILoftNode";
import type { ILoftSolid } from "./ILoftSolid";
import type { ILoftSolidSketch } from "./ILoftSolidSketch";
import { measureLoftRoom } from "./measureLoftRoom";
import { prepareLoftSolid } from "./prepareLoftSolid";
import { relateLoftFrame } from "./relateLoftFrame";

/**
 * Loft every part of a tree and set it at its places. All places of a part share one loft.
 *
 * @param view Frame from which all places are seen.
 */
export function composeLoftNodes(
  tree: ILoftNode,
  view: ILoftFrame | null,
): ILoftComposition {
  const solids: Map<ILoftSolidSketch, ILoftSolid> = new Map();
  const blend = (
    type: "union" | "difference",
    radius: number,
    children: readonly ILoftComposition[],
  ): ILoftComposition => ({
    type,
    radius,
    children,
    room: measureLoftRoom({ children }),
  });
  const join = (children: readonly ILoftComposition[]): ILoftComposition =>
    children.length === 1 ? children[0]! : blend("union", 0, children);
  const compose = (node: ILoftNode): ILoftComposition[] => {
    if (node.type !== "part") {
      const { type, radius } = node;
      const [first = [], ...others] = node.children.map(compose);
      // A difference takes from the first child as a whole.
      return [
        blend(type, radius, [
          ...(type === "union" ? first : [join(first)]),
          ...others.flat(),
        ]),
      ];
    }
    const { name, sketch, places } = node;
    const solid: ILoftSolid = solids.get(sketch) ?? prepareLoftSolid(sketch);
    solids.set(sketch, solid);
    const stands: readonly (ILoftFrame | null)[] = places?.length
      ? places
      : [null];
    return stands.map((place) =>
      ({ type: "part", name, solid, frame: view ? relateLoftFrame(view, place) : place, root: 0 }));
  };
  return join(compose(tree));
}
