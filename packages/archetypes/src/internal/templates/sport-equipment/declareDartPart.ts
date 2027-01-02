import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypePlate } from "../../../primitives/shapes/AutoMovieArchetypePlate";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** Declare a steel-tipped dart with stem, barrel, needle and four plate vanes. */
export function declareDartPart(input: {
  readonly length?: M;
  readonly pointLength?: M;
  readonly barrelLength?: M;
  readonly barrelDiameter?: M;
  readonly flightWidth?: M;
  readonly massKg?: M;
  readonly build?: {
    readonly needle?: number;
    readonly stem?: number;
    readonly flight?: { readonly long?: number; readonly thick?: number; readonly edge?: readonly { readonly out: number; readonly up: number }[] };
  };
  readonly colors?: Readonly<Partial<Record<"point" | "barrel" | "stem" | "flight", string>>>;
} = {}): IAutoMoviePartAssembly {
  const length = input.length ?? 0.1525;
  const pointLength = input.pointLength ?? 0.032;
  const barrelLength = input.barrelLength ?? 0.0495;
  const barrelDiameter = input.barrelDiameter ?? 0.00673;
  const flightWidth = input.flightWidth ?? 0.04;
  const massKg = input.massKg ?? 0.022;
  const needle = input.build?.needle ?? 0.35;
  const stem = input.build?.stem ?? 0.7;
  const long = input.build?.flight?.long ?? 1.1;
  const thick = input.build?.flight?.thick ?? 0.008;
  const edge = input.build?.flight?.edge ?? [{ out: 0.6, up: 0 }, { out: 1, up: 0.3 }, { out: 1, up: 0.55 }];
  const colors = { point: "#c3c7cc", barrel: "#7d8288", stem: "#1d1f22", flight: "#b3261e", ...input.colors };
  const front = AutoMovieArchetypeMeasure.difference(length, pointLength);
  const rear = AutoMovieArchetypeMeasure.difference(front, barrelLength);
  const barrelRadius = AutoMovieArchetypeMeasure.product([0.5, barrelDiameter]);
  const needleRadius = AutoMovieArchetypeMeasure.product([0.5 * needle, barrelDiameter]);
  const stemRadius = AutoMovieArchetypeMeasure.product([0.5 * stem, barrelDiameter]);
  const vaneLength = AutoMovieArchetypeMeasure.product([long, flightWidth]);
  const vaneThick = AutoMovieArchetypeMeasure.product([thick, flightWidth]);
  const stemBody = AutoMovieArchetypeTurned.solid({
    matter: { material: "plastic", color: colors.stem, weight: { type: "allocated" } },
    stations: [{ y: 0, radius: stemRadius }, { y: rear, radius: stemRadius }],
  });
  const barrel = AutoMovieArchetypeTurned.solid({
    matter: { material: "steel", color: colors.barrel, weight: { type: "allocated" } },
    stations: [{ y: 0, radius: barrelRadius }, { y: barrelLength, radius: barrelRadius }],
  });
  const needleBody = AutoMovieArchetypeTurned.solid({
    matter: { material: "steel", color: colors.point, weight: { type: "allocated" } },
    stations: [{ y: 0, radius: needleRadius }, { y: pointLength, radius: 0 }],
  });
  const outline = [
    { x: 0, y: 0 },
    ...edge.map(({ out, up }) => ({
      x: AutoMovieArchetypeMeasure.product([0.5 * out, flightWidth]),
      y: AutoMovieArchetypeMeasure.product([up, vaneLength]),
    })),
    { x: 0, y: vaneLength },
  ];
  const vane = AutoMovieArchetypePlate.part({
    matter: { material: "plastic", color: colors.flight, weight: { type: "allocated" } },
    outline,
    thickness: vaneThick,
  });
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const ports: Record<string, import("@automovie/interface").IAutoMoviePartPort> = {
    base: { frame: identity, accepts: "base" },
    mount: { frame: identity, accepts: "support" },
    stemMount: { frame: identity, accepts: "support" },
    barrelMount: { frame: AutoMovieArchetypeLocalFrame.turns([0, rear, 0], []), accepts: "support" },
    needleMount: { frame: AutoMovieArchetypeLocalFrame.turns([0, front, 0], []), accepts: "support" },
  };
  for (let i = 0; i < 4; ++i)
    ports[`vane${i}Mount`] = { frame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], [{ axis: "y", degrees: i * 90 }]), accepts: "support" };
  const grip = AutoMovieArchetypeContact.grip({
    frame: AutoMovieArchetypeLocalFrame.facing([0, AutoMovieArchetypeMeasure.sum([rear, AutoMovieArchetypeMeasure.product([0.5, barrelLength])]), 0], [0, 0, -1], [0, 1, 0]),
    length: barrelLength,
    radius: barrelRadius,
  });
  const tip = AutoMovieArchetypeContact.point({
    frame: AutoMovieArchetypeLocalFrame.turns([0, length, 0], []),
  });
  const tail = AutoMovieArchetypeContact.point({
    frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, -1, 0], [1, 0, 0]),
  });
  const frame = AutoMovieArchetypePart.frame(
    {
      ...ports,
      grip: { frame: grip.frame, accepts: "support" },
      tip: { frame: tip.frame, accepts: "support" },
      tail: { frame: tail.frame, accepts: "support" },
    },
    { grip, tip, tail },
  );
  const uses: Record<string, ReturnType<typeof AutoMovieArchetypePart.use>> = {
    frame: AutoMovieArchetypePart.use(frame),
    stem: AutoMovieArchetypePart.use(stemBody),
    barrel: AutoMovieArchetypePart.use(barrel),
    needle: AutoMovieArchetypePart.use(needleBody),
  };
  const joins: Record<string, ReturnType<typeof AutoMovieArchetypePart.fixed>> = {
    stem: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "stemMount"), AutoMovieArchetypePart.ref("stem", "base")),
    barrel: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "barrelMount"), AutoMovieArchetypePart.ref("barrel", "base")),
    needle: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "needleMount"), AutoMovieArchetypePart.ref("needle", "base")),
  };
  for (let i = 0; i < 4; ++i) {
    uses[`vane${i}`] = AutoMovieArchetypePart.use(vane);
    joins[`vane${i}`] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", `vane${i}Mount`), AutoMovieArchetypePart.ref(`vane${i}`, "base"));
  }
  return AutoMovieArchetypePart.assemble({
    base: "frame",
    uses,
    joins,
    ports: {
      base: AutoMovieArchetypePart.ref("frame", "base"),
      grip: AutoMovieArchetypePart.ref("frame", "grip"),
      tip: AutoMovieArchetypePart.ref("frame", "tip"),
      tail: AutoMovieArchetypePart.ref("frame", "tail"),
    },
    sites: {
      grip: AutoMovieArchetypePart.ref("frame", "grip"),
      tip: AutoMovieArchetypePart.ref("frame", "tip"),
      tail: AutoMovieArchetypePart.ref("frame", "tail"),
    },
    totalKg: massKg,
  });
}


