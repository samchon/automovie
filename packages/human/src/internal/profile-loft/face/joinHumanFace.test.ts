import assert from "node:assert/strict";

import { AutoMovieGeometryLoftAssembly, AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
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
import { composeHumanSkin } from "../composeHumanSkin";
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
function withPart(name: string, node: IHumanSkinNode = HUMAN_SKIN_ASSEMBLY): IHumanSkinNode.IBlend | undefined {
  if (typeof node === "string") return undefined;
  const children: readonly IHumanSkinNode[] = node.type === "pair" ? [node.child] : node.children;
  return node.type !== "pair" && children.includes(name) ? node : children.reduce<IHumanSkinNode.IBlend | undefined>((found, child) => found ?? withPart(name, child), undefined);
}

/** Preserve winding and give every cyclic ordering the same first corner. */
function corners(a: number, b: number, c: number): [number, number, number] {
  return a <= b && a <= c ? [a, b, c] : b <= c ? [b, c, a] : [c, a, b];
}

/** Heights in metres, level of the menton in millimetres. */
function region(a: number, b: number, c: number, lowest: number): "below" | "across" | "above" {
  return 1000 * Math.max(a, b, c) < lowest ? "below" : 1000 * Math.min(a, b, c) < lowest ? "across" : "above";
}

test("a face meeting the menton counts whichever corner comes first", (): void => {
  for (const [a, b, c] of [[1, 2, 3], [2, 3, 1], [3, 1, 2]] as const) {
    assert.deepEqual(corners(a, b, c), [1, 2, 3]);
    assert.equal(region(a, b, c, 3000), "across");
    assert.equal(region(a, b, c, 3001), "below");
    assert.equal(region(a, b, c, 1000), "above");
  }
  assert.deepEqual(corners(3, 2, 1), [1, 3, 2]);
});

/**
 * Places at which faces lie turned over: the part and the centimetre forward, up and to the right, those with the most faces first.
 *
 * The normals are those of the surface itself, not of the faces beside a face, which turn over at a sharp edge.
 *
 * @param lowest Height in millimetres under which no face is counted.
 * @returns These places, and the rooms and crumbs that the surface leaves out in `loose`.
 */
function turnedOver(
  node: IHumanSkinNode, sketches: Sketches, lowest: number = 0,
): { readonly sites: readonly (readonly [site: string, count: number])[]; readonly loose: readonly string[]; readonly first: string | undefined; readonly total: number } {
  let total: number = 0;
  let first: string | undefined;
  const { positions, normals, indices, owners, parts, notes, charts } = buildHumanSurface(node, sketches);
  const before = notes.find(({ contract }) => contract === "every face of the skin looks outwards")?.detail ?? "no turns reported";
  // Independently read the signed field on either side of the first
  // inverted triangle. Increasing distance in the winding direction
  // distinguishes a normal disagreement from an inward facing chord.
  function across(centre: AutoMovieVector3Tuple, area: AutoMovieVector3Tuple): string {
    const normal = V.unit(area);
    if (!normal) return "degenerate";
    const { tree, mirror, used } = composeHumanSkin(node, sketches);
    const read = AutoMovieGeometryLoftAssembly.prepareDistance(tree, mirror);
    const step = Math.min(...[...used].map((name) => sketches[name]!.detail)) / 4;
    const values = [-step, 0, step].map((offset) => {
      const [forward, up, right] = V.add(V.scale(centre, 1000), V.scale(normal, offset));
      return read([-right, up, forward]);
    });
    return `signed distances in mm at -${step}, 0, +${step} mm along winding: ${values}`;
  }
  const distances = new Map<string, (point: AutoMovieVector3Tuple) => number>();
  function original(owner: string, [forward, up, right]: AutoMovieVector3Tuple): number {
    // The right sketch is stored as a left ear or lid even when authored
    // separately. Undo the surface's axis change and then its reflection.
    const mirrored = owner.endsWith(".right");
    const key = mirrored && !sketches[owner] ? owner.slice(0, -6) : owner;
    let distance = distances.get(key);
    if (!distance) {
      distance = AutoMovieGeometryLoftAssembly.prepareDistance(sketches[key]!);
      distances.set(key, distance);
    }
    return distance([(mirrored ? 1000 : -1000) * right, 1000 * up, 1000 * forward]);
  }
  const read = (from: Float64Array, id: number): AutoMovieVector3Tuple => [from[3 * id]!, from[3 * id + 1]!, from[3 * id + 2]!];
  const turned: Map<string, number> = new Map();
  for (let i: number = 0; i < indices.length; i += 3) {
    const ids = corners(indices[i]!, indices[i + 1]!, indices[i + 2]!);
    const points = ids.map((id) => read(positions, id));
    const [a, b, c] = points as [AutoMovieVector3Tuple, AutoMovieVector3Tuple, AutoMovieVector3Tuple];
    const area = V.cross(V.sub(b, a), V.sub(c, a));
    if (V.dot(area, V.combine(ids.map((id) => [1, read(normals, id)]))) > 0) continue;
    ++total;
    const band = region(a[1], b[1], c[1], lowest);
    if (band === "below") continue;
    const centre = V.scale(V.add(a, V.add(b, c)), 1 / 3);
    const names = [...new Set(ids.map((id) => parts[owners[id]!]!))].sort();
    const site: string = `${names.join("+")} ${band} ${centre.map((one) => Math.round(100 * one)).join(",")}`;
    first ??= `before retaining the exterior: ${before}. ${across(centre, area)}. ` +
      `face ${i / 3}, twice area ${V.norm(area) * 1e6} mm²: ` + ids.map((id, k) => {
      const normal = read(normals, id);
      const owner = parts[owners[id]!]!;
      return `${id} ${owner} chart(${charts[2 * id]},${charts[2 * id + 1]}) ` +
        `original distances in mm ${names.map((name) => `${name} ${original(name, points[k]!)}`).join(", ")} ` +
        `${points[k]!.map((one) => (1000 * one).toFixed(3)).join()} faces ${normal.map((one) => one.toFixed(3)).join()} dot ${V.dot(area, normal) * 1e6}`;
    }).join("; ");
    turned.set(site, (turned.get(site) ?? 0) + 1);
  }
  return {
    sites: [...turned].sort(([, a], [, b]) => b - a), first: first ?? `none above the cutoff, before retaining the exterior: ${before}`, total,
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
  const joined = withPart("lips")!;
  const lips = { ...joined, children: ["head", "lips"] };
  const sac = sketchHumanOralLining(mouth, HUMAN_SKIN_ACCURACY);
  const found: string[] = [joined, lips].flatMap((base) => [["lipSlit", "mouth.sac"], ["lipSlit"]].flatMap((cuts): string[] => {
    const { sites, first, total, loose } = turnedOver(
      { ...cutBy("globe")!, children: [base, ...cuts] },
      { ...sketches, "mouth.sac": sac },
      // The end of the head lies in the trunk, which is not joined here.
      face.landmarks.menton[1],
    );
    return !sites.length && !loose.length ? [] : [`${base === lips ? "lips" : "lips and lids"} ${cuts.join()} (${total} including neck): ` +
      `${sites.map(([site, count]) => `${site} x${count}`).join("; ")}, one of them ${first}, loose ${loose.join("; ")}`];
  }));
  assert.deepEqual(found, []);
});

// The skin is read before the lips are sealed. A sealed slit has two walls on one line, and no normal of the surface there.
test.each(PEOPLE)("the joined head of %s is one skin, and no face of it lies turned over", (_name: string, params: IAutoMovieHumanParameters): void => {
  // The head without the trunk, in which its end lies, and the lining of the mouth.
  const whole: IHumanSkinNode.IBlend = cutBy("globe")!;
  const { sketches, landmarks: { menton } } = draw(params);
  const { sites, loose, first, total } = turnedOver({ ...whole, children: [cutBy("nostril")!, ...whole.children.slice(1, 3)] }, sketches, menton[1]);
  assert.ok(!loose.length && !sites.length, `Loose: ${loose.join("; ")}. Turned: ${total} including neck, ${sites.reduce((sum, [, count]) => sum + count, 0)}: ${sites.slice(0, 30).map(([site, count]) => `${site} x${count}`).join("; ")}\none of them: ${first}`);
});
