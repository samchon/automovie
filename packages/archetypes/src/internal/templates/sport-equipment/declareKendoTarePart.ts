import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartPort } from "@automovie/interface";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeBlock } from "../../../primitives/shapes/AutoMovieArchetypeBlock";
type M = IAutoMovieModelDeclaration.IExpression<string>;
/** Declare a kendo tare waist guard with a hinged lower flap. */
export function declareKendoTarePart(input: { readonly width?: M; readonly height?: M; readonly depth?: M; readonly flapWidth?: M; readonly padThickness?: M; readonly beltTurn?: M; readonly massKg?: M; readonly colors?: Readonly<Partial<Record<"pad", string>>> } = {}): IAutoMoviePartAssembly {
  const width = input.width ?? 0.4, height = input.height ?? 0.22, depth = input.depth ?? 0.02, massKg = input.massKg ?? 0.5;
  const colors = { pad: "#27304a", ...input.colors };
  const belt = AutoMovieArchetypeBlock.part({ matter: { material: "composite", color: colors.pad, weight: { type: "allocated" } }, width, height, depth });
  const flap = AutoMovieArchetypeBlock.part({ matter: { material: "composite", color: colors.pad, weight: { type: "allocated" } }, width: AutoMovieArchetypeMeasure.product([0.5, width]), height: AutoMovieArchetypeMeasure.product([0.4, height]), depth });
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const flapAt = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const wear = AutoMovieArchetypeContact.face({ frame: AutoMovieArchetypeLocalFrame.facing([0, AutoMovieArchetypeMeasure.product([0.5, height]), AutoMovieArchetypeMeasure.product([-0.5, depth])], [0, 0, -1], [1, 0, 0]), width, depth: height });
  const sites = { wear };
  const ports: Record<string, IAutoMoviePartPort> = { base: { frame: identity, accepts: "both" }, mount: { frame: identity, accepts: "base" }, flapMount: { frame: flapAt, accepts: "base" }, wear: { frame: wear.frame, accepts: "support" } };
  const frame = AutoMovieArchetypePart.frame(ports, sites);
  return AutoMovieArchetypePart.assemble({ base: "frame", uses: { frame: AutoMovieArchetypePart.use(frame), belt: AutoMovieArchetypePart.use(belt), flap: AutoMovieArchetypePart.use(flap) }, joins: { belt: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "mount"), AutoMovieArchetypePart.ref("belt", "base")), flap: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("frame", "flapMount"), AutoMovieArchetypePart.ref("flap", "base"), [0, 90]) }, controls: { hangMiddle: { joint: "flap" } }, ports: { base: AutoMovieArchetypePart.ref("frame", "base"), wear: AutoMovieArchetypePart.ref("frame", "wear") }, sites: { wear: AutoMovieArchetypePart.ref("frame", "wear") }, totalKg: massKg });
}
