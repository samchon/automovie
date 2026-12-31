import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartPort } from "@automovie/interface";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeBar } from "../../../primitives/shapes/AutoMovieArchetypeBar";
type M = IAutoMovieModelDeclaration.IExpression<string>;
/** Declare a vaulting pole as a round bar with hand and plant sites. */
export function declareVaultingPolePart(input: { readonly series?: "235" | "305" | "520"; readonly length?: M; readonly diameter?: M; readonly hold?: M; readonly spacing?: M; readonly handLength?: M; readonly massKg?: M; readonly colors?: Readonly<Partial<Record<"pole", string>>> } = {}): IAutoMoviePartAssembly {
  const series = { "235": 7 * 0.3048 + 8 * 0.0254, "305": 10 * 0.3048, "520": 17 * 0.3048 + 0.0254 }[input.series ?? "235"];
  const length = input.length ?? series, diameter = input.diameter ?? 0.03, hold = input.hold ?? 0.1, spacing = input.spacing ?? 0.45, handLength = input.handLength ?? 0.1, massKg = input.massKg ?? 1.5;
  const radius = AutoMovieArchetypeMeasure.product([0.5, diameter]);
  const topY = AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.difference(length, hold), AutoMovieArchetypeMeasure.product([0.5, handLength]));
  const lowY = AutoMovieArchetypeMeasure.difference(topY, spacing);
  const pole = AutoMovieArchetypeBar.straight({ matter: { material: "composite", color: input.colors?.pole ?? "#d8c23a", weight: { type: "allocated" } }, length, radius });
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const tip = AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, -1, 0], [1, 0, 0]) });
  const topGrip = AutoMovieArchetypeContact.grip({ frame: AutoMovieArchetypeLocalFrame.facing([0, topY, 0], [0, 0, -1], [0, 1, 0]), length: handLength, radius });
  const lowerGrip = AutoMovieArchetypeContact.grip({ frame: AutoMovieArchetypeLocalFrame.facing([0, lowY, 0], [0, 0, -1], [0, 1, 0]), length: handLength, radius });
  const shaftGrip = AutoMovieArchetypeContact.grip({ frame: AutoMovieArchetypeLocalFrame.facing([0, AutoMovieArchetypeMeasure.product([0.5, length]), 0], [0, 0, -1], [0, 1, 0]), length, radius });
  const sites = { tip, topGrip, lowerGrip, shaftGrip };
  const ports: Record<string, IAutoMoviePartPort> = { base: { frame: identity, accepts: "both" }, mount: { frame: identity, accepts: "base" } };
  for (const [name, site] of Object.entries(sites)) ports[name] = { frame: site.frame, accepts: "support" };
  const frame = AutoMovieArchetypePart.frame(ports, sites);
  return AutoMovieArchetypePart.assemble({ base: "frame", uses: { frame: AutoMovieArchetypePart.use(frame), pole: AutoMovieArchetypePart.use(pole) }, joins: { pole: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "mount"), AutoMovieArchetypePart.ref("pole", "base")) }, ports: { base: AutoMovieArchetypePart.ref("frame", "base"), ...Object.fromEntries(Object.keys(sites).map((n) => [n, AutoMovieArchetypePart.ref("frame", n)])) }, sites: Object.fromEntries(Object.keys(sites).map((n) => [n, AutoMovieArchetypePart.ref("frame", n)])), totalKg: massKg });
}
