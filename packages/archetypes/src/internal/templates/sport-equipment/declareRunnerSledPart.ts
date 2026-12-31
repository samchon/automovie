import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartPort } from "@automovie/interface";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeBlock } from "../../../primitives/shapes/AutoMovieArchetypeBlock";
type M = IAutoMovieModelDeclaration.IExpression<string>;
/** Declare a runner sled as two runners, a deck and foot/rail sites. */
export function declareRunnerSledPart(input: { readonly length?: M; readonly width?: M; readonly height?: M; readonly rail?: M; readonly deck?: M; readonly massKg?: M; readonly colors?: Readonly<Partial<Record<"runners" | "wood", string>>> } = {}): IAutoMoviePartAssembly {
  const length = input.length ?? 1.2, width = input.width ?? 0.45, rail = input.rail ?? 0.05, deck = input.deck ?? 0.02, massKg = input.massKg ?? 12;
  const colors = { runners: "#b3261e", wood: "#d8b98a", ...input.colors };
  const runner = () => AutoMovieArchetypeBlock.part({ matter: { material: "steel", color: colors.runners, weight: { type: "allocated" } }, width: 0.03, height: rail, depth: length });
  const deckLeaf = AutoMovieArchetypeBlock.part({ matter: { material: "wood", color: colors.wood, weight: { type: "allocated" } }, width, height: deck, depth: length });
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const xRail = AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.difference(width, 0.03)]);
  const leftAt = AutoMovieArchetypeLocalFrame.turns([xRail, 0, 0], []);
  const rightAt = AutoMovieArchetypeLocalFrame.turns([AutoMovieArchetypeMeasure.difference(0, xRail), 0, 0], []);
  const deckAt = AutoMovieArchetypeLocalFrame.turns([0, rail, 0], []);
  const topY = AutoMovieArchetypeMeasure.sum([rail, deck]);
  const top = AutoMovieArchetypeContact.face({ frame: AutoMovieArchetypeLocalFrame.turns([0, topY, 0], []), width, depth: length });
  const leftFoot = AutoMovieArchetypeContact.face({ frame: AutoMovieArchetypeLocalFrame.turns([AutoMovieArchetypeMeasure.product([0.25, width]), topY, AutoMovieArchetypeMeasure.product([-0.35, length])], []), width: AutoMovieArchetypeMeasure.product([0.5, width]), depth: 0.16 });
  const rightFoot = AutoMovieArchetypeContact.face({ frame: AutoMovieArchetypeLocalFrame.turns([AutoMovieArchetypeMeasure.product([-0.25, width]), topY, AutoMovieArchetypeMeasure.product([-0.35, length])], []), width: AutoMovieArchetypeMeasure.product([0.5, width]), depth: 0.16 });
  const leftRail = AutoMovieArchetypeContact.edge({ frame: AutoMovieArchetypeLocalFrame.facing([AutoMovieArchetypeMeasure.product([0.5, width]), AutoMovieArchetypeMeasure.product([0.5, rail]), 0], [1, 0, 0], [0, 0, 1]), length });
  const rightRail = AutoMovieArchetypeContact.edge({ frame: AutoMovieArchetypeLocalFrame.facing([AutoMovieArchetypeMeasure.product([-0.5, width]), AutoMovieArchetypeMeasure.product([0.5, rail]), 0], [-1, 0, 0], [0, 0, 1]), length });
  const sites = { top, leftFoot, rightFoot, leftRail, rightRail };
  const ports: Record<string, IAutoMoviePartPort> = { base: { frame: identity, accepts: "both" }, leftAt: { frame: leftAt, accepts: "base" }, rightAt: { frame: rightAt, accepts: "base" }, deckAt: { frame: deckAt, accepts: "base" } };
  for (const [name, site] of Object.entries(sites)) ports[name] = { frame: site.frame, accepts: "support" };
  const frame = AutoMovieArchetypePart.frame(ports, sites);
  return AutoMovieArchetypePart.assemble({ base: "frame", uses: { frame: AutoMovieArchetypePart.use(frame), left: AutoMovieArchetypePart.use(runner()), right: AutoMovieArchetypePart.use(runner()), deckLeaf: AutoMovieArchetypePart.use(deckLeaf) }, joins: { left: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "leftAt"), AutoMovieArchetypePart.ref("left", "base")), right: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "rightAt"), AutoMovieArchetypePart.ref("right", "base")), deckLeaf: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "deckAt"), AutoMovieArchetypePart.ref("deckLeaf", "base")) }, ports: { base: AutoMovieArchetypePart.ref("frame", "base"), ...Object.fromEntries(Object.keys(sites).map((n) => [n, AutoMovieArchetypePart.ref("frame", n)])) }, sites: Object.fromEntries(Object.keys(sites).map((n) => [n, AutoMovieArchetypePart.ref("frame", n)])), totalKg: massKg });
}

