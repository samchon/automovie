import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartPort } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeBar } from "../../../primitives/shapes/AutoMovieArchetypeBar";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** Declare a transition rack bay as a bar on four splayed legs. */
export function declareTransitionRackPart(input: {
  readonly length?: M; readonly height?: M; readonly barDiameter?: M; readonly legDiameter?: M;
  readonly spread?: M; readonly massKg?: M; readonly colors?: Readonly<Partial<Record<"frame", string>>>;
} = {}): IAutoMoviePartAssembly {
  const length = input.length ?? 1.5;
  const height = input.height ?? 0.8;
  const barDiameter = input.barDiameter ?? 0.05;
  const legDiameter = input.legDiameter ?? barDiameter;
  const spread = input.spread ?? 0.25;
  const massKg = input.massKg ?? 15;
  const color = input.colors?.frame ?? "#9aa1a6";
  const barR = AutoMovieArchetypeMeasure.product([0.5, barDiameter]);
  const legR = AutoMovieArchetypeMeasure.product([0.5, legDiameter]);
  const axisY = AutoMovieArchetypeMeasure.difference(height, barR);
  const halfLen = AutoMovieArchetypeMeasure.product([0.5, length]);
  const footSpread = AutoMovieArchetypeMeasure.product([spread, AutoMovieArchetypeMeasure.ratio(AutoMovieArchetypeMeasure.difference(axisY, legR), axisY)]);
  const steel = { material: "steel", color, weight: { type: "allocated" as const } };
  const bar = AutoMovieArchetypeBar.between({ matter: steel, from: [AutoMovieArchetypeMeasure.difference(0, halfLen), axisY, 0], to: [halfLen, axisY, 0], radius: barR });
  const uses: Record<string, ReturnType<typeof AutoMovieArchetypePart.use>> = { bar: AutoMovieArchetypePart.use(bar) };
  const joins: Record<string, ReturnType<typeof AutoMovieArchetypePart.fixed>> = {
    bar: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "mount"), AutoMovieArchetypePart.ref("bar", "base")),
  };
  for (const xSign of [-1, 1] as const) for (const zSign of [-1, 1] as const) {
    const x = AutoMovieArchetypeMeasure.product([xSign, halfLen]);
    const footZ = AutoMovieArchetypeMeasure.product([zSign, footSpread]);
    const leg = AutoMovieArchetypeBar.between({ matter: steel, from: [x, legR, footZ], to: [x, axisY, 0], radius: legR });
    const key = `${xSign < 0 ? "left" : "right"}_${zSign > 0 ? "front" : "back"}`;
    uses[key] = AutoMovieArchetypePart.use(leg);
    joins[key] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "mount"), AutoMovieArchetypePart.ref(key, "base"));
  }
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const site = AutoMovieArchetypeContact.face({ frame: AutoMovieArchetypeLocalFrame.turns([0, height, 0], []), width: length, depth: barDiameter });
  const ports: Record<string, IAutoMoviePartPort> = { base: { frame: identity, accepts: "both" }, mount: { frame: identity, accepts: "base" }, bar: { frame: site.frame, accepts: "support" } };
  const frame = AutoMovieArchetypePart.frame(ports, { bar: site });
  return AutoMovieArchetypePart.assemble({
    base: "frame",
    uses: { frame: AutoMovieArchetypePart.use(frame), ...uses },
    joins,
    ports: { base: AutoMovieArchetypePart.ref("frame", "base"), bar: AutoMovieArchetypePart.ref("frame", "bar") },
    sites: { bar: AutoMovieArchetypePart.ref("frame", "bar") },
    totalKg: massKg,
  });
}
