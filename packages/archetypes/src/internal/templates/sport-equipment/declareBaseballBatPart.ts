import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartPort } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** Declare a wooden baseball bat as a tapered turned body with grip and striking sites. */
export function declareBaseballBatPart(input: {
  readonly model?: "s154" | "s155" | "t153" | "t156";
  readonly length?: M;
  readonly diameter?: M;
  readonly handleDiameter?: M;
  readonly tipDiameter?: M;
  readonly handleLength?: M;
  readonly barrelLength?: M;
  readonly knobDiameter?: M;
  readonly knobLength?: M;
  readonly sweet?: M;
  readonly tipLength?: M;
  readonly hands?: M;
  readonly massKg?: M;
  readonly colors?: Readonly<Partial<Record<"wood", string>>>;
} = {}): IAutoMoviePartAssembly {
  const models = {
    s154: { length: 35.2, mass: 33.9 },
    s155: { length: 35.1, mass: 34 },
    t153: { length: 35.2, mass: 34 },
    t156: { length: 35.1, mass: 34.5 },
  } as const;
  const model = models[input.model ?? "s154"];
  const length = input.length ?? model.length * AutoMovieArchetypeUnits.INCH;
  const diameter = input.diameter ?? 0.065;
  const handleDiameter = input.handleDiameter ?? 0.024;
  const tipDiameter = input.tipDiameter ?? diameter;
  const knobDiameter = input.knobDiameter ?? 2 * AutoMovieArchetypeUnits.INCH;
  const knobLength = input.knobLength ?? 0.02;
  const handleLength = input.handleLength ?? AutoMovieArchetypeMeasure.product([0.3, length]);
  const barrelLength = input.barrelLength ?? 10 * AutoMovieArchetypeUnits.INCH;
  const sweet = input.sweet ?? 5.5 * AutoMovieArchetypeUnits.INCH;
  const tipLength = input.tipLength ?? 0.02;
  const hands = input.hands ?? AutoMovieArchetypeMeasure.difference(handleLength, knobLength);
  const massKg = input.massKg ?? model.mass * AutoMovieArchetypeUnits.OUNCE;
  const slim = AutoMovieArchetypeMeasure.product([0.5, handleDiameter]);
  const thick = AutoMovieArchetypeMeasure.product([0.5, diameter]);
  const barrel = AutoMovieArchetypeMeasure.difference(length, barrelLength);
  const tipStart = AutoMovieArchetypeMeasure.difference(length, tipLength);
  const woodColor = input.colors?.wood ?? "#c99a63";
  const bat = AutoMovieArchetypeTurned.solid({
    matter: { material: "wood", color: woodColor, weight: { type: "allocated" } },
    stations: [
      { y: 0, radius: AutoMovieArchetypeMeasure.product([0.5, knobDiameter]) },
      { y: knobLength, radius: AutoMovieArchetypeMeasure.product([0.5, knobDiameter]) },
      { y: handleLength, radius: slim },
      { y: barrel, radius: thick },
      { y: tipStart, radius: thick },
      { y: length, radius: AutoMovieArchetypeMeasure.product([0.5, tipDiameter]) },
    ],
  });
  const held = (middle: number, share: number) => AutoMovieArchetypeContact.grip({
    frame: AutoMovieArchetypeLocalFrame.facing(
      [0, AutoMovieArchetypeMeasure.sum([knobLength, AutoMovieArchetypeMeasure.product([middle, hands])]), 0],
      [0, 0, -1],
      [0, 1, 0],
    ),
    length: AutoMovieArchetypeMeasure.product([share, hands]),
    radius: slim,
  });
  const grip = held(0.5, 1);
  const primaryGrip = held(0.75, 0.5);
  const supportGrip = held(0.25, 0.5);
  const face = AutoMovieArchetypeContact.point({
    frame: AutoMovieArchetypeLocalFrame.facing(
      [0, AutoMovieArchetypeMeasure.difference(length, sweet), thick],
      [0, 0, 1],
      [1, 0, 0],
    ),
  });
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const ports: Record<string, IAutoMoviePartPort> = {
    base: { frame: identity, accepts: "both" },
    mount: { frame: identity, accepts: "base" },
    grip: { frame: grip.frame, accepts: "support" },
    primaryGrip: { frame: primaryGrip.frame, accepts: "support" },
    supportGrip: { frame: supportGrip.frame, accepts: "support" },
    face: { frame: face.frame, accepts: "support" },
  };
  const frame = AutoMovieArchetypePart.frame(ports, { grip, primaryGrip, supportGrip, face });
  return AutoMovieArchetypePart.assemble({
    base: "frame",
    uses: { frame: AutoMovieArchetypePart.use(frame), bat: AutoMovieArchetypePart.use(bat) },
    joins: { bat: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "mount"), AutoMovieArchetypePart.ref("bat", "base")) },
    ports: {
      base: AutoMovieArchetypePart.ref("frame", "base"),
      grip: AutoMovieArchetypePart.ref("frame", "grip"),
      primaryGrip: AutoMovieArchetypePart.ref("frame", "primaryGrip"),
      supportGrip: AutoMovieArchetypePart.ref("frame", "supportGrip"),
      face: AutoMovieArchetypePart.ref("frame", "face"),
    },
    sites: {
      grip: AutoMovieArchetypePart.ref("frame", "grip"),
      primaryGrip: AutoMovieArchetypePart.ref("frame", "primaryGrip"),
      supportGrip: AutoMovieArchetypePart.ref("frame", "supportGrip"),
      face: AutoMovieArchetypePart.ref("frame", "face"),
    },
    totalKg: massKg,
  });
}
