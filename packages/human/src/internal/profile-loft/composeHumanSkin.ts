import { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";
import type { IAutoMovieConstructionDiagnostic } from "@automovie/interface";

import type { IHumanSkinNode } from "./IHumanSkinNode";
import type { IHumanSkinSketch } from "./IHumanSkinSketch";
import { HUMAN_TRUNK_FORM } from "./limb/HUMAN_TRUNK_FORM";
import { measureHumanFingerGap } from "./measureHumanFingerGap";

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
 * Minimum local blend cell share supported by `AutoMovieGeometryLoftAssembly.IBlend.detail`
 * (`COARSE.parting = 1/4`). Transitions down to this fraction of the part's sampling cell size
 * are resolved locally along the active blend boundary without widening the physical join.
 */
const MIN_LOCAL_BLEND_SHARE: number = 1 / 4;

type Side = "left" | "right" | "both";

interface IMeasuredWidth {
  readonly requested: number;
  readonly effective: number;
  readonly detail: number | undefined;
  readonly notes: readonly IAutoMovieConstructionDiagnostic[];
}

/**
 * Set the sketches of one person into the tree of their joins, with every width in millimetres.
 *
 * Each unilateral join measures only its own side so a narrower right part cannot shift the
 * physical left surface. When a central join meets an independent zero-radius pair whose sides
 * have different breadths, it splits into left and right joins with each side's own width while
 * keeping genuinely bilateral pair joins coupled. When a join's requested physical width is narrower
 * than a part's sampling cell size, transitions down to one quarter of a cell are resolved locally
 * via `IBlend.detail` without widening; narrower requests stay clamped to that local refinement floor
 * and emit an explicit finding.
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
      return { requested: radius, effective: radius, detail: undefined, notes: [] };
    const gap = (rightHand: boolean): number => measureHumanFingerGap(
      radius.of.map((name) => find(rightHand && sketches[right(name)] ? right(name) : name)),
    );
    const limit = !radius.fingerWebs ? Infinity
      : side === "both" ? Math.min(gap(false), gap(true)) : gap(side === "right");
    let requested: number = Infinity;
    let effective: number = Infinity;
    let localDetail: number | undefined;
    let clampedBy: {
      readonly node: string;
      readonly requested: number;
      readonly detail: number;
      readonly floor: number;
    } | null = null;
    for (const base of radius.of)
      for (const name of sideNames(base, side)) {
        const { half, detail } = find(name);
        if (half === undefined)
          throw new RangeError(`A join is measured by a part without a breadth: ${name}`);
        const width = radius.share * half;
        const physical: number = Math.min(width, limit);
        if (physical < requested) requested = physical;
        // Conservative local blend refinement resolves transitions down to 1/4 of the part's
        // sampling cell size; narrower requests stay clamped to that local floor and emit a finding.
        const floor: number = MIN_LOCAL_BLEND_SHARE * detail;
        const widened: number = width > 0 ? Math.max(floor, physical) : 0;
        if (widened < effective) {
          effective = widened;
          localDetail = width > 0 && widened < detail ? widened : undefined;
          clampedBy = width > 0 && floor > physical
            ? { node: name, requested: physical, detail, floor }
            : null;
        }
      }
    const widthNotes: IAutoMovieConstructionDiagnostic[] = clampedBy
      ? [{
          node: clampedBy.node,
          contract: "each join is resolved by the sampling grid",
          detail: `The requested join width of ${clampedBy.requested.toFixed(4)} mm is narrower than the ${clampedBy.floor.toFixed(4)} mm local refinement floor (1/4 of ${clampedBy.detail.toFixed(4)} mm cell size of ${clampedBy.node}); widened to ${clampedBy.floor.toFixed(4)} mm to avoid aliasing.`,
        }]
      : [];
    return { requested, effective, detail: localDetail, notes: widthNotes };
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
          leftWidth.requested !== rightWidth.requested ||
          leftWidth.detail !== rightWidth.detail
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
        return {
          ...node,
          radius: leftWidth.effective,
          ...(leftWidth.detail !== undefined && { detail: leftWidth.detail }),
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
    mirror: mirrorAllowed ? MIDDLE : undefined,
  };
}

/** Coordinate tolerance in millimetres for certifying a sketch's exact reflection across x = 0. */
const MIRROR_TOLERANCE: number = 1e-6;

/**
 * Certify that a composed loft tree is invariant under reflection across x = 0 (`MIDDLE`),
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

/** Check whether `right` is the exact `RIGHT`-reflected twin of `left` with identical sketches and widths. */
function areReflectedSubtrees(
  left: AutoMovieGeometryLoftAssembly.INode,
  right: AutoMovieGeometryLoftAssembly.INode,
): boolean {
  if (left.type !== right.type) return false;
  if (left.type === "part" && right.type === "part") {
    return (
      left.sketch === right.sketch &&
      (left.places?.length ?? 0) === 0 &&
      right.places?.length === 1 &&
      right.places[0] === RIGHT
    );
  }
  if (left.type !== "part" && right.type !== "part") {
    return (
      left.radius === right.radius &&
      left.detail === right.detail &&
      left.children.length === right.children.length &&
      left.children.every((child, i) => areReflectedSubtrees(child, right.children[i]!))
    );
  }
  return false;
}

/**
 * Certify that an unpaired sketch is its own reflection across x = 0, including
 * its points, sharp `corners`, and axial `turns`.
 *
 * Accepts both (a) ring-symmetric lofts (start/end on x = 0 with a consistent involutive
 * point reflection across every ring, preserving `corners` and `turns`) and (b) row-mirrored
 * sweeps (such as lips/lipSlit where `start = reflect(end)`, `rows[r] = reflect(rows[n - 1 - r])`,
 * and `turns` match across mirrored rows).
 */
function isSelfSymmetricSketch(sketch: AutoMovieGeometryLoftAssembly.ISketch): boolean {
  const { start, end, rows, corners, turns } = sketch;
  if (rows.length === 0) return false;
  const pointReflected = (
    a: readonly [number, number, number],
    b: readonly [number, number, number],
  ): boolean =>
    Math.abs(a[0] + b[0]) <= MIRROR_TOLERANCE &&
    Math.abs(a[1] - b[1]) <= MIRROR_TOLERANCE &&
    Math.abs(a[2] - b[2]) <= MIRROR_TOLERANCE;

  // Case A: each ring is individually symmetric across x = 0 via one consistent involution.
  const tipsOnMidplane: boolean =
    (start === undefined || Math.abs(start[0]) <= MIRROR_TOLERANCE) &&
    (end === undefined || Math.abs(end[0]) <= MIRROR_TOLERANCE);
  if (tipsOnMidplane) {
    const firstRow = rows[0]!;
    const m: number = firstRow.length;
    const mirrorOf: Int32Array = new Int32Array(m).fill(-1);
    let ringInvolutionOk: boolean = m > 0;
    for (let i: number = 0; i < m && ringInvolutionOk; ++i) {
      let partner: number = -1;
      for (let j: number = 0; j < m; ++j) {
        if (pointReflected(firstRow[i]!, firstRow[j]!)) {
          partner = j;
          break;
        }
      }
      if (partner < 0) ringInvolutionOk = false;
      else mirrorOf[i] = partner;
    }
    if (ringInvolutionOk) {
      for (let i: number = 0; i < m; ++i) {
        if (mirrorOf[mirrorOf[i]!] !== i) {
          ringInvolutionOk = false;
          break;
        }
      }
    }
    for (let r: number = 1; r < rows.length && ringInvolutionOk; ++r) {
      const row = rows[r]!;
      if (row.length !== m) {
        ringInvolutionOk = false;
        break;
      }
      for (let i: number = 0; i < m; ++i) {
        if (!pointReflected(row[i]!, row[mirrorOf[i]!]!)) {
          ringInvolutionOk = false;
          break;
        }
      }
    }
    if (ringInvolutionOk && corners !== undefined && corners.length > 0) {
      const cornerSet: Set<number> = new Set(corners);
      for (const c of corners) {
        const mc: number | undefined = mirrorOf[c];
        if (mc === undefined || !cornerSet.has(mc)) {
          ringInvolutionOk = false;
          break;
        }
      }
    }
    if (ringInvolutionOk && turns !== undefined && turns.length > 0) {
      const rowTurns: Map<number, Set<number>> = new Map();
      for (const turn of turns) {
        let set: Set<number> | undefined = rowTurns.get(turn.row);
        if (set === undefined) {
          set = new Set();
          rowTurns.set(turn.row, set);
        }
        for (const p of turn.points) set.add(p);
      }
      for (const pts of rowTurns.values()) {
        for (const p of pts) {
          const mp: number | undefined = mirrorOf[p];
          if (mp === undefined || !pts.has(mp)) {
            ringInvolutionOk = false;
            break;
          }
        }
        if (!ringInvolutionOk) break;
      }
    }
    if (ringInvolutionOk) return true;
  }

  // Case B: rows sweep across x = 0 so row r reflects onto row n - 1 - r and start reflects onto end.
  const tipsMirrored: boolean =
    (start === undefined && end === undefined) ||
    (start !== undefined && end !== undefined && pointReflected(start, end));
  if (!tipsMirrored) return false;
  for (let r: number = 0; r <= Math.floor((rows.length - 1) / 2); ++r) {
    const aRow = rows[r]!;
    const bRow = rows[rows.length - 1 - r]!;
    if (aRow.length !== bRow.length) return false;
    for (let i: number = 0; i < aRow.length; ++i) {
      if (!pointReflected(aRow[i]!, bRow[i]!)) return false;
    }
  }
  if (turns !== undefined && turns.length > 0) {
    const rowTurns: Map<number, Set<number>> = new Map();
    for (const turn of turns) {
      let set: Set<number> | undefined = rowTurns.get(turn.row);
      if (set === undefined) {
        set = new Set();
        rowTurns.set(turn.row, set);
      }
      for (const p of turn.points) set.add(p);
    }
    for (const [r, pts] of rowTurns.entries()) {
      const mirroredPts: Set<number> | undefined = rowTurns.get(rows.length - 1 - r);
      if (mirroredPts === undefined) return false;
      for (const p of pts) {
        if (!mirroredPts.has(p)) return false;
      }
    }
  }
  return true;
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
