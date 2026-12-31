import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartPort } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeBlock } from "../../../primitives/shapes/AutoMovieArchetypeBlock";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** Declare an ice hockey stick as a rectangular shaft and flat blade along X. */
export function declareIceHockeyStickPart(input: {
  readonly length?: M;
  readonly head?: M;
  readonly reach?: M;
  readonly width?: M;
  readonly depth?: M;
  readonly bladeThickness?: M;
  readonly curve?: M;
  readonly lie?: M;
  readonly neck?: M;
  readonly massKg?: M;
  readonly hand?: "left" | "right";
  readonly colors?: Readonly<Partial<Record<"blade" | "shaft", string>>>;
} = {}): IAutoMoviePartAssembly {
  const length = input.length ?? 1.6;
  const head = input.head ?? 0.07;
  const reach = input.reach ?? 0.3;
  const width = input.width ?? 0.028;
  const depth = input.depth ?? 0.022;
  const bladeThickness = input.bladeThickness ?? 0.015;
  const curve = input.curve ?? 0.02;
  const neck = input.neck ?? 0.1;
  const massKg = input.massKg ?? 0.4;
  const toe = input.hand === "right" ? -1 : 1;
  const colors = { blade: "#1d1d1d", shaft: "#d8d8d8", ...input.colors };
  const shaftLen = AutoMovieArchetypeMeasure.difference(length, neck);
  const blade = AutoMovieArchetypeBlock.part({ matter: { material: "composite", color: colors.blade, weight: { type: "allocated" } }, width: reach, height: head, depth: bladeThickness });
  const shaft = AutoMovieArchetypeBlock.part({ matter: { material: "composite", color: colors.shaft, weight: { type: "allocated" } }, width, height: shaftLen, depth });
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const bladeAt = AutoMovieArchetypeLocalFrame.turns([AutoMovieArchetypeMeasure.product([toe * 0.5, reach]), 0, 0], []);
  const shaftAt = AutoMovieArchetypeLocalFrame.turns([0, neck, 0], []);
  const grip = AutoMovieArchetypeContact.grip({ frame: AutoMovieArchetypeLocalFrame.facing([0, AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([neck, length])]), 0], [0, 0, 1], [0, 1, 0]), length: shaftLen, radius: AutoMovieArchetypeMeasure.product([0.5, depth]) });
  const bladeSite = AutoMovieArchetypeContact.face({ frame: AutoMovieArchetypeLocalFrame.facing([AutoMovieArchetypeMeasure.product([toe * 0.5, reach]), AutoMovieArchetypeMeasure.product([0.5, head]), AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.product([0.5, bladeThickness]), AutoMovieArchetypeMeasure.product([0.25, curve])])], [0, 0, 1], [toe, 0, 0]), width: reach, depth: head });
  const ports: Record<string, IAutoMoviePartPort> = {
    base: { frame: identity, accepts: "both" }, bladeMount: { frame: bladeAt, accepts: "base" }, shaftMount: { frame: shaftAt, accepts: "base" },
    grip: { frame: grip.frame, accepts: "support" }, blade: { frame: bladeSite.frame, accepts: "support" },
  };
  const frame = AutoMovieArchetypePart.frame(ports, { grip, blade: bladeSite });
  return AutoMovieArchetypePart.assemble({
    base: "frame",
    uses: { frame: AutoMovieArchetypePart.use(frame), blade: AutoMovieArchetypePart.use(blade), shaft: AutoMovieArchetypePart.use(shaft) },
    joins: {
      blade: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "bladeMount"), AutoMovieArchetypePart.ref("blade", "base")),
      shaft: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "shaftMount"), AutoMovieArchetypePart.ref("shaft", "base")),
    },
    ports: { base: AutoMovieArchetypePart.ref("frame", "base"), grip: AutoMovieArchetypePart.ref("frame", "grip"), blade: AutoMovieArchetypePart.ref("frame", "blade") },
    sites: { grip: AutoMovieArchetypePart.ref("frame", "grip"), blade: AutoMovieArchetypePart.ref("frame", "blade") },
    totalKg: massKg,
  });
}
