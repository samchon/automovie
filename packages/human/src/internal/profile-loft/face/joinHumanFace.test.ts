import assert from "node:assert/strict";

import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieHumanParameters } from "@automovie/interface";
import { test } from "vitest";

import { F1_PARAMETERS } from "../../../executable/F1_PARAMETERS";
import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { humanHeadAnatomyResolve } from "../../head/head-anatomy/humanHeadAnatomyResolve";
import { HUMAN_SKIN_ACCURACY } from "../../skin-rig/HUMAN_SKIN_ACCURACY";
import { registerHumanSkinFace } from "../../skin-rig/registerHumanSkinFace";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import { layHumanTestNeck } from "../../test/skin-rig/layHumanTestNeck";
import { HUMAN_SKIN_ASSEMBLY } from "../HUMAN_SKIN_ASSEMBLY";
import type { IHumanSkinNode } from "../IHumanSkinNode";
import { buildHumanSurface } from "../buildHumanSurface";
import { drawHumanFace } from "./drawHumanFace";
import { sketchHumanOralLining } from "./sketchHumanOralLining";

type Sketches = ReturnType<typeof drawHumanFace>["sketches"];

const PEOPLE: readonly (readonly [name: string, params: IAutoMovieHumanParameters])[] = [
  ...(["averageWoman", "averageMan", "largeMan"] as const).map((name) => [name, HUMAN_TEST_PEOPLE[name].params] as const),
  ["a woman with a broad head", F1_PARAMETERS],
];

function draw(params: IAutoMovieHumanParameters): ReturnType<typeof drawHumanFace> {
  const measures: ReturnType<typeof humanBodyAnatomyResolve> = humanBodyAnatomyResolve(params);
  const joints: ReturnType<typeof humanCanonicalJointsOf> = humanCanonicalJointsOf(params);
  const identity: ReturnType<typeof humanHeadAnatomyResolve> = humanHeadAnatomyResolve(params, measures);
  return drawHumanFace(joints, measures, identity, layHumanTestNeck(joints, measures, identity), []);
}

/** The node of the whole skin that takes a pair of the named parts away. */
function cutBy(name: string, node: IHumanSkinNode = HUMAN_SKIN_ASSEMBLY): IHumanSkinNode.IBlend | undefined {
  if (typeof node === "string") return undefined;
  const children: readonly IHumanSkinNode[] = node.type === "pair" ? [node.child] : node.children;
  if (node.type === "difference" && children.slice(1).some((child) => typeof child !== "string" && child.type === "pair" && child.child === name)) return node;
  return children.reduce<IHumanSkinNode.IBlend | undefined>((found, child) => found ?? cutBy(name, child), undefined);
}

/** The node of the whole skin that joins the named part. */
function withPart(name: string, node: IHumanSkinNode = HUMAN_SKIN_ASSEMBLY): IHumanSkinNode | undefined {
  if (typeof node === "string") return undefined;
  const children: readonly IHumanSkinNode[] = node.type === "pair" ? [node.child] : node.children;
  return children.includes(name) ? node : children.reduce<IHumanSkinNode | undefined>((found, child) => found ?? withPart(name, child), undefined);
}

/**
 * Places at which faces lie turned over:the part and the centimetre forward, up and to the right, those with the most faces first.
 *
 * The normals are those of the surface itself, not of the faces beside a face, which turn over at a sharp edge.
 *
 * @param lowest Height in millimetres under which no face is counted.
 * @returns These places, and the rooms and crumbs that the surface leaves out in `loose`.
 */
function turnedOver(
  node: IHumanSkinNode, sketches: Sketches, lowest: number = 0,
): { readonly sites: readonly (readonly [site: string, count: number])[]; readonly loose: readonly string[]; readonly first?: string } {
  let first: string | undefined;
  const { positions, normals, indices, owners, parts, notes } = buildHumanSurface(node, sketches);
  const read = (from: Float64Array, id: number): AutoMovieVector3Tuple => [from[3 * id]!, from[3 * id + 1]!, from[3 * id + 2]!];
  const turned: Map<string, number> = new Map();
  for (let i: number = 0; i < indices.length; i += 3) {
    const ids: number[] = [indices[i]!, indices[i + 1]!, indices[i + 2]!];
    const [a, b, c]: AutoMovieVector3Tuple[] = ids.map((id) => read(positions, id));
    if (1000 * a![1] < lowest || V.dot(V.cross(V.sub(b!, a!), V.sub(c!, a!)), V.combine(ids.map((id) => [1, read(normals, id)]))) > 0) continue;
    const site: string = `${parts[owners[ids[0]!]!]} ${a!.map((one) => Math.round(100 * one)).join(",")}`;
    // The places in millimetres and the normals of the first face there.
    first ??=ids.map((id, k) => `${[a!, b!, c!][k]!.map((one) => (1000 * one).toFixed(3)).join()} faces ${read(normals, id).map((one) => one.toFixed(3)).join()}`).join("; ");
    turned.set(site, (turned.get(site) ?? 0) + 1);
  }
  return {
    sites: [...turned].sort(([, a], [, b]) => b - a), first,
    loose: notes.filter(({ contract }) => contract === "one piece of skin").map(({ node: part, detail }) => `${part}: ${detail}`),
  };
}

test("no face at the corners of the opened mouth of averageWoman lies turned over", (): void => {
  const { params } = HUMAN_TEST_PEOPLE.averageWoman;
  const measures: ReturnType<typeof humanBodyAnatomyResolve> = humanBodyAnatomyResolve(params);
  const joints: ReturnType<typeof humanCanonicalJointsOf> = humanCanonicalJointsOf(params);
  const identity: ReturnType<typeof humanHeadAnatomyResolve> = humanHeadAnatomyResolve(params, measures);
  const { sketches, ...face } = drawHumanFace(joints, measures, identity, layHumanTestNeck(joints, measures, identity), []);
  const { mouth } = registerHumanSkinFace(face, joints, measures.sex, HUMAN_SKIN_ACCURACY, identity.face.mouth.dentition);
  const found: string[] = [["lipSlit", "mouth.sac"], ["lipSlit"]].flatMap((cuts): string[] => {
    const { sites, first } = turnedOver(
      { ...cutBy("globe")!, children: [withPart("lips")!, ...cuts] },
      { ...sketches, "mouth.sac": sketchHumanOralLining(mouth, HUMAN_SKIN_ACCURACY) },
      // The end of the head lies in the trunk, which is not joined here.
      face.landmarks.menton[1],
    );
    return sites.length === 0 ? [] : [`${cuts.join()}: ${sites.map(([site, count]) => `${site} x${count}`).join("; ")}, one of them ${first}`];
  });
  assert.deepEqual(found, []);
});

// The skin is read before the lips are sealed. A sealed slit has two walls on one line, and no normal of the surface there.
test.each(PEOPLE)("the joined head of %s is one skin, and no face of it lies turned over", (_name: string, params: IAutoMovieHumanParameters): void => {
  // The head without the trunk, in which its end lies, and the lining of the mouth.
  const whole: IHumanSkinNode.IBlend = cutBy("globe")!;
  const { sketches, landmarks: { menton } } = draw(params);
  const { sites, loose, first } = turnedOver({ ...whole, children: [cutBy("nostril")!, ...whole.children.slice(1, 3)] }, sketches, menton[1]);
  assert.deepEqual(loose, []);
  assert.equal(sites.length, 0, `${sites.reduce((sum, [, count]) => sum + count, 0)}: ${sites.slice(0, 30).map(([site, count]) => `${site} x${count}`).join("; ")}\none of them: ${first}`);
});
