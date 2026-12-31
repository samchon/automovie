/**
 * Print how deep the roots of the toes lie in the foot, and how many faces turn over where they join it.
 *
 * Run
 * `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/source.ts src/internal/test/skin-rig/tellHumanToes.ts averageWoman 0.1 0.6 1.2`
 * from packages/human. The numbers are depths of the roots, as shares of the radius of each toe. Without one the
 * forms stand as they are.
 */
import { AutoMovieGeometryLoftAssembly, AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { HUMAN_SKIN_ASSEMBLY } from "../../profile-loft/HUMAN_SKIN_ASSEMBLY";
import type { IHumanSkinNode } from "../../profile-loft/IHumanSkinNode";
import type { IHumanSkinSketch } from "../../profile-loft/IHumanSkinSketch";
import { buildHumanSurface } from "../../profile-loft/buildHumanSurface";
import { HUMAN_TOE_FORMS } from "../../profile-loft/limb/HUMAN_TOE_FORMS";
import type { IHumanDigitForm } from "../../profile-loft/limb/IHumanDigitForm";
import { sketchHumanFoot } from "../../profile-loft/limb/sketchHumanFoot";
import { HUMAN_TEST_PEOPLE } from "../people/HUMAN_TEST_PEOPLE";

/** The part of the assembly that joins the toes, without the leg. */
function footOf(node: IHumanSkinNode): IHumanSkinNode | null {
  if (typeof node === "string") return null;
  const children: readonly IHumanSkinNode[] = node.type === "pair" ? [node.child] : node.children;
  if (node.type !== "pair" && children.some((child) => typeof child !== "string" && child.type === "union" && child.children.includes("foot")))
    return { ...node, children: ["foot", ...children.slice(1)] };
  return children.reduce<IHumanSkinNode | null>((found, child) => found ?? footOf(child), null);
}

function tell(name: keyof typeof HUMAN_TEST_PEOPLE, depth: number | undefined): void {
  const { params } = HUMAN_TEST_PEOPLE[name];
  const body = humanBodyAnatomyResolve(params);
  const toes: Record<string, IHumanDigitForm> = Object.fromEntries(Object.entries(HUMAN_TOE_FORMS).map(([toe, form]) =>
    [toe, depth === undefined ? form : { ...form, skin: { ...form.skin, reach: { ...form.skin.reach, depth } } }]));
  const { parts }: { readonly parts: Readonly<Record<string, IHumanSkinSketch>> } = sketchHumanFoot(
    humanCanonicalJointsOf(params), body, { girdle: body.ankleCircumference / (2 * Math.PI) }, [], { toes },
  );
  const within: (point: AutoMovieVector3Tuple) => number = AutoMovieGeometryLoftAssembly.prepareDistance(parts.foot!);
  const smallest: number = Math.min(...Object.keys(toes).map((toe) => parts[toe]!.half!));
  const { positions, normals, indices, owners, parts: names, notes } = buildHumanSurface(footOf(HUMAN_SKIN_ASSEMBLY)!, parts);
  const read = (from: Float64Array, id: number): AutoMovieVector3Tuple => [from[3 * id]!, from[3 * id + 1]!, from[3 * id + 2]!];
  const turned: Map<string, AutoMovieVector3Tuple[]> = new Map();
  for (let i: number = 0; i < indices.length; i += 3) {
    const ids: number[] = [indices[i]!, indices[i + 1]!, indices[i + 2]!];
    const [a, b, c]: AutoMovieVector3Tuple[] = ids.map((id) => read(positions, id));
    if (AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.cross(AutoMovieGeometrySolidVector.sub(b!, a!), AutoMovieGeometrySolidVector.sub(c!, a!)), AutoMovieGeometrySolidVector.combine(ids.map((id) => [1, read(normals, id)]))) > 0) continue;
    const owner: string = names[owners[ids[0]!]!]!;
    turned.set(owner, [...turned.get(owner) ?? [], a!]);
  }
  console.log([
    `${name}, depth ${depth ?? "of the form"}: ${indices.length / 3} faces, ${[...turned.values()].flat().length} turned; the join is ${(1.1377 * smallest).toFixed(1)} wide`,
    ...notes.map(({ detail }) => `  ${detail}`),
    ...Object.keys(toes).map((toe) => {
      const ring: number[] = parts[toe]!.rows[0]!.map(within);
      return `  ${toe}: radius ${parts[toe]!.half!.toFixed(1)}, root ring ${Math.min(...ring).toFixed(1)} to ${Math.max(...ring).toFixed(1)} from the skin of the foot`;
    }),
    ...[...turned].map(([owner, at]) =>
      `  turned on ${owner}: ${at.length}, ${at.slice(0, 5).map((point) => point.map((one) => (1000 * one).toFixed(1)).join(" ")).join(" | ")}`),
  ].join("\n"));
}

const [person, ...depths] = process.argv.slice(2);
for (const depth of depths.length ? depths.map(Number) : [undefined]) tell(person as keyof typeof HUMAN_TEST_PEOPLE, depth);
