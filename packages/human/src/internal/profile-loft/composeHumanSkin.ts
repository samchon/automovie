import type { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";
import type { IAutoMovieConstructionDiagnostic } from "@automovie/interface";

import { HUMAN_SKIN_MIDDLE } from "./HUMAN_SKIN_MIDDLE";
import { HUMAN_SKIN_RIGHT } from "./HUMAN_SKIN_RIGHT";
import type { IHumanSkinNode } from "./IHumanSkinNode";
import type { IHumanSkinSketch } from "./IHumanSkinSketch";
import { areReflectedSubtrees } from "./areReflectedSubtrees";
import { isSelfSymmetricSketch } from "./isSelfSymmetricSketch";
import { prepareHumanJoinWidths } from "./prepareHumanJoinWidths";
import { resolveSketchPlaces } from "./shared-topology/resolveSketchPlaces";

type Side = "left" | "right" | "both";
type IMeasuredWidth = ReturnType<ReturnType<typeof prepareHumanJoinWidths>>;

/**
 * Set the sketches of one person into the tree of their joins, with every width in millimetres.
 *
 * Each unilateral join measures only its own side so a narrower right part cannot shift the
 * physical left surface. When a central join meets an independent zero-radius pair whose sides
 * have different breadths, it splits into left and right joins with each side's own width while
 * keeping genuinely bilateral pair joins coupled. A measured round normally spans one
 * cell, or a quarter cell with local refinement via `IBlend.detail`. Where a finger gap
 * is narrower still, preserve the opening and report the unresolved sampling floor.
 *
 * @param sketches Every part that the assembly names. A paired part is the left one, and
 *   its reflection is the right one unless a part of its name with `.right` stands beside it.
 * @returns The tree, the plane across which it is its own reflection if it is, the names of the
 *   parts in it, and any findings for joins narrower than their sampling grid.
 */
export function composeHumanSkin(
  assembly: IHumanSkinNode,
  sketches: Readonly<Record<string, IHumanSkinSketch>>,
  measureWidth: ReturnType<typeof prepareHumanJoinWidths> = prepareHumanJoinWidths(sketches),
): {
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
      // Split only the stock. Both pinnae still shield the head from
      // each hollow, even for a displaced or asymmetric ear drawing.
      const stock: IHumanSkinNode = (node.children[0] as IHumanSkinNode.IPair).child;
      const branch: IHumanSkinNode = {
        type: "difference", radius: 0, children: [stock, ...node.children.slice(1)],
      };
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
        places: mirrored ? [HUMAN_SKIN_RIGHT] : [],
      };
    }
    if (node.type === "pair") {
      const measured: IMeasuredWidth = measureWidth(node.radius, "both");
      notes.push(...measured.notes);
      return {
        type: "union",
        radius: measured.effective,
        ...(measured.detail !== undefined && { detail: measured.detail }),
        children: [compose(node.child, "left"), compose(node.child, "right")],
      };
    }
    if (side === "both" && node.children.length === 2 && typeof node.radius !== "number") {
      const split = independentPairChild(node.children[1]!);
      if (split !== null) {
        const leftWidth: IMeasuredWidth = measureWidth(node.radius, "left");
        const rightWidth: IMeasuredWidth = measureWidth(node.radius, "right");
        if (
          leftWidth.effective !== rightWidth.effective ||
          leftWidth.requested !== rightWidth.requested
        ) {
          notes.push(...leftWidth.notes, ...rightWidth.notes);
          const leftNode: AutoMovieGeometryLoftAssembly.INode = {
            type: node.type,
            radius: leftWidth.effective,
            ...(leftWidth.detail !== undefined && { detail: leftWidth.detail }),
            children: [compose(node.children[0]!, "both"), compose(split.left, "left")],
          };
          return {
            type: node.type,
            radius: rightWidth.effective,
            ...(rightWidth.detail !== undefined && { detail: rightWidth.detail }),
            children: [leftNode, compose(split.right, "right")],
          };
        }
        notes.push(...leftWidth.notes);
        for (const note of rightWidth.notes)
          if (!leftWidth.notes.some((left) => left.node === note.node && left.detail === note.detail)) notes.push(note);
        // Refining one drawing cannot turn one paired union or cut into
        // two successive rounds. Keep the finer sampling at equal widths.
        const detail = Math.min(leftWidth.detail ?? Infinity, rightWidth.detail ?? Infinity);
        return {
          ...node,
          radius: leftWidth.effective,
          ...(detail !== Infinity && { detail }),
          children: node.children.map((child) => compose(child, side)),
        };
      }
    }
    const measured: IMeasuredWidth = measureWidth(node.radius, side);
    notes.push(...measured.notes);
    return {
      ...node,
      radius: measured.effective,
      ...(measured.detail !== undefined && { detail: measured.detail }),
      children: node.children.map((child) => compose(child, side)),
    };
  };
  const tree: AutoMovieGeometryLoftAssembly.INode = compose(assembly, "both");
  const mirrorAllowed: boolean =
    !Object.keys(sketches).some((name) => name.endsWith(".right")) &&
    isMirrorSymmetricNode(tree);
  return {
    tree,
    used,
    notes,
    // Emit the symmetry plane only when no `.right` override exists AND every
    // node in the composed tree (including cutters, widths and unpaired leaves)
    // is certified to be its own reflection across x = 0.
    mirror: mirrorAllowed ? HUMAN_SKIN_MIDDLE : undefined,
  };
}

/**
 * Certify that a composed loft tree is invariant under reflection across x = 0 (`HUMAN_SKIN_MIDDLE`),
 * including cutters, blend widths, paired reflections and every unpaired central leaf.
 */
function isMirrorSymmetricNode(node: AutoMovieGeometryLoftAssembly.INode): boolean {
  if (node.type === "part") {
    return (node.places?.length ?? 0) === 0 && isSelfSymmetricSketch(node.sketch);
  }
  if (
    node.type === "union" &&
    node.children.length === 2 &&
    (areReflectedSubtrees(node.children[0]!, node.children[1]!) ||
      areReflectedSubtrees(node.children[1]!, node.children[0]!))
  ) {
    return true;
  }
  return node.children.every(isMirrorSymmetricNode);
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
  const addresses: readonly number[] = resolveSketchPlaces(sketch);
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
