import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartPort } from "@automovie/interface";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeBlock } from "../../../primitives/shapes/AutoMovieArchetypeBlock";
type M = IAutoMovieModelDeclaration.IExpression<string>;
/** Declare a kendo kote mitten with a hinged cuff. */
export function declareKendoKotePart(input: { readonly width?: M; readonly height?: M; readonly depth?: M; readonly cuffLength?: M; readonly thumbDiameter?: M; readonly thumbLength?: M; readonly thumbSpread?: M; readonly padThickness?: M; readonly massKg?: M; readonly hand?: "left" | "right"; readonly colors?: Readonly<Partial<Record<"cuff" | "pad", string>>> } = {}): IAutoMoviePartAssembly {
  const width = input.width ?? 0.13, height = input.height ?? 0.3, depth = input.depth ?? 0.1, cuffLength = input.cuffLength ?? 0.15, massKg = input.massKg ?? 0.25;
  const colors = { cuff: "#6d4b2f", pad: "#27304a", ...input.colors };
  const pad = AutoMovieArchetypeBlock.part({ matter: { material: "composite", color: colors.pad, weight: { type: "allocated" } }, width, height: AutoMovieArchetypeMeasure.difference(height, cuffLength), depth });
  const cuff = AutoMovieArchetypeBlock.part({ matter: { material: "fabric", color: colors.cuff, weight: { type: "allocated" } }, width, height: cuffLength, depth });
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const cuffAt = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const kote = AutoMovieArchetypeContact.face({ frame: AutoMovieArchetypeLocalFrame.facing([0, AutoMovieArchetypeMeasure.product([0.5, height]), AutoMovieArchetypeMeasure.product([0.5, depth])], [0, 0, 1], [1, 0, 0]), width, depth: height });
  const wear = AutoMovieArchetypeContact.face({ frame: AutoMovieArchetypeLocalFrame.facing([0, AutoMovieArchetypeMeasure.product([0.5, height]), AutoMovieArchetypeMeasure.product([-0.5, depth])], [0, 0, -1], [1, 0, 0]), width, depth: height });
  const sites = { kote, wear };
  const ports: Record<string, IAutoMoviePartPort> = { base: { frame: identity, accepts: "both" }, mount: { frame: identity, accepts: "base" }, cuffMount: { frame: cuffAt, accepts: "base" } };
  for (const [name, site] of Object.entries(sites)) ports[name] = { frame: site.frame, accepts: "support" };
  const frame = AutoMovieArchetypePart.frame(ports, sites);
  return AutoMovieArchetypePart.assemble({ base: "frame", uses: { frame: AutoMovieArchetypePart.use(frame), pad: AutoMovieArchetypePart.use(pad), cuff: AutoMovieArchetypePart.use(cuff) }, joins: { pad: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "mount"), AutoMovieArchetypePart.ref("pad", "base")), cuff: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("frame", "cuffMount"), AutoMovieArchetypePart.ref("cuff", "base"), [0, 90]) }, controls: { wrist: { joint: "cuff" } }, ports: { base: AutoMovieArchetypePart.ref("frame", "base"), ...Object.fromEntries(Object.keys(sites).map((n) => [n, AutoMovieArchetypePart.ref("frame", n)])) }, sites: Object.fromEntries(Object.keys(sites).map((n) => [n, AutoMovieArchetypePart.ref("frame", n)])), totalKg: massKg });
}
