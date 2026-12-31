import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartPort } from "@automovie/interface";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeBlock } from "../../../primitives/shapes/AutoMovieArchetypeBlock";
type M = IAutoMovieModelDeclaration.IExpression<string>;
/** Declare a baseball glove as a palm with a hinged thumb and catching sites. */
export function declareGlovePart(input: { readonly kind?: "fielder" | "catcher"; readonly length?: M; readonly width?: M; readonly thickness?: M; readonly massKg?: M; readonly foldAngle?: M; readonly colors?: Readonly<Partial<Record<"leather" | "web", string>>> } = {}): IAutoMoviePartAssembly {
  const kind = input.kind ?? "fielder";
  const width = input.width ?? 0.18, length = input.length ?? (kind === "catcher" ? 0.35 : 0.3), thickness = input.thickness ?? (kind === "catcher" ? 0.09 : 0.07), massKg = input.massKg ?? (kind === "catcher" ? 0.8 : 0.6), foldAngle = input.foldAngle ?? 180;
  const colors = { leather: "#7a4b2a", web: "#b08a5a", ...input.colors };
  const palm = AutoMovieArchetypeBlock.part({ matter: { material: "leather", color: colors.leather, weight: { type: "allocated" } }, width, height: thickness, depth: length });
  const thumb = AutoMovieArchetypeBlock.part({ matter: { material: "leather", color: colors.leather, weight: { type: "allocated" } }, width: AutoMovieArchetypeMeasure.product([0.35, width]), height: thickness, depth: AutoMovieArchetypeMeasure.product([0.5, length]) });
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const thumbAt = AutoMovieArchetypeLocalFrame.turns([AutoMovieArchetypeMeasure.product([0.5, width]), 0, 0], []);
  const hand = AutoMovieArchetypeContact.face({ frame: AutoMovieArchetypeLocalFrame.facing([0, AutoMovieArchetypeMeasure.product([0.5, thickness]), AutoMovieArchetypeMeasure.product([-0.5, length])], [0, 0, -1], [1, 0, 0]), width, depth: thickness });
  const pocket = AutoMovieArchetypeContact.face({ frame: AutoMovieArchetypeLocalFrame.facing([0, thickness, 0], [0, 1, 0], [1, 0, 0]), width, depth: length });
  const sites = { hand, pocket };
  const ports: Record<string, IAutoMoviePartPort> = { base: { frame: identity, accepts: "both" }, mount: { frame: identity, accepts: "base" }, thumbMount: { frame: thumbAt, accepts: "base" } };
  for (const [name, site] of Object.entries(sites)) ports[name] = { frame: site.frame, accepts: "support" };
  const frame = AutoMovieArchetypePart.frame(ports, sites);
  return AutoMovieArchetypePart.assemble({ base: "frame", uses: { frame: AutoMovieArchetypePart.use(frame), palm: AutoMovieArchetypePart.use(palm), thumb: AutoMovieArchetypePart.use(thumb) }, joins: { palm: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "mount"), AutoMovieArchetypePart.ref("palm", "base")), thumb: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("frame", "thumbMount"), AutoMovieArchetypePart.ref("thumb", "base"), [0, foldAngle]) }, controls: { fold: { joint: "thumb" } }, ports: { base: AutoMovieArchetypePart.ref("frame", "base"), ...Object.fromEntries(Object.keys(sites).map((n) => [n, AutoMovieArchetypePart.ref("frame", n)])) }, sites: Object.fromEntries(Object.keys(sites).map((n) => [n, AutoMovieArchetypePart.ref("frame", n)])), totalKg: massKg });
}

