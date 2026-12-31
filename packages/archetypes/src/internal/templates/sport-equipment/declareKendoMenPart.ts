import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartPort } from "@automovie/interface";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeBlock } from "../../../primitives/shapes/AutoMovieArchetypeBlock";
type M = IAutoMovieModelDeclaration.IExpression<string>;
/** Declare a kendo men helmet with a hinged throat guard. */
export function declareKendoMenPart(input: { readonly width?: M; readonly height?: M; readonly depth?: M; readonly bars?: number; readonly massKg?: M; readonly colors?: Readonly<Partial<Record<"grille" | "pad", string>>> } = {}): IAutoMoviePartAssembly {
  const width = input.width ?? 0.24, height = input.height ?? 0.3, depth = input.depth ?? 0.26, massKg = input.massKg ?? 1.2;
  const colors = { grille: "#a7abb0", pad: "#27304a", ...input.colors };
  const pad = AutoMovieArchetypeBlock.part({ matter: { material: "composite", color: colors.pad, weight: { type: "allocated" } }, width, height, depth });
  const throat = AutoMovieArchetypeBlock.part({ matter: { material: "steel", color: colors.grille, weight: { type: "allocated" } }, width: AutoMovieArchetypeMeasure.product([0.4, height]), height: 0.03, depth: 0.02, by: "front" });
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const throatAt = AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.product([0.3, height]), AutoMovieArchetypeMeasure.product([0.5, depth])], []);
  const men = AutoMovieArchetypeContact.face({ frame: AutoMovieArchetypeLocalFrame.facing([0, AutoMovieArchetypeMeasure.product([0.5, height]), AutoMovieArchetypeMeasure.product([0.5, depth])], [0, 0, 1], [1, 0, 0]), width, depth: height });
  const tsuki = AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.facing([0, AutoMovieArchetypeMeasure.product([0.3, height]), AutoMovieArchetypeMeasure.product([0.5, depth])], [0, 0, 1], [1, 0, 0]) });
  const wear = AutoMovieArchetypeContact.face({ frame: AutoMovieArchetypeLocalFrame.facing([0, AutoMovieArchetypeMeasure.product([0.5, height]), AutoMovieArchetypeMeasure.product([-0.5, depth])], [0, 0, -1], [1, 0, 0]), width, depth: height });
  const sites = { men, tsuki, wear };
  const ports: Record<string, IAutoMoviePartPort> = { base: { frame: identity, accepts: "both" }, mount: { frame: identity, accepts: "base" }, throatMount: { frame: throatAt, accepts: "base" } };
  for (const [name, site] of Object.entries(sites)) ports[name] = { frame: site.frame, accepts: "support" };
  const frame = AutoMovieArchetypePart.frame(ports, sites);
  return AutoMovieArchetypePart.assemble({ base: "frame", uses: { frame: AutoMovieArchetypePart.use(frame), pad: AutoMovieArchetypePart.use(pad), throat: AutoMovieArchetypePart.use(throat) }, joins: { pad: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "mount"), AutoMovieArchetypePart.ref("pad", "base")), throat: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("frame", "throatMount"), AutoMovieArchetypePart.ref("throat", "base"), [0, 45]) }, controls: { throat: { joint: "throat" } }, ports: { base: AutoMovieArchetypePart.ref("frame", "base"), ...Object.fromEntries(Object.keys(sites).map((n) => [n, AutoMovieArchetypePart.ref("frame", n)])) }, sites: Object.fromEntries(Object.keys(sites).map((n) => [n, AutoMovieArchetypePart.ref("frame", n)])), totalKg: massKg });
}

