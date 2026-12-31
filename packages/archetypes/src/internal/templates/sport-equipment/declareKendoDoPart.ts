import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartPort } from "@automovie/interface";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeBlock } from "../../../primitives/shapes/AutoMovieArchetypeBlock";
type M = IAutoMovieModelDeclaration.IExpression<string>;
type Colors = Readonly<Partial<Record<"plate" | "pad", string>>>;
/** Declare kendo do breastplate. */
export function declareKendoDoPart(input: { readonly width?: M; readonly height?: M; readonly depth?: M; readonly wrap?: M; readonly plateHeight?: M; readonly padThickness?: M; readonly massKg?: M; readonly colors?: Colors } = {}): IAutoMoviePartAssembly {
  const width = input.width ?? 0.36, height = input.height ?? 0.4, depth = input.depth ?? 0.06, wrap = input.wrap ?? 0.16, massKg = input.massKg ?? 1.2;
  const colors = { plate: "#2b1d1a", pad: "#27304a", ...input.colors };
  const plate = AutoMovieArchetypeBlock.part({ matter: { material: "composite", color: colors.plate, weight: { type: "allocated" } }, width, height, depth });
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const wear = AutoMovieArchetypeContact.face({ frame: AutoMovieArchetypeLocalFrame.facing([0, AutoMovieArchetypeMeasure.product([0.5, height]), AutoMovieArchetypeMeasure.product([-0.5, depth])], [0, 0, -1], [1, 0, 0]), width, depth: height });
  const hidari = AutoMovieArchetypeContact.face({ frame: AutoMovieArchetypeLocalFrame.facing([AutoMovieArchetypeMeasure.product([0.5, width]), AutoMovieArchetypeMeasure.product([0.5, height]), 0], [1, 0, 0], [0, 0, 1]), width: depth, depth: height });
  const migi = AutoMovieArchetypeContact.face({ frame: AutoMovieArchetypeLocalFrame.facing([AutoMovieArchetypeMeasure.product([-0.5, width]), AutoMovieArchetypeMeasure.product([0.5, height]), 0], [-1, 0, 0], [0, 0, 1]), width: depth, depth: height });
  const sites = { wear, hidariDo: hidari, migiDo: migi };
  const ports: Record<string, IAutoMoviePartPort> = { base: { frame: identity, accepts: "both" }, mount: { frame: identity, accepts: "base" } };
  for (const [name, site] of Object.entries(sites)) ports[name] = { frame: site.frame, accepts: "support" };
  const frame = AutoMovieArchetypePart.frame(ports, sites);
  return AutoMovieArchetypePart.assemble({ base: "frame", uses: { frame: AutoMovieArchetypePart.use(frame), plate: AutoMovieArchetypePart.use(plate) }, joins: { plate: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "mount"), AutoMovieArchetypePart.ref("plate", "base")) }, ports: { base: AutoMovieArchetypePart.ref("frame", "base"), ...Object.fromEntries(Object.keys(sites).map((n) => [n, AutoMovieArchetypePart.ref("frame", n)])) }, sites: Object.fromEntries(Object.keys(sites).map((n) => [n, AutoMovieArchetypePart.ref("frame", n)])), totalKg: massKg, ...(wrap ? {} : {}) });
}
