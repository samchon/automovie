import assert from "node:assert/strict";

import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import { test } from "vitest";

import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { humanHeadAnatomyResolve } from "../../head/head-anatomy/humanHeadAnatomyResolve";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import { HUMAN_SKIN_ASSEMBLY } from "../HUMAN_SKIN_ASSEMBLY";
import type { IHumanSkinNode } from "../IHumanSkinNode";
import { buildHumanSurface } from "../buildHumanSurface";
import { layHumanTrunk } from "../limb/layHumanTrunk";
import { drawHumanFace } from "./drawHumanFace";

type Name = "averageWoman" | "averageMan" | "largeMan";
type Sketches = ReturnType<typeof drawHumanFace>["sketches"];

function sketch(name: Name): Sketches {
  const { params } = HUMAN_TEST_PEOPLE[name];
  const measures: ReturnType<typeof humanBodyAnatomyResolve> = humanBodyAnatomyResolve(params);
  const joints: ReturnType<typeof humanCanonicalJointsOf> = humanCanonicalJointsOf(params);
  return drawHumanFace(joints, measures, humanHeadAnatomyResolve(params, measures), layHumanTrunk(joints, measures).neck, []).sketches;
}

/** The node of the whole skin that takes a pair of the named parts away. */
function cutBy(name: string, node: IHumanSkinNode = HUMAN_SKIN_ASSEMBLY): IHumanSkinNode.IBlend | undefined {
  if (typeof node === "string") return undefined;
  const children: readonly IHumanSkinNode[] = node.type === "pair" ? [node.child] : node.children;
  if (node.type === "difference" && children.slice(1).some((child) => typeof child !== "string" && child.type === "pair" && child.child === name)) return node;
  return children.reduce<IHumanSkinNode.IBlend | undefined>((found, child) => found ?? cutBy(name, child), undefined);
}

/**
 * Places at which faces lie turned over: the part and the centimetre forward, up and to the right, those with the most faces first.
 *
 * The normals are those of the surface itself, not of the faces beside a face, which turn over at a sharp edge.
 */
function turnedOver(node: IHumanSkinNode, sketches: Sketches): { readonly sites: readonly (readonly [site: string, count: number])[]; readonly first?: string } {
  let first: string | undefined;
  const { positions, normals, indices, owners, parts } = buildHumanSurface(node, sketches);
  const read = (from: Float64Array, id: number): AutoMovieVector3Tuple => [from[3 * id]!, from[3 * id + 1]!, from[3 * id + 2]!];
  const turned: Map<string, number> = new Map();
  for (let i: number = 0; i < indices.length; i += 3) {
    const ids: number[] = [indices[i]!, indices[i + 1]!, indices[i + 2]!];
    const [a, b, c]: AutoMovieVector3Tuple[] = ids.map((id) => read(positions, id));
    if (V.dot(V.cross(V.sub(b!, a!), V.sub(c!, a!)), V.combine(ids.map((id) => [1, read(normals, id)]))) > 0) continue;
    const site: string = `${parts[owners[ids[0]!]!]} ${a!.map((one) => Math.round(100 * one)).join(",")}`;
    // The places in millimetres and the normals of the first face there.
    first ??=ids.map((id, k) => `${[a!, b!, c!][k]!.map((one) => (1000 * one).toFixed(3)).join()} faces ${read(normals, id).map((one) => one.toFixed(3)).join()}`).join("; ");
    turned.set(site, (turned.get(site) ?? 0) + 1);
  }
  return { sites: [...turned].sort(([, a], [, b]) => b - a), first };
}

// The skin is read before the lips are sealed. A sealed slit has two walls on one line, and no normal of the surface there.
test.each(["averageWoman", "averageMan", "largeMan"] as const)("no face of the joined head of %s lies turned over", (name: Name): void => {
  // The head without the trunk and the lining of the mouth.
  const whole: IHumanSkinNode.IBlend = cutBy("globe")!;
  const { sites, first } = turnedOver({ ...whole, children: [cutBy("nostril")!, ...whole.children.slice(1, 3)] }, sketch(name));
  assert.equal(sites.length, 0, `${sites.reduce((sum, [, count]) => sum + count, 0)}: ${sites.slice(0, 30).map(([site, count]) => `${site} x${count}`).join("; ")}\none of them: ${first}`);
});
