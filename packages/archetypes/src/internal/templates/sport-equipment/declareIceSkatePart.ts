import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartPort } from "@automovie/interface";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeBlock } from "../../../primitives/shapes/AutoMovieArchetypeBlock";
type M = IAutoMovieModelDeclaration.IExpression<string>;
/** Declare an ice skate as a runner, boots and ankle hinge. */
export function declareIceSkatePart(input: { readonly blade?: M; readonly thickness?: M; readonly width?: M; readonly foot?: M; readonly sole?: M; readonly collar?: M; readonly holder?: M; readonly steel?: M; readonly massKg?: M; readonly colors?: Readonly<Partial<Record<"boot" | "toeCap" | "ankleShell" | "runner" | "edges" | "holders", string>>> } = {}): IAutoMoviePartAssembly {
  const blade = input.blade ?? 0.3, thickness = input.thickness ?? 0.004, foot = input.foot ?? 0.28, width = input.width ?? 0.09, steel = input.steel ?? 0.03, holder = input.holder ?? 0.05, massKg = input.massKg ?? 0.7;
  const colors = { boot: "#182432", toeCap: "#10161d", ankleShell: "#273645", runner: "#adb8c0", edges: "#c9d2d9", holders: "#ecf0ee", ...input.colors };
  const runner = AutoMovieArchetypeBlock.part({ matter: { material: "steel", color: colors.runner, weight: { type: "allocated" } }, width: thickness, height: steel, depth: blade });
  const boot = AutoMovieArchetypeBlock.part({ matter: { material: "composite", color: colors.boot, weight: { type: "allocated" } }, width, height: 0.13, depth: foot });
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const bootAt = AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.sum([steel, holder]), 0], []);
  const bladeSite = AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.product([0.5, steel]), 0], []) });
  const leftEdge = AutoMovieArchetypeContact.edge({ frame: AutoMovieArchetypeLocalFrame.facing([AutoMovieArchetypeMeasure.product([0.5, thickness]), AutoMovieArchetypeMeasure.product([0.5, steel]), 0], [1, 0, 0], [0, 0, 1]), length: blade });
  const rightEdge = AutoMovieArchetypeContact.edge({ frame: AutoMovieArchetypeLocalFrame.facing([AutoMovieArchetypeMeasure.product([-0.5, thickness]), AutoMovieArchetypeMeasure.product([0.5, steel]), 0], [-1, 0, 0], [0, 0, 1]), length: blade });
  const booth = AutoMovieArchetypeContact.face({ frame: AutoMovieArchetypeLocalFrame.facing([0, AutoMovieArchetypeMeasure.sum([steel, holder]), 0], [0, 1, 0], [1, 0, 0]), width, depth: foot });
  const sites = { blade: bladeSite, leftEdge, rightEdge, boot: booth };
  const ports: Record<string, IAutoMoviePartPort> = { base: { frame: identity, accepts: "both" }, mount: { frame: identity, accepts: "base" }, runnerMount: { frame: identity, accepts: "base" }, bootMount: { frame: bootAt, accepts: "base" } };
  for (const [name, site] of Object.entries(sites)) ports[name] = { frame: site.frame, accepts: "support" };
  const frame = AutoMovieArchetypePart.frame(ports, sites);
  return AutoMovieArchetypePart.assemble({ base: "frame", uses: { frame: AutoMovieArchetypePart.use(frame), runner: AutoMovieArchetypePart.use(runner), boot: AutoMovieArchetypePart.use(boot) }, joins: { runner: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "runnerMount"), AutoMovieArchetypePart.ref("runner", "base")), boot: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("frame", "bootMount"), AutoMovieArchetypePart.ref("boot", "base"), [0, 90]) }, controls: { ankle: { joint: "boot" } }, ports: { base: AutoMovieArchetypePart.ref("frame", "base"), ...Object.fromEntries(Object.keys(sites).map((n) => [n, AutoMovieArchetypePart.ref("frame", n)])) }, sites: Object.fromEntries(Object.keys(sites).map((n) => [n, AutoMovieArchetypePart.ref("frame", n)])), totalKg: massKg });
}


