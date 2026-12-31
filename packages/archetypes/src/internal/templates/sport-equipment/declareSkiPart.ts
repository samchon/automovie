import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartPort } from "@automovie/interface";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeBlock } from "../../../primitives/shapes/AutoMovieArchetypeBlock";
type M = IAutoMovieModelDeclaration.IExpression<string>;
/** Declare a ski as a deck block with rest, stance and edge sites. */
export function declareSkiPart(input: { readonly length?: M; readonly width?: M; readonly thickness?: M; readonly massKg?: M; readonly colors?: Readonly<Partial<Record<"ski" | "binding", string>>> } = {}): IAutoMoviePartAssembly {
  const length = input.length ?? 1.6, width = input.width ?? 0.09, thickness = input.thickness ?? 0.015, massKg = input.massKg ?? 1.5;
  const colors = { ski: "#d6202b", binding: "#25282d", ...input.colors };
  const deck = AutoMovieArchetypeBlock.part({ matter: { material: "composite", color: colors.ski, weight: { type: "allocated" } }, width, height: thickness, depth: length });
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const rest = AutoMovieArchetypeContact.rest({ frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, -1, 0], [0, 0, 1]), width, depth: length });
  const stance = AutoMovieArchetypeContact.face({ frame: AutoMovieArchetypeLocalFrame.facing([0, thickness, 0], [0, 1, 0], [1, 0, 0]), width, depth: length });
  const left = AutoMovieArchetypeContact.edge({ frame: AutoMovieArchetypeLocalFrame.facing([AutoMovieArchetypeMeasure.product([0.5, width]), AutoMovieArchetypeMeasure.product([0.5, thickness]), 0], [1, 0, 0], [0, 0, 1]), length });
  const right = AutoMovieArchetypeContact.edge({ frame: AutoMovieArchetypeLocalFrame.facing([AutoMovieArchetypeMeasure.product([-0.5, width]), AutoMovieArchetypeMeasure.product([0.5, thickness]), 0], [-1, 0, 0], [0, 0, 1]), length });
  const sites = { rest, stance, leftEdge: left, rightEdge: right };
  const ports: Record<string, IAutoMoviePartPort> = { base: { frame: identity, accepts: "both" }, mount: { frame: identity, accepts: "base" } };
  for (const [name, site] of Object.entries(sites)) ports[name] = { frame: site.frame, accepts: "support" };
  const frame = AutoMovieArchetypePart.frame(ports, sites);
  return AutoMovieArchetypePart.assemble({ base: "frame", uses: { frame: AutoMovieArchetypePart.use(frame), deck: AutoMovieArchetypePart.use(deck) }, joins: { deck: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "mount"), AutoMovieArchetypePart.ref("deck", "base")) }, ports: { base: AutoMovieArchetypePart.ref("frame", "base"), ...Object.fromEntries(Object.keys(sites).map((n) => [n, AutoMovieArchetypePart.ref("frame", n)])) }, sites: Object.fromEntries(Object.keys(sites).map((n) => [n, AutoMovieArchetypePart.ref("frame", n)])), totalKg: massKg });
}
