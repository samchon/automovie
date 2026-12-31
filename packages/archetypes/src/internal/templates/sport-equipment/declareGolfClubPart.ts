import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartPort } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeBlock } from "../../../primitives/shapes/AutoMovieArchetypeBlock";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** Declare a golf club as a head block with shaft and grip. */
export function declareGolfClubPart(input: {
  readonly kind?: "driver" | "iron" | "putter";
  readonly length?: M;
  readonly headWidth?: M;
  readonly headDepth?: M;
  readonly headHeight?: M;
  readonly shaftDiameter?: M;
  readonly gripDiameter?: M;
  readonly gripLength?: M;
  readonly massKg?: M;
  readonly headKg?: M;
  readonly colors?: Readonly<Partial<Record<"head" | "shaft" | "grip", string>>>;
} = {}): IAutoMoviePartAssembly {
  const kind = input.kind ?? "driver";
  const stock = { driver: { length: 1.1176, headWidth: 0.11, headDepth: 0.1, headHeight: 0.06, massKg: 0.29 }, iron: { length: 0.95, headWidth: 0.075, headDepth: 0.02, headHeight: 0.05, massKg: 0.4 }, putter: { length: 0.88, headWidth: 0.1, headDepth: 0.025, headHeight: 0.03, massKg: 0.5 } }[kind];
  const length = input.length ?? stock.length;
  const headWidth = input.headWidth ?? stock.headWidth;
  const headDepth = input.headDepth ?? stock.headDepth;
  const headHeight = input.headHeight ?? stock.headHeight;
  const shaftDiameter = input.shaftDiameter ?? 0.013;
  const gripDiameter = input.gripDiameter ?? 0.024;
  const gripLength = input.gripLength ?? 0.2667;
  const massKg = input.massKg ?? stock.massKg;
  const colors = { head: "#b8bcc2", shaft: "#8a8d91", grip: "#1d1f22", ...input.colors };
  const gripR = AutoMovieArchetypeMeasure.product([0.5, gripDiameter]);
  const shaftR = AutoMovieArchetypeMeasure.product([0.5, shaftDiameter]);
  const held = AutoMovieArchetypeMeasure.difference(length, gripLength);
  const head = AutoMovieArchetypeBlock.part({ matter: { material: "steel", color: colors.head, weight: { type: "allocated" } }, width: headWidth, height: headHeight, depth: headDepth });
  const shaft = AutoMovieArchetypeTurned.solid({ matter: { material: "steel", color: colors.shaft, weight: { type: "allocated" } }, stations: [{ y: 0, radius: shaftR }, { y: AutoMovieArchetypeMeasure.difference(held, headHeight), radius: shaftR }] });
  const grip = AutoMovieArchetypeTurned.solid({ matter: { material: "rubber", color: colors.grip, weight: { type: "allocated" } }, stations: [{ y: 0, radius: gripR }, { y: gripLength, radius: gripR }] });
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const ports: Record<string, IAutoMoviePartPort> = {
    base: { frame: identity, accepts: "both" }, headMount: { frame: identity, accepts: "base" },
    shaftMount: { frame: AutoMovieArchetypeLocalFrame.turns([0, headHeight, 0], []), accepts: "base" },
    gripMount: { frame: AutoMovieArchetypeLocalFrame.turns([0, held, 0], []), accepts: "base" },
  };
  const taken = (middle: number, share: number) => AutoMovieArchetypeContact.grip({ frame: AutoMovieArchetypeLocalFrame.facing([0, AutoMovieArchetypeMeasure.sum([held, AutoMovieArchetypeMeasure.product([middle, gripLength])]), 0], [0, 0, -1], [0, 1, 0]), length: AutoMovieArchetypeMeasure.product([share, gripLength]), radius: gripR });
  const gripSite = taken(0.5, 1); const primaryGrip = taken(0.25, 0.5); const supportGrip = taken(0.75, 0.5);
  const face = AutoMovieArchetypeContact.face({ frame: AutoMovieArchetypeLocalFrame.facing([0, AutoMovieArchetypeMeasure.product([0.5, headHeight]), AutoMovieArchetypeMeasure.product([0.5, headDepth])], [0, 0, 1], [1, 0, 0]), width: headWidth, depth: headHeight });
  const headSite = AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.facing([0, AutoMovieArchetypeMeasure.product([0.5, headHeight]), 0], [0, -1, 0], [1, 0, 0]) });
  const sites = { grip: gripSite, primaryGrip, supportGrip, face, head: headSite };
  for (const [name, site] of Object.entries(sites)) ports[name] = { frame: site.frame, accepts: "support" };
  const frame = AutoMovieArchetypePart.frame(ports, sites);
  return AutoMovieArchetypePart.assemble({
    base: "frame",
    uses: { frame: AutoMovieArchetypePart.use(frame), head: AutoMovieArchetypePart.use(head), shaft: AutoMovieArchetypePart.use(shaft), grip: AutoMovieArchetypePart.use(grip) },
    joins: {
      head: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "headMount"), AutoMovieArchetypePart.ref("head", "base")),
      shaft: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "shaftMount"), AutoMovieArchetypePart.ref("shaft", "base")),
      grip: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "gripMount"), AutoMovieArchetypePart.ref("grip", "base")),
    },
    ports: { base: AutoMovieArchetypePart.ref("frame", "base"), ...Object.fromEntries(Object.keys(sites).map((name) => [name, AutoMovieArchetypePart.ref("frame", name)])) },
    sites: Object.fromEntries(Object.keys(sites).map((name) => [name, AutoMovieArchetypePart.ref("frame", name)])),
    totalKg: massKg,
  });
}
