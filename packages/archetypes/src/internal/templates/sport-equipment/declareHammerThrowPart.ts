import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeBar } from "../../../primitives/shapes/AutoMovieArchetypeBar";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** Declare a throwing hammer as a measured head on a steel wire with braces and grip. */
export function declareHammerThrowPart(input: {
  readonly kind?: "men" | "women";
  readonly diameter?: M;
  readonly length?: M;
  readonly handleDiameter?: M;
  readonly handleWidth?: M;
  readonly handleDepth?: M;
  readonly braceDiameter?: M;
  readonly wireDiameter?: M;
  readonly massKg?: M;
  readonly material?: string;
  readonly colors?: Readonly<Partial<Record<"head" | "wire" | "handle", string>>>;
  readonly drawing?: IAutoMoviePartLeaf["drawing"];
} = {}): IAutoMoviePartAssembly {
  const kind = input.kind ?? "men";
  const length = input.length ?? (kind === "men" ? 1.215 : 1.195);
  const diameter = input.diameter ?? (kind === "men" ? 0.12 : 0.1025);
  const handleDiameter = input.handleDiameter ?? 0.012;
  const handleWidth = input.handleWidth ?? 0.11;
  const handleDepth = input.handleDepth ?? 0.1;
  const braceDiameter = input.braceDiameter ?? 0.008;
  const wireDiameter = input.wireDiameter ?? 0.003;
  const massKg = input.massKg ?? (kind === "men" ? 7.26 : 4);
  const colors = { head: "#4a4d52", wire: "#8a8d91", handle: "#2c2f33", ...input.colors };
  const radius = AutoMovieArchetypeMeasure.product([0.5, diameter]);
  const grip = AutoMovieArchetypeMeasure.product([0.5, handleDiameter]);
  const loopY = AutoMovieArchetypeMeasure.difference(length, handleDepth);
  const topY = AutoMovieArchetypeMeasure.sum([length, grip]);
  const halfWidth = AutoMovieArchetypeMeasure.product([0.5, handleWidth]);
  const negHalfWidth = AutoMovieArchetypeMeasure.product([-0.5, handleWidth]);
  const steel = (color: string) => ({
    material: "steel",
    color,
    weight: { type: "density" as const, kgPerM3: 7850 },
  });
  const head = AutoMovieArchetypeTurned.ball({
    matter: input.material === undefined
      ? { material: "iron", color: colors.head, weight: { type: "allocated" } }
      : { material: input.material, color: colors.head, weight: { type: "allocated" } },
    radius,
    ...(input.drawing === undefined ? {} : { drawing: input.drawing }),
  });
  const wire = AutoMovieArchetypeBar.between({
    matter: steel(colors.wire),
    from: [0, diameter, 0],
    to: [0, loopY, 0],
    radius: AutoMovieArchetypeMeasure.product([0.5, wireDiameter]),
  });
  const leftBrace = AutoMovieArchetypeBar.between({
    matter: steel(colors.handle),
    from: [0, loopY, 0],
    to: [negHalfWidth, topY, 0],
    radius: AutoMovieArchetypeMeasure.product([0.5, braceDiameter]),
  });
  const rightBrace = AutoMovieArchetypeBar.between({
    matter: steel(colors.handle),
    from: [0, loopY, 0],
    to: [halfWidth, topY, 0],
    radius: AutoMovieArchetypeMeasure.product([0.5, braceDiameter]),
  });
  const handle = AutoMovieArchetypeBar.between({
    matter: steel(colors.handle),
    from: [negHalfWidth, topY, 0],
    to: [halfWidth, topY, 0],
    radius: grip,
  });
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const gripSite = AutoMovieArchetypeContact.grip({ frame: identity, length: handleWidth, radius: grip });
  const headPoint = AutoMovieArchetypeContact.point({
    frame: AutoMovieArchetypeLocalFrame.facing([0, radius, 0], [0, -1, 0], [1, 0, 0]),
  });
  const tip = AutoMovieArchetypeContact.point({
    frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, -1, 0], [1, 0, 0]),
  });
  const frame = AutoMovieArchetypePart.frame(
    {
      base: { frame: identity, accepts: "both" },
      mount: { frame: identity, accepts: "base" },
      grip: { frame: gripSite.frame, accepts: "support" },
      head: { frame: headPoint.frame, accepts: "support" },
      tip: { frame: tip.frame, accepts: "support" },
    },
    { grip: gripSite, head: headPoint, tip },
  );
  return AutoMovieArchetypePart.assemble({
    base: "frame",
    uses: {
      frame: AutoMovieArchetypePart.use(frame),
      head: AutoMovieArchetypePart.use(head),
      wire: AutoMovieArchetypePart.use(wire),
      leftBrace: AutoMovieArchetypePart.use(leftBrace),
      rightBrace: AutoMovieArchetypePart.use(rightBrace),
      handle: AutoMovieArchetypePart.use(handle),
    },
    joins: Object.fromEntries(
      ["head", "wire", "leftBrace", "rightBrace", "handle"].map((name) => [
        name,
        AutoMovieArchetypePart.fixed(
          AutoMovieArchetypePart.ref("frame", "mount"),
          AutoMovieArchetypePart.ref(name, "base"),
        ),
      ]),
    ),
    ports: {
      base: AutoMovieArchetypePart.ref("frame", "base"),
      grip: AutoMovieArchetypePart.ref("frame", "grip"),
      head: AutoMovieArchetypePart.ref("frame", "head"),
      tip: AutoMovieArchetypePart.ref("frame", "tip"),
    },
    sites: {
      grip: AutoMovieArchetypePart.ref("frame", "grip"),
      head: AutoMovieArchetypePart.ref("frame", "head"),
      tip: AutoMovieArchetypePart.ref("frame", "tip"),
    },
    totalKg: massKg,
  });
}
