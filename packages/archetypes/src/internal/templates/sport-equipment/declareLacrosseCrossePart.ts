import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartPort } from "@automovie/interface";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeBar } from "../../../primitives/shapes/AutoMovieArchetypeBar";
import { AutoMovieArchetypeHoop } from "../../../primitives/shapes/AutoMovieArchetypeHoop";
import { AutoMovieArchetypeBlock } from "../../../primitives/shapes/AutoMovieArchetypeBlock";
type M = IAutoMovieModelDeclaration.IExpression<string>;
/** Declare a lacrosse crosse as shaft, rim hoop and mesh pocket. */
export function declareLacrosseCrossePart(input: { readonly length?: M; readonly head?: M; readonly width?: M; readonly depth?: M; readonly rim?: M; readonly pocketDepth?: M; readonly massKg?: M; readonly colors?: Readonly<Partial<Record<"mesh" | "shaft" | "rim", string>>> } = {}): IAutoMoviePartAssembly {
  const length = input.length ?? 1.05, head = input.head ?? 0.25, width = input.width ?? 0.2, depth = input.depth ?? 0.025, rim = input.rim ?? 0.01, pocketDepth = input.pocketDepth ?? 0.08, massKg = input.massKg ?? 0.28;
  const colors = { mesh: "#aeb2b0", shaft: "#28323d", rim: "#d2d2cb", ...input.colors };
  const shaft = AutoMovieArchetypeBar.straight({ matter: { material: "composite", color: colors.shaft, weight: { type: "allocated" } }, length: AutoMovieArchetypeMeasure.difference(length, head), radius: AutoMovieArchetypeMeasure.product([0.5, depth]) });
  const headHoop = AutoMovieArchetypeHoop.whole({ matter: { material: "composite", color: colors.rim, weight: { type: "allocated" } }, radius: AutoMovieArchetypeMeasure.product([0.5, width]), tube: rim });
  const mesh = AutoMovieArchetypeBlock.part({ matter: { material: "fabric", color: colors.mesh, weight: { type: "allocated" } }, width, height: AutoMovieArchetypeMeasure.product([0.5, head]), depth: pocketDepth });
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const shaftAt = AutoMovieArchetypeLocalFrame.turns([0, head, 0], []);
  const headAt = AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.product([0.5, head]), 0], []);
  const meshAt = AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.product([0.25, head]), AutoMovieArchetypeMeasure.product([-0.5, pocketDepth])], []);
  const grip = AutoMovieArchetypeContact.grip({ frame: AutoMovieArchetypeLocalFrame.facing([0, AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([head, length])]), 0], [0, 0, 1], [0, 1, 0]), length: AutoMovieArchetypeMeasure.difference(length, head), radius: AutoMovieArchetypeMeasure.product([0.5, depth]) });
  const blade = AutoMovieArchetypeContact.face({ frame: AutoMovieArchetypeLocalFrame.facing([0, AutoMovieArchetypeMeasure.product([0.5, head]), 0], [0, 0, 1], [1, 0, 0]), width, depth: head });
  const pocket = AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.product([0.5, head]), 0], []) });
  const scoop = AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.facing([0, 0, AutoMovieArchetypeMeasure.product([0.5, head])], [0, 0, 1], [1, 0, 0]) });
  const sites = { grip, blade, pocket, scoop };
  const ports: Record<string, IAutoMoviePartPort> = { base: { frame: identity, accepts: "both" }, mount: { frame: identity, accepts: "base" }, shaftMount: { frame: shaftAt, accepts: "base" }, headMount: { frame: headAt, accepts: "base" }, meshMount: { frame: meshAt, accepts: "base" } };
  for (const [name, site] of Object.entries(sites)) ports[name] = { frame: site.frame, accepts: "support" };
  const frame = AutoMovieArchetypePart.frame(ports, sites);
  return AutoMovieArchetypePart.assemble({ base: "frame", uses: { frame: AutoMovieArchetypePart.use(frame), shaft: AutoMovieArchetypePart.use(shaft), head: AutoMovieArchetypePart.use(headHoop), mesh: AutoMovieArchetypePart.use(mesh) }, joins: { shaft: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "shaftMount"), AutoMovieArchetypePart.ref("shaft", "base")), head: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "headMount"), AutoMovieArchetypePart.ref("head", "base")), mesh: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "meshMount"), AutoMovieArchetypePart.ref("mesh", "base")) }, ports: { base: AutoMovieArchetypePart.ref("frame", "base"), ...Object.fromEntries(Object.keys(sites).map((n) => [n, AutoMovieArchetypePart.ref("frame", n)])) }, sites: Object.fromEntries(Object.keys(sites).map((n) => [n, AutoMovieArchetypePart.ref("frame", n)])), totalKg: massKg });
}
