import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartPort } from "@automovie/interface";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeBlock } from "../../../primitives/shapes/AutoMovieArchetypeBlock";
type M = IAutoMovieModelDeclaration.IExpression<string>;
/** Declare a flag-football strip hanging from a clip with a fold hinge. */
export function declareFootballFlagPart(input: { readonly length?: M; readonly width?: M; readonly thickness?: M; readonly fold?: M; readonly lengths?: number; readonly massKg?: M; readonly colors?: Readonly<Partial<Record<"flag", string>>> } = {}): IAutoMoviePartAssembly {
  const length = input.length ?? 15.5 * 0.0254, width = input.width ?? 1.9 * 0.0254, thickness = input.thickness ?? 0.06 * 0.0254, fold = input.fold ?? 80, massKg = input.massKg ?? 0.02;
  const color = input.colors?.flag ?? "#e8452c";
  const strip = AutoMovieArchetypeBlock.part({ matter: { material: "fabric", color, weight: { type: "allocated" } }, width, height: length, depth: thickness, by: "top" });
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const mountSite = AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []) });
  const grip = AutoMovieArchetypeContact.grip({ frame: AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.product([-0.5, length]), 0], []), length, radius: AutoMovieArchetypeMeasure.product([0.5, thickness]) });
  const tip = AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.facing([0, AutoMovieArchetypeMeasure.difference(0, length), 0], [0, -1, 0], [1, 0, 0]) });
  const sites = { mount: mountSite, grip, tip };
  const ports: Record<string, IAutoMoviePartPort> = { base: { frame: identity, accepts: "both" }, mount: { frame: identity, accepts: "base" }, foldMount: { frame: identity, accepts: "base" } };
  for (const [name, site] of Object.entries(sites)) ports[name] = { frame: site.frame, accepts: "support" };
  const frame = AutoMovieArchetypePart.frame(ports, sites);
  return AutoMovieArchetypePart.assemble({ base: "frame", uses: { frame: AutoMovieArchetypePart.use(frame), strip: AutoMovieArchetypePart.use(strip) }, joins: { strip: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("frame", "foldMount"), AutoMovieArchetypePart.ref("strip", "base"), [AutoMovieArchetypeMeasure.difference(0, fold), fold]) }, controls: { fold1: { joint: "strip" } }, ports: { base: AutoMovieArchetypePart.ref("frame", "base"), ...Object.fromEntries(Object.keys(sites).map((n) => [n, AutoMovieArchetypePart.ref("frame", n)])) }, sites: Object.fromEntries(Object.keys(sites).map((n) => [n, AutoMovieArchetypePart.ref("frame", n)])), totalKg: massKg });
}
