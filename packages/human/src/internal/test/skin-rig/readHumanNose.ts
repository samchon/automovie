import assert from "node:assert/strict";

import { AutoMovieGeometryLoftAssembly, AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { HUMAN_SKIN_ASSEMBLY } from "../../profile-loft/HUMAN_SKIN_ASSEMBLY";
import type { IHumanSkinNode } from "../../profile-loft/IHumanSkinNode";
import type { IHumanSkinSketch } from "../../profile-loft/IHumanSkinSketch";
import { composeHumanSkin } from "../../profile-loft/composeHumanSkin";
import { drawHumanLids } from "../../profile-loft/face/drawHumanLids";
import { drawHumanLips } from "../../profile-loft/face/drawHumanLips";
import { drawHumanNose } from "../../profile-loft/face/drawHumanNose";
import { drawHumanNostril } from "../../profile-loft/face/drawHumanNostril";
import type { layHumanFace } from "../../profile-loft/face/layHumanFace";

type IDistance = (point: AutoMovieVector3Tuple) => number;

/** The join or cut that includes both sides of this part. */
function parent(name: string, node: IHumanSkinNode = HUMAN_SKIN_ASSEMBLY): IHumanSkinNode.IBlend | undefined {
  if (typeof node === "string") return undefined;
  if (node.type === "pair") return parent(name, node.child);
  if (node.children.some((child) => typeof child !== "string" && child.type === "pair" && child.child === name)) return node;
  for (const child of node.children) {
    const found: IHumanSkinNode.IBlend | undefined = parent(name, child);
    if (found) return found;
  }
  return undefined;
}

/**
 * Read the nose on its face in millimetres. Keep the production order,
 * radii and plane of reflection. Omit only the remote joins of the ears
 * between the wing and the cut. Each query is prepared on first use.
 *
 * @returns The joined surface before and after cutting both nostrils,
 *   the bare ridge for locating its junction with the cheek, and the
 *   outermost crossing at shares of the length ahead and above the base.
 */
export function readHumanNose({ head, lids, mouth }: ReturnType<typeof layHumanFace>, drawn: IHumanSkinSketch): {
  readonly node: IHumanSkinNode.IBlend;
  readonly sketches: Readonly<Record<string, IHumanSkinSketch>>;
  readonly body: IDistance;
  readonly cut: IDistance;
  readonly ridge: IDistance;
  readonly side: (ahead: number, over: number) => number;
  /** The same head and lips joined to both lids, before the nasal joins. */
  readonly cheek: IDistance;
  /** A single unblended original sketch, in the same frame as the join. */
  readonly original: (name: "head" | "lids") => IDistance;
  readonly describe: (point: AutoMovieVector3Tuple) => string;
} {
  const { nose } = head;
  const [left, right] = lids;
  const node = parent("noseWing")!;
  const opening = parent("nostril")!;
  assert.equal(node.type, "union");
  assert.equal(opening.type, "difference");
  const sketches = {
    head: drawn,
    lids: { ...drawHumanLids(head, left), half: left.half[0] },
    ...(right && { "lids.right": { ...drawHumanLids(head, right), half: right.half[0] } }),
    lips: drawHumanLips(head, mouth), ...drawHumanNose(nose),
    nostril: { ...drawHumanNostril(nose), half: nose.half },
  };
  function prepare(part: IHumanSkinNode): IDistance {
    const { tree, mirror } = composeHumanSkin(part, sketches);
    return AutoMovieGeometryLoftAssembly.prepareDistance(tree, mirror);
  }
  let joined: IDistance | undefined;
  let opened: IDistance | undefined;
  let ridge: IDistance | undefined;
  let leaves: readonly (readonly [string, IDistance])[] | undefined;
  let stages: readonly (readonly [string, IDistance])[] | undefined;
  const body: IDistance = (point) => (joined ??= prepare(node))(point);
  const cut: IDistance = (point) => (opened ??= prepare({ ...opening, children: [node, ...opening.children.slice(1)] }))(point);
  const bridge: IDistance = (point) => (ridge ??= AutoMovieGeometryLoftAssembly.prepareDistance(sketches.nose))(point);
  // Follow the first operand back to the cheek. Each prefix retains the
  // production widths and both sides of the face, including separate lids.
  function joins(part: IHumanSkinNode): [string, IDistance][] {
    if (typeof part === "string" || part.type !== "union") return [];
    const previous = joins(part.children[0]!);
    const { tree, mirror, used } = composeHumanSkin(part, sketches);
    assert.ok(tree.type === "union");
    return [...previous, [[...used].join("+") + ` (width ${tree.radius} mm)`, AutoMovieGeometryLoftAssembly.prepareDistance(tree, mirror)]];
  }
  function originals(): NonNullable<typeof leaves> {
    return leaves ??= Object.entries(sketches).filter(([key]) => key !== "nostril").map(([key, sketch]) =>
      [key, key === "nose" ? bridge : AutoMovieGeometryLoftAssembly.prepareDistance(sketch)] as const);
  }
  function prefixes(): NonNullable<typeof stages> {
    return stages ??= joins(node.children[0]!);
  }
  let cheek: IDistance | undefined;
  return {
    node, sketches, body, cut,
    cheek: (point) => {
      if (!cheek) {
        const before = prefixes().find(([key]) => key.includes("lids") && !key.includes("nose"));
        assert.ok(before, "Expected the joined cheek before the nasal ridge");
        cheek = before[1];
      }
      return cheek(point);
    },
    original: (name) => originals().find(([key]) => key === name)![1],
    ridge: bridge,
    // Only a failed observation needs the individual parts. A positive
    // distance to every part at a joined crossing measures blend growth.
    describe: (point) => {
      const parts = originals();
      const joinsSoFar = prefixes();
      return `at ${point} mm, before cutting ${body(point)}, after cutting ${cut(point)}, ` +
        `joins ${joinsSoFar.map(([key, read]) => `${key} ${read(point)}`).join(", ")}, ` +
        `original parts ${parts.map(([key, read]) => `${key} ${read(point)}`).join(", ")}`;
    },
    side: (ahead, over) => {
      const at = (x: number): number => body(nose.place(x, ahead * nose.long, -over * nose.long));
      // A ray through the cheek can begin inside the head. Walk out of
      // it before looking back for the first crossing at 0.25 mm steps.
      let x: number = nose.half + 4;
      while (x < head.tragion[0] * 2 && at(x) <= 0) x += 1;
      assert.ok(at(x) > 0, `No exterior at ${ahead}, ${over}`);
      // Bracket a change of sign. A tangency alone does not cross the skin.
      let outside: number = x;
      while (x > 0) {
        const next: number = Math.max(0, x - 0.25);
        const distance: number = at(next);
        if (distance < 0) return AutoMovieGeometryMath.bracketedRoot(at, next, outside, 0.01);
        if (distance > 0) outside = next;
        x = next;
      }
      throw new Error(`No nose at ${ahead}, ${over}`);
    },
  };
}
