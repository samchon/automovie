import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartPort } from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";
import { SPORT_DRAWINGS } from "./SPORT_DRAWINGS";
import { batBarrelForm } from "./batBarrelForm";
import { SPORT_FRAMES } from "./SPORT_FRAMES";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** Declare a wooden baseball bat as knob, handle, taper and cupped barrel with grip and face sites. */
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
  const tip = AutoMovieArchetypeMeasure.product([0.5, tipDiameter]);
  const barrelStart = AutoMovieArchetypeMeasure.difference(length, barrelLength);
  const wood = { material: "wood", color: input.colors?.wood ?? "#c99a63", weight: { type: "allocated" as const } };

  const knob = AutoMovieArchetypeTurned.solid({
    matter: wood,
    stations: [
      { y: 0, radius: AutoMovieArchetypeMeasure.product([0.5, knobDiameter]) },
      { y: knobLength, radius: AutoMovieArchetypeMeasure.product([0.5, knobDiameter]) },
    ],
    drawing: SPORT_DRAWINGS.baseballBatKnob,
  });
  const handle = AutoMovieArchetypeTurned.solid({
    matter: wood,
    stations: [
      { y: 0, radius: slim },
      { y: AutoMovieArchetypeMeasure.difference(handleLength, knobLength), radius: slim },
    ],
    drawing: SPORT_DRAWINGS.baseballBatHandle,
  });
  const taper = AutoMovieArchetypeTurned.solid({
    matter: wood,
    stations: [
      { y: 0, radius: slim },
      { y: AutoMovieArchetypeMeasure.difference(barrelStart, handleLength), radius: thick },
    ],
  });
  const barrel = AutoMovieArchetypeTurned.solid({
    matter: wood,
    stations: [
      { y: barrelStart, radius: thick },
      { y: AutoMovieArchetypeMeasure.difference(length, tipLength), radius: thick },
      { y: length, radius: tip },
    ],
    drawing: batBarrelForm({ length, barrelLength, tipLength, thick, tip }),
  });

  const held = (middle: number, share: number) => AutoMovieArchetypeContact.grip({
    frame: AutoMovieArchetypeLocalFrame.quaternion(
      [0, AutoMovieArchetypeMeasure.sum([knobLength, AutoMovieArchetypeMeasure.product([middle, hands])]), 0],
      SPORT_FRAMES.OUT_NEG_Z_ALONG_POS_Y,
    ),
    length: AutoMovieArchetypeMeasure.product([share, hands]),
    radius: slim,
  });
  const grip = held(0.5, 1);
  const primaryGrip = held(0.75, 0.5);
  const supportGrip = held(0.25, 0.5);
  const face = AutoMovieArchetypeContact.point({
    frame: AutoMovieArchetypeLocalFrame.quaternion(
      [0, AutoMovieArchetypeMeasure.difference(length, sweet), thick],
      SPORT_FRAMES.Y_TO_POS_Z,
    ),
  });
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const ports: Record<string, IAutoMoviePartPort> = {
    base: AutoMovieArchetypeLocalFrame.port(identity, "both"),
    knobMount: AutoMovieArchetypeLocalFrame.port(identity, "support"),
    handleMount: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.turns([0, knobLength, 0], []), "support"),
    taperMount: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.turns([0, handleLength, 0], []), "support"),
    barrelMount: AutoMovieArchetypeLocalFrame.port(identity, "support"),
    grip: AutoMovieArchetypeLocalFrame.port(grip.frame, "support"),
    primaryGrip: AutoMovieArchetypeLocalFrame.port(primaryGrip.frame, "support"),
    supportGrip: AutoMovieArchetypeLocalFrame.port(supportGrip.frame, "support"),
    face: AutoMovieArchetypeLocalFrame.port(face.frame, "support"),
  };
  const frame = AutoMovieArchetypePart.frame(ports, { grip, primaryGrip, supportGrip, face });
  return AutoMovieArchetypePart.assemble({
    base: "frame",
    uses: {
      frame: AutoMovieArchetypePart.use(frame),
      knob: AutoMovieArchetypePart.use(knob),
      handle: AutoMovieArchetypePart.use(handle),
      taper: AutoMovieArchetypePart.use(taper),
      barrel: AutoMovieArchetypePart.use(barrel),
    },
    joins: {
      knob: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "knobMount"), AutoMovieArchetypePart.ref("knob", "base")),
      handle: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "handleMount"), AutoMovieArchetypePart.ref("handle", "base")),
      taper: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "taperMount"), AutoMovieArchetypePart.ref("taper", "base")),
      barrel: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "barrelMount"), AutoMovieArchetypePart.ref("barrel", "base")),
    },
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
