import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartPort } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeBar } from "../../../primitives/shapes/AutoMovieArchetypeBar";
import { AutoMovieArchetypeHoop } from "../../../primitives/shapes/AutoMovieArchetypeHoop";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** Declare a polo mallet as a cross head, cane shaft, grip and wrist sling. */
export function declarePoloMalletPart(input: {
  readonly length?: M; readonly headLength?: M; readonly headDiameter?: M; readonly caneDiameter?: M;
  readonly gripLength?: M; readonly gripDiameter?: M; readonly slingHeight?: M; readonly slingDiameter?: M;
  readonly massKg?: M; readonly headKg?: M;
  readonly whip?: { readonly length: M; readonly turn: M; readonly links?: number };
  readonly colors?: Readonly<Partial<Record<"head" | "cane" | "grip" | "sling", string>>>;
} = {}): IAutoMoviePartAssembly {
  const length = input.length ?? 1.2192;
  const headLength = input.headLength ?? 0.21;
  const headDiameter = input.headDiameter ?? 0.045;
  const caneDiameter = input.caneDiameter ?? 0.014;
  const gripLength = input.gripLength ?? 0.2;
  const gripDiameter = input.gripDiameter ?? 0.025;
  const slingHeight = input.slingHeight ?? 0.12;
  const slingDiameter = input.slingDiameter ?? 0.008;
  const massKg = input.massKg ?? 0.45;
  const colors = { head: "#d9c7a0", cane: "#c8a86b", grip: "#2b2622", sling: "#4a3b2a", ...input.colors };
  const radius = AutoMovieArchetypeMeasure.product([0.5, headDiameter]);
  const gripR = AutoMovieArchetypeMeasure.product([0.5, gripDiameter]);
  const caneR = AutoMovieArchetypeMeasure.product([0.5, caneDiameter]);
  const straight = AutoMovieArchetypeMeasure.difference(headLength, headDiameter);
  const held = AutoMovieArchetypeMeasure.difference(length, gripLength);
  const shaftLen = AutoMovieArchetypeMeasure.difference(held, radius);
  const half = AutoMovieArchetypeMeasure.product([0.5, slingHeight]);
  const behind = AutoMovieArchetypeMeasure.product([-0.5, AutoMovieArchetypeMeasure.sum([gripDiameter, slingDiameter])]);
  const head = AutoMovieArchetypeBar.between({ matter: { material: "wood", color: colors.head, weight: { type: "allocated" } }, from: [AutoMovieArchetypeMeasure.product([-0.5, straight]), radius, 0], to: [AutoMovieArchetypeMeasure.product([0.5, straight]), radius, 0], radius, round: true });
  const shaft = AutoMovieArchetypeTurned.solid({ matter: { material: "wood", color: colors.cane, weight: { type: "allocated" } }, stations: [{ y: 0, radius: caneR }, { y: shaftLen, radius: caneR }] });
  const grip = AutoMovieArchetypeTurned.solid({ matter: { material: "rubber", color: colors.grip, weight: { type: "allocated" } }, stations: [{ y: 0, radius: gripR }, { y: gripLength, radius: gripR }] });
  const sling = AutoMovieArchetypeHoop.whole({ matter: { material: "fabric", color: colors.sling, weight: { type: "allocated" } }, radius: half, tube: AutoMovieArchetypeMeasure.product([0.5, slingDiameter]) });
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const shaftMount = AutoMovieArchetypeLocalFrame.turns([0, radius, 0], []);
  const gripMount = AutoMovieArchetypeLocalFrame.turns([0, held, 0], []);
  const slingMount = AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.sum([length, AutoMovieArchetypeMeasure.difference(0, half)]), behind], []);
  const gripSite = AutoMovieArchetypeContact.grip({ frame: AutoMovieArchetypeLocalFrame.facing([0, AutoMovieArchetypeMeasure.difference(length, AutoMovieArchetypeMeasure.product([0.5, gripLength])), 0], [0, 0, -1], [0, 1, 0]), length: gripLength, radius: gripR });
  const slingSite = AutoMovieArchetypeContact.grip({ frame: AutoMovieArchetypeLocalFrame.facing([0, AutoMovieArchetypeMeasure.difference(length, half), behind], [0, 0, -1], [0, 1, 0]), length: slingHeight, radius: half });
  const headSite = AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.facing([0, radius, 0], [0, -1, 0], [1, 0, 0]) });
  const face = AutoMovieArchetypeContact.face({ frame: AutoMovieArchetypeLocalFrame.facing([0, radius, radius], [0, 0, 1], [1, 0, 0]), width: headLength, depth: headDiameter });
  const sites = { grip: gripSite, sling: slingSite, head: headSite, face };
  const ports: Record<string, IAutoMoviePartPort> = {
    base: { frame: identity, accepts: "both" }, shaftMount: { frame: shaftMount, accepts: "base" }, gripMount: { frame: gripMount, accepts: "base" }, slingMount: { frame: slingMount, accepts: "base" },
  };
  for (const [name, site] of Object.entries(sites)) ports[name] = { frame: site.frame, accepts: "support" };
  const frame = AutoMovieArchetypePart.frame(ports, sites);
  return AutoMovieArchetypePart.assemble({
    base: "frame",
    uses: { frame: AutoMovieArchetypePart.use(frame), head: AutoMovieArchetypePart.use(head), shaft: AutoMovieArchetypePart.use(shaft), grip: AutoMovieArchetypePart.use(grip), sling: AutoMovieArchetypePart.use(sling) },
    joins: {
      head: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "shaftMount"), AutoMovieArchetypePart.ref("head", "base")),
      shaft: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "shaftMount"), AutoMovieArchetypePart.ref("shaft", "base")),
      grip: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "gripMount"), AutoMovieArchetypePart.ref("grip", "base")),
      sling: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "slingMount"), AutoMovieArchetypePart.ref("sling", "base")),
    },
    ports: { base: AutoMovieArchetypePart.ref("frame", "base"), ...Object.fromEntries(Object.keys(sites).map((name) => [name, AutoMovieArchetypePart.ref("frame", name)])) },
    sites: Object.fromEntries(Object.keys(sites).map((name) => [name, AutoMovieArchetypePart.ref("frame", name)])),
    totalKg: massKg,
    ...(input.whip === undefined ? {} : { bends: [{ form: "free" as const, part: "shaft", bend: { id: "whip", held: "last" as const, about: { x: 1, y: 0, z: 0 }, length: input.whip.length, turn: input.whip.turn, links: input.whip.links ?? 8, longest: input.whip.length, turnPerLink: true, halvings: 3, carries: ["head"] } }] }),
  });
}
