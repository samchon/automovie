import { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";

import type { IHumanSkinNode } from "./IHumanSkinNode";
import type { IHumanSkinSketch } from "./IHumanSkinSketch";
import { HUMAN_TRUNK_FORM } from "./limb/HUMAN_TRUNK_FORM";

/** The plane between left and right, and the place of a left part on the right side. */
const MIDDLE: AutoMovieGeometryLoftAssembly.IPlane = {
  point: [0, 0, 0],
  normal: [1, 0, 0],
};
const RIGHT: AutoMovieGeometryLoftAssembly.IPlace = AutoMovieGeometryLoftAssembly.reflection(
  MIDDLE,
);

/** Common place on the form, in bones from the pelvis. */
const NOTCH: number = HUMAN_TRUNK_FORM.stations.find(
  ({ level }) => level === "suprasternale",
)!.place;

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
  // Two occurrences of one sketch still share one solid after addressing its rows.
  const addressed: Map<IHumanSkinSketch, IHumanSkinSketch> = new Map();
  const find = (name: string): IHumanSkinSketch => {
    const sketch: IHumanSkinSketch | undefined = sketches[name];
    if (!sketch) throw new RangeError(`Missing part: ${name}`);
    if (sketch.suprasternale === undefined) return sketch;
    const known: IHumanSkinSketch | undefined = addressed.get(sketch);
    if (known) return known;
    const part: IHumanSkinSketch = addressNotch(sketch, sketch.suprasternale);
    addressed.set(sketch, part);
    return part;
  };
  const right = (name: string): string => `${name}.right`;
  const widthOf = (radius: IHumanSkinNode.IBlend["radius"]): number => {
    if (typeof radius === "number") return radius;
    // The smaller part of both sides measures the joins of both.
    return Math.min(...radius.of.flatMap((name) => [name, ...(sketches[right(name)] ? [right(name)] : [])]).map((
      name,
    ) => {
      const { half, detail } = find(name);
      if (half === undefined)
        throw new RangeError(`A join is measured by a part without a breadth: ${name}`);
      // A transition narrower than one cell breaks into teeth.
      return Math.max(detail, radius.share * half);
    }));
  };
  const compose = (
    node: IHumanSkinNode,
    mirrored: boolean,
  ): AutoMovieGeometryLoftAssembly.INode => {
    if (typeof node === "string") {
      const own: string = mirrored && sketches[right(node)]
        ? right(node)
        : node;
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
    return {
      ...node,
      radius,
      children: node.children.map((child) => compose(child, mirrored)),
    };
  };
  const tree: AutoMovieGeometryLoftAssembly.INode = compose(assembly, false);
  return {
    tree,
    used,
    // An isolated carrier still follows its person's unequal sides. For
    // example, the two sockets remain distinct when the lids are hidden.
    mirror: Object.keys(sketches).some((name) => name.endsWith(".right"))
      ? undefined
      : MIDDLE,
  };
}

/**
 * The chest tape moves with the bust. Only the ends of the bone containing
 * the notch are fixed. Keep the share of each interval on either side of the
 * notch, leaving the actual sections and their tangents alone. A notch on
 * another bone keeps its own place and cannot match this one across a joint.
 */
function addressNotch(
  sketch: IHumanSkinSketch,
  notch: number,
): IHumanSkinSketch {
  const { places, turns, suprasternale: _measured, ...shape } = sketch;
  const row: number = places?.indexOf(notch) ?? -1;
  if (!places || row < 0 || !turns?.some((turn) => turn.row === row &&
    (turn.landmark === undefined || turn.landmark === "suprasternale")))
    throw new RangeError("The sternal notch needs a turn at its measured section.");
  const low: number = Math.floor(NOTCH);
  const high: number = low + 1;
  const common = (place: number): number => {
    if (
      notch <= low ||
      notch >= high ||
      notch === NOTCH ||
      place <= low ||
      place >= high
    )
      return place;
    if (place === notch) return NOTCH;
    const end: number = place < notch ? low : high;
    return end + (place - end) / (notch - end) * (NOTCH - end);
  };
  const addresses: number[] = places.map(common);
  for (let i = 1; i < addresses.length; ++i)
    if (addresses[i]! <= addresses[i - 1]!)
      throw new RangeError("The sections on either side of the sternal notch must rise.");
  return {
    ...shape,
    places: addresses,
    turns: turns.map((turn) =>
      turn.row === row && turn.landmark === undefined
        ? { ...turn, landmark: "suprasternale" }
        : turn,
    ),
  };
}
