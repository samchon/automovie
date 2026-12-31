import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartPort } from "@automovie/interface";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeBar } from "../../../primitives/shapes/AutoMovieArchetypeBar";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";
type M = IAutoMovieModelDeclaration.IExpression<string>;
/** Declare a lariat as a loop, hondo, spoke and coils with close slide control. */
export function declareLariatPart(input: { readonly length?: M; readonly diameter?: M; readonly loop?: M; readonly spoke?: M; readonly hondoLength?: M; readonly coilRadius?: M; readonly slack?: M; readonly holdLength?: M; readonly turns?: number; readonly lengths?: number; readonly massKg?: M; readonly matter?: unknown; readonly colors?: Readonly<Partial<Record<"hondo" | "rope", string>>> } = {}): IAutoMoviePartAssembly {
  const diameter = input.diameter ?? 0.009525, loop = input.loop ?? 1.2, spoke = input.spoke ?? 0.9, hondoLength = input.hondoLength ?? 0.06, coilRadius = input.coilRadius ?? 0.18, slack = input.slack ?? 0.1, holdLength = input.holdLength ?? 0.12, massKg = input.massKg ?? 0.6;
  const colors = { hondo: "#b09a70", rope: "#c9b48a", ...input.colors };
  const radius = AutoMovieArchetypeMeasure.product([0.5, diameter]);
  const loopRadius = AutoMovieArchetypeMeasure.product([0.5, loop]);
  const hondoRadius = AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.difference(hondoLength, diameter)]);
  const closeTravel = AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.difference(loop, hondoLength)]);
  const handZ = AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([loop, hondoLength])]), spoke]);
  const coilZ = AutoMovieArchetypeMeasure.sum([handZ, AutoMovieArchetypeMeasure.sum([slack, coilRadius])]);
  const hondoY = AutoMovieArchetypeMeasure.sum([hondoRadius, radius]);
  const tailZ = AutoMovieArchetypeMeasure.sum([loopRadius, AutoMovieArchetypeMeasure.product([0.5, hondoLength])]);
  const rope = { material: "fabric", color: colors.rope, weight: { type: "allocated" as const } };
  const loopBody = AutoMovieArchetypeTurned.torus({ matter: rope, radius: loopRadius, tube: radius });
  const hondo = AutoMovieArchetypeTurned.torus({ matter: { material: "fabric", color: colors.hondo, weight: { type: "allocated" } }, radius: hondoRadius, tube: radius });
  const coilsBody = AutoMovieArchetypeTurned.torus({ matter: rope, radius: coilRadius, tube: AutoMovieArchetypeMeasure.product([input.turns ?? 5, radius]) });
  const strand = AutoMovieArchetypeBar.between({ matter: rope, from: [0, radius, tailZ], to: [0, radius, handZ], radius });
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const hondoAt = AutoMovieArchetypeLocalFrame.turns([0, hondoY, loopRadius], []);
  const coilsAt = AutoMovieArchetypeLocalFrame.turns([0, radius, coilZ], []);
  const loopSite = AutoMovieArchetypeContact.round({ frame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []), radius: loopRadius });
  const hondoSite = AutoMovieArchetypeContact.point({ frame: hondoAt });
  const eyeSite = AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.facing([0, hondoY, loopRadius], [0, 0, 1], [1, 0, 0]) });
  const tailSite = AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([0, hondoY, tailZ], []) });
  const spokeSite = AutoMovieArchetypeContact.grip({ frame: AutoMovieArchetypeLocalFrame.turns([0, radius, handZ], []), length: holdLength, radius: diameter });
  const coilsSite = AutoMovieArchetypeContact.grip({ frame: AutoMovieArchetypeLocalFrame.turns([0, radius, coilZ], []), length: holdLength, radius: AutoMovieArchetypeMeasure.product([input.turns ?? 5, radius]) });
  const sites = { loop: loopSite, hondo: hondoSite, eye: eyeSite, tail: tailSite, spoke: spokeSite, coils: coilsSite };
  const ports: Record<string, IAutoMoviePartPort> = { base: { frame: identity, accepts: "both" }, loopMount: { frame: identity, accepts: "base" }, hondoMount: { frame: hondoAt, accepts: "both" }, coilsMount: { frame: coilsAt, accepts: "base" }, strandMount: { frame: identity, accepts: "base" } };
  for (const [name, site] of Object.entries(sites)) ports[name] = { frame: site.frame, accepts: "support" };
  const frame = AutoMovieArchetypePart.frame(ports, sites);
  return AutoMovieArchetypePart.assemble({ base: "frame", uses: { frame: AutoMovieArchetypePart.use(frame), loop: AutoMovieArchetypePart.use(loopBody), hondo: AutoMovieArchetypePart.use(hondo), coils: AutoMovieArchetypePart.use(coilsBody), strand: AutoMovieArchetypePart.use(strand) }, joins: { loop: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "loopMount"), AutoMovieArchetypePart.ref("loop", "base")), coils: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "coilsMount"), AutoMovieArchetypePart.ref("coils", "base")), strand: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "strandMount"), AutoMovieArchetypePart.ref("strand", "base")), hondo: AutoMovieArchetypePart.slide(AutoMovieArchetypePart.ref("frame", "hondoMount"), AutoMovieArchetypePart.ref("hondo", "base"), [0, closeTravel]) }, controls: { close: { joint: "hondo" } }, ports: { base: AutoMovieArchetypePart.ref("frame", "base"), ...Object.fromEntries(Object.keys(sites).map((n) => [n, AutoMovieArchetypePart.ref("frame", n)])) }, sites: Object.fromEntries(Object.keys(sites).map((n) => [n, AutoMovieArchetypePart.ref("frame", n)])), totalKg: massKg });
}

