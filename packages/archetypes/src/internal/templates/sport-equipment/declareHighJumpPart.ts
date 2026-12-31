import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartPort } from "@automovie/interface";

import { declareCrossbarPart } from "./declareCrossbarPart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeBlock } from "../../../primitives/shapes/AutoMovieArchetypeBlock";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** Declare high-jump or pole-vault standards with crossbar and optional box. */
export function declareHighJumpPart(input: {
  readonly kind?: "highJump" | "poleVault"; readonly height?: M; readonly span?: M; readonly setback?: M;
  readonly length?: M; readonly diameter?: M; readonly barKg?: M; readonly massKg?: M;
  readonly holds?: "supports" | "pegs"; readonly box?: boolean; readonly crossbar?: boolean;
  readonly colors?: Readonly<Partial<Record<"upright" | "bar" | "end" | "box", string>>>;
} = {}): IAutoMoviePartAssembly {
  const kind = input.kind ?? "highJump";
  const stock = kind === "poleVault" ? { height: 2, span: 4.5, setback: 0.4, mass: 58, holds: "pegs" as const, box: true } : { height: 1, span: 4.04, setback: 0, mass: 18, holds: "supports" as const, box: false };
  const height = input.height ?? stock.height;
  const span = input.span ?? stock.span;
  const setback = input.setback ?? stock.setback;
  const diameter = input.diameter ?? 0.03;
  const barKg = input.barKg ?? (kind === "poleVault" ? 1.8 : 2);
  const massKg = input.massKg ?? stock.mass;
  const holds = input.holds ?? stock.holds;
  const hasBox = input.box ?? stock.box;
  const hasBar = input.crossbar ?? true;
  const colors = { upright: "#d8d2c4", bar: "#e8c547", end: "#2c2f33", box: "#4a4d52", ...input.colors };
  const uprightR = 0.025;
  const inside = AutoMovieArchetypeMeasure.product([0.5, span]);
  const standing = holds === "pegs" ? AutoMovieArchetypeMeasure.sum([inside, uprightR]) : inside;
  const barY = AutoMovieArchetypeMeasure.difference(height, AutoMovieArchetypeMeasure.product([0.5, diameter]));
  const baseWidth = 0.4;
  const baseLength = 0.8;
  const baseHeight = 0.1;
  const arrangements = [
    { side: "left" as const, x: standing },
    { side: "right" as const, x: AutoMovieArchetypeMeasure.difference(0, standing) },
  ];
  const uses: Record<string, ReturnType<typeof AutoMovieArchetypePart.use>> = {};
  const joins: Record<string, ReturnType<typeof AutoMovieArchetypePart.fixed>> = {};
  const ports: Record<string, IAutoMoviePartPort> = {
    base: { frame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []), accepts: "both" },
    mount: { frame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []), accepts: "base" },
  };
  for (const { side, x } of arrangements) {
    const foot = AutoMovieArchetypeBlock.part({ matter: { material: "aluminium", color: colors.upright, weight: { type: "allocated" } }, width: baseWidth, height: baseHeight, depth: baseLength });
    const upright = AutoMovieArchetypeTurned.solid({ matter: { material: "aluminium", color: colors.upright, weight: { type: "allocated" } }, stations: [{ y: 0, radius: uprightR }, { y: AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.difference(height, baseHeight), 0.02]), radius: uprightR }] });
    ports[`${side}FootMount`] = { frame: AutoMovieArchetypeLocalFrame.turns([x, 0, setback], []), accepts: "base" };
    ports[`${side}UprightMount`] = { frame: AutoMovieArchetypeLocalFrame.turns([x, baseHeight, setback], []), accepts: "base" };
    uses[`${side}Foot`] = AutoMovieArchetypePart.use(foot);
    uses[`${side}Upright`] = AutoMovieArchetypePart.use(upright);
    joins[`${side}Foot`] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", `${side}FootMount`), AutoMovieArchetypePart.ref(`${side}Foot`, "base"));
    joins[`${side}Upright`] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", `${side}UprightMount`), AutoMovieArchetypePart.ref(`${side}Upright`, "base"));
  }
  if (hasBox) {
    const boxLeaf = AutoMovieArchetypeBlock.part({ matter: { material: "aluminium", color: colors.box, weight: { type: "allocated" } }, width: 0.3, height: 0.2, depth: 1.1 });
    ports.boxMount = { frame: AutoMovieArchetypeLocalFrame.turns([0, -0.2, -0.1], []), accepts: "base" };
    uses.boxLeaf = AutoMovieArchetypePart.use(boxLeaf);
    joins.boxLeaf = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "boxMount"), AutoMovieArchetypePart.ref("boxLeaf", "base"));
  }
  const barSite = AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.facing([0, barY, setback], [0, 1, 0], [1, 0, 0]) });
  ports.bar = { frame: barSite.frame, accepts: "support" };
  if (hasBar) {
    const crossbar = declareCrossbarPart({ kind, length: input.length, diameter, barKg, colors: { bar: colors.bar } });
    ports.crossbarMount = { frame: AutoMovieArchetypeLocalFrame.turns([0, barY, setback], []), accepts: "base" };
    uses.crossbar = AutoMovieArchetypePart.use(crossbar);
    joins.crossbar = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "crossbarMount"), AutoMovieArchetypePart.ref("crossbar", "base"));
  }
  if (hasBox) ports.box = { frame: AutoMovieArchetypeLocalFrame.turns([0, -0.2, -0.1], []), accepts: "support" };
  const frame = AutoMovieArchetypePart.frame(ports, { bar: barSite });
  return AutoMovieArchetypePart.assemble({
    base: "frame",
    uses: { frame: AutoMovieArchetypePart.use(frame), ...uses },
    joins,
    ports: {
      base: AutoMovieArchetypePart.ref("frame", "base"),
      bar: hasBar ? AutoMovieArchetypePart.ref("crossbar", "bar") : AutoMovieArchetypePart.ref("frame", "bar"),
      ...(hasBox ? { box: AutoMovieArchetypePart.ref("frame", "box") } : {}),
    },
    sites: { bar: hasBar ? AutoMovieArchetypePart.ref("crossbar", "bar") : AutoMovieArchetypePart.ref("frame", "bar") },
    totalKg: hasBar ? AutoMovieArchetypeMeasure.sum([massKg, barKg]) : massKg,
  });
}

