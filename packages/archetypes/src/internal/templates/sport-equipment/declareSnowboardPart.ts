import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartPort } from "@automovie/interface";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeBlock } from "../../../primitives/shapes/AutoMovieArchetypeBlock";
type M = IAutoMovieModelDeclaration.IExpression<string>;
/** Declare a snowboard as a deck with two binding blocks and stance sites. */
export function declareSnowboardPart(input: { readonly length?: M; readonly width?: M; readonly thickness?: M; readonly massKg?: M; readonly goofy?: boolean; readonly colors?: Readonly<Partial<Record<"deck" | "pads" | "straps", string>>> } = {}): IAutoMoviePartAssembly {
  const length = input.length ?? 1.55, width = input.width ?? 0.25, thickness = input.thickness ?? 0.01, massKg = input.massKg ?? 3;
  const colors = { deck: "#35999e", pads: "#25384a", straps: "#1c2a37", ...input.colors };
  const deck = AutoMovieArchetypeBlock.part({ matter: { material: "composite", color: colors.deck, weight: { type: "allocated" } }, width, height: thickness, depth: length });
  const padW = AutoMovieArchetypeMeasure.product([0.35, width]);
  const padL = 0.2;
  const pad = () => AutoMovieArchetypeBlock.part({ matter: { material: "rubber", color: colors.pads, weight: { type: "allocated" } }, width: padW, height: 0.03, depth: padL });
  const frontX = input.goofy ? -1 : 1, rearX = -frontX;
  const xPad = AutoMovieArchetypeMeasure.product([0.22, width]);
  const zPad = AutoMovieArchetypeMeasure.product([0.27, length]);
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const frontAt = AutoMovieArchetypeLocalFrame.turns([AutoMovieArchetypeMeasure.product([frontX, xPad]), thickness, zPad], []);
  const rearAt = AutoMovieArchetypeLocalFrame.turns([AutoMovieArchetypeMeasure.product([rearX, xPad]), thickness, AutoMovieArchetypeMeasure.difference(0, zPad)], []);
  const top = AutoMovieArchetypeContact.face({ frame: AutoMovieArchetypeLocalFrame.turns([0, thickness, 0], []), width, depth: length });
  const frontBinding = AutoMovieArchetypeContact.face({ frame: AutoMovieArchetypeLocalFrame.turns([AutoMovieArchetypeMeasure.product([frontX, xPad]), AutoMovieArchetypeMeasure.sum([thickness, 0.03]), zPad], []), width: padW, depth: padL });
  const rearBinding = AutoMovieArchetypeContact.face({ frame: AutoMovieArchetypeLocalFrame.turns([AutoMovieArchetypeMeasure.product([rearX, xPad]), AutoMovieArchetypeMeasure.sum([thickness, 0.03]), AutoMovieArchetypeMeasure.difference(0, zPad)], []), width: padW, depth: padL });
  const leftEdge = AutoMovieArchetypeContact.edge({ frame: AutoMovieArchetypeLocalFrame.facing([AutoMovieArchetypeMeasure.product([0.5, width]), AutoMovieArchetypeMeasure.product([0.5, thickness]), 0], [1, 0, 0], [0, 0, 1]), length });
  const rightEdge = AutoMovieArchetypeContact.edge({ frame: AutoMovieArchetypeLocalFrame.facing([AutoMovieArchetypeMeasure.product([-0.5, width]), AutoMovieArchetypeMeasure.product([0.5, thickness]), 0], [-1, 0, 0], [0, 0, 1]), length });
  const sites = { top, frontBinding, rearBinding, leftEdge, rightEdge };
  const ports: Record<string, IAutoMoviePartPort> = { base: { frame: identity, accepts: "both" }, mount: { frame: identity, accepts: "base" }, frontPadMount: { frame: frontAt, accepts: "base" }, rearPadMount: { frame: rearAt, accepts: "base" } };
  for (const [name, site] of Object.entries(sites)) ports[name] = { frame: site.frame, accepts: "support" };
  const frame = AutoMovieArchetypePart.frame(ports, sites);
  return AutoMovieArchetypePart.assemble({ base: "frame", uses: { frame: AutoMovieArchetypePart.use(frame), deck: AutoMovieArchetypePart.use(deck), frontPad: AutoMovieArchetypePart.use(pad()), rearPad: AutoMovieArchetypePart.use(pad()) }, joins: { deck: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "mount"), AutoMovieArchetypePart.ref("deck", "base")), frontPad: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "frontPadMount"), AutoMovieArchetypePart.ref("frontPad", "base")), rearPad: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "rearPadMount"), AutoMovieArchetypePart.ref("rearPad", "base")) }, ports: { base: AutoMovieArchetypePart.ref("frame", "base"), ...Object.fromEntries(Object.keys(sites).map((n) => [n, AutoMovieArchetypePart.ref("frame", n)])) }, sites: Object.fromEntries(Object.keys(sites).map((n) => [n, AutoMovieArchetypePart.ref("frame", n)])), totalKg: massKg });
}
