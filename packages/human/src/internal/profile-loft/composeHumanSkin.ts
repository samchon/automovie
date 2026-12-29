import { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";
import type { IAutoMovieConstructionDiagnostic } from "@automovie/interface";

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

type Side = "left" | "right" | "both";

interface IMeasuredWidth {
  readonly requested: number;
  readonly effective: number;
  readonly notes: readonly IAutoMovieConstructionDiagnostic[];
}

/**
 * Set the sketches of one person into the tree of their joins, with every width in millimetres.
 *
 * Each unilateral join measures only its own side so a narrower right part cannot shift the
 * physical left surface. When a central join meets an independent zero-radius pair whose sides
 * have different breadths, it splits into left and right joins with each side's own width while
 * keeping genuinely bilateral pair joins coupled. Whenever a sampling cell size exceeds a join's
 * requested physical width, the anti-aliasing floor retains one cell and emits an explicit finding.
 *
 * @param sketches Every part that the assembly names. A paired part is the left one, and
 *   its reflection is the right one unless a part of its name with `.right` stands beside it.
 * @returns The tree, the plane across which it is its own reflection if it is, the names of the
 *   parts in it, and any findings for joins narrower than their sampling grid.
 */
export function composeHumanSkin(assembly: IHumanSkinNode, sketches: Readonly<Record<string, IHumanSkinSketch>>): {
  readonly tree: AutoMovieGeometryLoftAssembly.INode;
  readonly mirror: AutoMovieGeometryLoftAssembly.IPlane | undefined;
  readonly used: ReadonlySet<string>;
  readonly notes: readonly IAutoMovieConstructionDiagnostic[];
} {
  const used: Set<string> = new Set();
  const notes: IAutoMovieConstructionDiagnostic[] = [];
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
  const sideNames = (name: string, side: Side): readonly string[] => {
    if (side === "left") return [name];
    if (side === "right") return [sketches[right(name)] ? right(name) : name];
    return sketches[right(name)] ? [name, right(name)] : [name];
  };
  const measureWidth = (
    radius: IHumanSkinNode.IBlend["radius"],
    side: Side,
  ): IMeasuredWidth => {
    if (typeof radius === "number")
      return { requested: radius, effective: radius, notes: [] };
    let requested: number = Infinity;
    let effective: number = Infinity;
    let clampedBy: {
      readonly node: string;
      readonly requested: number;
      readonly detail: number;
    } | null = null;
    for (const base of radius.of)
      for (const name of sideNames(base, side)) {
        const { half, detail } = find(name);
        if (half === undefined)
          throw new RangeError(`A join is measured by a part without a breadth: ${name}`);
        const physical: number = radius.share * half;
        if (physical < requested) requested = physical;
        // A transition narrower than one cell breaks into teeth.
        const widened: number = Math.max(detail, physical);
        if (widened < effective) {
          effective = widened;
          clampedBy = detail > physical
            ? { node: name, requested: physical, detail }
            : null;
        }
      }
    const widthNotes: IAutoMovieConstructionDiagnostic[] = clampedBy
      ? [{
          node: clampedBy.node,
          contract: "each join is resolved by the sampling grid",
          detail: `The requested join width of ${clampedBy.requested.toFixed(4)} mm is narrower than the ${clampedBy.detail.toFixed(4)} mm cell size of ${clampedBy.node}; widened to ${clampedBy.detail.toFixed(4)} mm to avoid aliasing.`,
        }]
      : [];
    return { requested, effective, notes: widthNotes };
  };
  const independentPairChild = (
    node: IHumanSkinNode,
  ): { readonly left: IHumanSkinNode; readonly right: IHumanSkinNode } | null => {
    if (typeof node === "string") return null;
    if (node.type === "pair" && node.radius === 0)
      return { left: node.child, right: node.child };
    if (
      node.type === "difference" &&
      node.radius === 0 &&
      node.children.length >= 2 &&
      node.children.every((child) => typeof child !== "string" && child.type === "pair" && child.radius === 0)
    ) {
      const unwrapped: readonly IHumanSkinNode[] = node.children.map((child) =>
        (child as IHumanSkinNode.IPair).child,
      );
      const branch: IHumanSkinNode = { type: "difference", radius: 0, children: unwrapped };
      return { left: branch, right: branch };
    }
    return null;
  };
  const compose = (
    node: IHumanSkinNode,
    side: Side,
  ): AutoMovieGeometryLoftAssembly.INode => {
    const mirrored: boolean = side === "right";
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
    if (node.type === "pair") {
      const measured: IMeasuredWidth = measureWidth(node.radius, "both");
      notes.push(...measured.notes);
      return {
        type: "union",
        radius: measured.effective,
        children: [compose(node.child, "left"), compose(node.child, "right")],
      };
    }
    if (side === "both" && node.children.length === 2 && typeof node.radius !== "number") {
      const split = independentPairChild(node.children[1]!);
      if (split !== null) {
        const leftWidth: IMeasuredWidth = measureWidth(node.radius, "left");
        const rightWidth: IMeasuredWidth = measureWidth(node.radius, "right");
        if (leftWidth.effective !== rightWidth.effective || leftWidth.requested !== rightWidth.requested) {
          notes.push(...leftWidth.notes, ...rightWidth.notes);
          const leftNode: AutoMovieGeometryLoftAssembly.INode = {
            type: node.type,
            radius: leftWidth.effective,
            children: [compose(node.children[0]!, "both"), compose(split.left, "left")],
          };
          return {
            type: node.type,
            radius: rightWidth.effective,
            children: [leftNode, compose(split.right, "right")],
          };
        }
        notes.push(...leftWidth.notes);
        return {
          ...node,
          radius: leftWidth.effective,
          children: node.children.map((child) => compose(child, side)),
        };
      }
    }
    const measured: IMeasuredWidth = measureWidth(node.radius, side);
    notes.push(...measured.notes);
    return {
      ...node,
      radius: measured.effective,
      children: node.children.map((child) => compose(child, side)),
    };
  };
  const tree: AutoMovieGeometryLoftAssembly.INode = compose(assembly, "both");
  return {
    tree,
    used,
    notes,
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
