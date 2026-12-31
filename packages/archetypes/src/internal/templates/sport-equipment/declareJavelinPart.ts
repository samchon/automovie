import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** Declare a javelin as a tapered shaft, steel head and cord grip along +Y. */
export function declareJavelinPart(input: {
  readonly kind?: "men" | "women";
  readonly length?: M;
  readonly diameter?: M;
  readonly balance?: M;
  readonly cordWidth?: M;
  readonly headLength?: M;
  readonly cordThickness?: M;
  readonly massKg?: M;
  readonly material?: string;
  readonly colors?: Readonly<Partial<Record<"head" | "shaft" | "cord", string>>>;
} = {}): IAutoMoviePartAssembly {
  const kind = input.kind ?? "men";
  const length = input.length ?? (kind === "men" ? 2.65 : 2.25);
  const diameter = input.diameter ?? (kind === "men" ? 0.0275 : 0.0225);
  const balance = input.balance ?? (kind === "men" ? 0.98 : 0.86);
  const headLength = input.headLength ?? 0.29;
  const cordWidth = input.cordWidth ?? (kind === "men" ? 0.155 : 0.145);
  const massKg = input.massKg ?? (kind === "men" ? 0.8 : 0.6);
  const colors = { head: "#8d9197", shaft: "#c9ccd1", cord: "#2c2f33", ...input.colors };
  const radius = AutoMovieArchetypeMeasure.product([0.5, diameter]);
  const tipRadius = 0.0015;
  const cordRadius = AutoMovieArchetypeMeasure.sum([radius, input.cordThickness ?? 0.003]);
  const head = AutoMovieArchetypeTurned.solid({
    matter: { material: "steel", color: colors.head, weight: { type: "allocated", share: 0.2 } },
    stations: [
      { y: 0, radius: tipRadius },
      { y: headLength, radius: AutoMovieArchetypeMeasure.product([0.79, radius]) },
    ],
  });
  const shaft = AutoMovieArchetypeTurned.solid({
    matter: { material: input.material ?? "composite", color: colors.shaft, weight: { type: "allocated", share: 0.8 } },
    stations: [
      { y: 0, radius: AutoMovieArchetypeMeasure.product([0.79, radius]) },
      { y: AutoMovieArchetypeMeasure.difference(balance, headLength), radius },
      { y: AutoMovieArchetypeMeasure.difference(length, headLength), radius: AutoMovieArchetypeMeasure.product([0.5, radius]) },
    ],
  });
  const cordLow = AutoMovieArchetypeMeasure.difference(balance, AutoMovieArchetypeMeasure.product([0.5, cordWidth]));
  const cord = AutoMovieArchetypeTurned.solid({
    matter: { material: "fabric", color: colors.cord, weight: { type: "drawing" } },
    stations: [
      { y: 0, radius: cordRadius },
      { y: cordWidth, radius: cordRadius },
    ],
  });
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const shaftAt = AutoMovieArchetypeLocalFrame.turns([0, headLength, 0], []);
  const cordAt = AutoMovieArchetypeLocalFrame.turns([0, cordLow, 0], []);
  const grip = AutoMovieArchetypeContact.grip({
    frame: AutoMovieArchetypeLocalFrame.facing([0, balance, 0], [0, 0, -1], [0, 1, 0]),
    length: cordWidth,
    radius: cordRadius,
  });
  const tip = AutoMovieArchetypeContact.point({
    frame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], [{ axis: "x", degrees: 180 }]),
  });
  const frame = AutoMovieArchetypePart.frame(
    {
      base: { frame: identity, accepts: "both" },
      headMount: { frame: identity, accepts: "base" },
      shaftMount: { frame: shaftAt, accepts: "base" },
      cordMount: { frame: cordAt, accepts: "base" },
      grip: { frame: grip.frame, accepts: "support" },
      tip: { frame: tip.frame, accepts: "support" },
    },
    { grip, tip },
  );
  return AutoMovieArchetypePart.assemble({
    base: "frame",
    uses: {
      frame: AutoMovieArchetypePart.use(frame),
      head: AutoMovieArchetypePart.use(head),
      shaft: AutoMovieArchetypePart.use(shaft),
      cord: AutoMovieArchetypePart.use(cord),
    },
    joins: {
      head: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "headMount"), AutoMovieArchetypePart.ref("head", "base")),
      shaft: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "shaftMount"), AutoMovieArchetypePart.ref("shaft", "base")),
      cord: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "cordMount"), AutoMovieArchetypePart.ref("cord", "base")),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("frame", "base"),
      grip: AutoMovieArchetypePart.ref("frame", "grip"),
      tip: AutoMovieArchetypePart.ref("frame", "tip"),
    },
    sites: {
      grip: AutoMovieArchetypePart.ref("frame", "grip"),
      tip: AutoMovieArchetypePart.ref("frame", "tip"),
    },
    totalKg: massKg,
  });
}
