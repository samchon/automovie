import { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";

import type { IHumanSkinNode } from "./IHumanSkinNode";
import type { IHumanSkinSketch } from "./IHumanSkinSketch";

/** The plane between left and right, and the place of a left part on the right side. */
const MIDDLE: AutoMovieGeometryLoftAssembly.IPlane = { point: [0, 0, 0], normal: [1, 0, 0] };
const RIGHT: AutoMovieGeometryLoftAssembly.IPlace = AutoMovieGeometryLoftAssembly.reflection(MIDDLE);

/**
 * Set the sketches of one person into the tree of their joins, with every width in millimetres.
 *
 * @param sketches Every part that the assembly names. A paired part is the left one, and
 *   its reflection is the right one unless a part of its name with `.right` stands beside it.
 * @returns The tree, the plane across which it is its own reflection if it is, and the names of the parts in it.
 */
export function composeHumanSkin(assembly: IHumanSkinNode, sketches: Readonly<Record<string, IHumanSkinSketch>>): {
  readonly tree: AutoMovieGeometryLoftAssembly.INode;
  readonly mirror: AutoMovieGeometryLoftAssembly.IPlane | undefined;
  readonly used: ReadonlySet<string>;
} {
  const used: Set<string> = new Set();
  const find = (name: string): IHumanSkinSketch => {
    const sketch: IHumanSkinSketch | undefined = sketches[name];
    if (!sketch) throw new RangeError(`Missing part: ${name}`);
    return sketch;
  };
  const right = (name: string): string => `${name}.right`;
  const widthOf = (radius: IHumanSkinNode.IBlend["radius"]): number => {
    if (typeof radius === "number") return radius;
    // The smaller part of both sides measures the joins of both.
    return Math.min(...radius.of.flatMap((name) => [name, ...(sketches[right(name)] ? [right(name)] : [])]).map((name) => {
      const { half, detail } = find(name);
      if (half === undefined)
        throw new RangeError(`A join is measured by a part without a breadth: ${name}`);
      // A transition narrower than one cell breaks into teeth.
      return Math.max(detail, radius.share * half);
    }));
  };
  const compose = (node: IHumanSkinNode, mirrored: boolean): AutoMovieGeometryLoftAssembly.INode => {
    if (typeof node === "string") {
      const own: string = mirrored && sketches[right(node)] ? right(node) : node;
      used.add(own);
      return {
        type: "part",
        name: mirrored ? right(node) : node,
        sketch: find(own),
        places: mirrored ? [RIGHT] : [],
      };
    }
    const radius: number = widthOf(node.radius);
    if (node.type === "pair") return {
      type: "union", radius, children: [compose(node.child, false), compose(node.child, true)],
    };
    return { ...node, radius, children: node.children.map((child) => compose(child, mirrored)) };
  };
  const tree: AutoMovieGeometryLoftAssembly.INode = compose(assembly, false);
  return { tree, used, mirror: [...used].some((name) => name.endsWith(".right")) ? undefined : MIDDLE };
}
