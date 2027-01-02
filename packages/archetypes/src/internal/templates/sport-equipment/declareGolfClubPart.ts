import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartPort } from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";
import { SPORT_DRAWINGS } from "./SPORT_DRAWINGS";
import { golfHeadForm } from "./golfHeadForm";
import { SPORT_FRAMES } from "./SPORT_FRAMES";

type M = IAutoMovieModelDeclaration.IExpression<string>;

const STOCK = {
  driver: { length: 45.75 * AutoMovieArchetypeUnits.INCH, loft: 10.5, hoselLength: 0.02, back: "upright" as const, headColor: "#2c2f33", headWidth: 0.11, headDepth: 0.1, headHeight: 0.06, massKg: 0.29, headKg: 0.2 },
  iron: { length: 37 * AutoMovieArchetypeUnits.INCH, loft: 30, hoselLength: 0.05, back: "leaning" as const, headColor: "#b8bcc2", headWidth: 0.075, headDepth: 0.02, headHeight: 0.05, massKg: 0.4, headKg: 0.27 },
  putter: { length: 34 * AutoMovieArchetypeUnits.INCH, loft: 3, hoselLength: 0.03, back: "leaning" as const, headColor: "#b8bcc2", headWidth: 0.1, headDepth: 0.025, headHeight: 0.03, massKg: 0.5, headKg: 0.35 },
} as const;

/** Declare a golf club with lofted/lie-angled extruded head, hosel, shaft, grip and head mass split. */
export function declareGolfClubPart(input: {
  readonly kind?: "driver" | "iron" | "putter";
  readonly length?: M;
  readonly loft?: M;
  readonly lie?: M;
  readonly hoselDiameter?: M;
  readonly hoselLength?: M;
  readonly shaftDiameter?: M;
  readonly gripDiameter?: M;
  readonly gripLength?: M;
  readonly headWidth?: M;
  readonly headDepth?: M;
  readonly headHeight?: M;
  readonly massKg?: M;
  readonly headKg?: M;
  readonly back?: "upright" | "leaning";
  readonly hand?: "right" | "left";
  readonly colors?: Readonly<Partial<Record<"head" | "shaft" | "grip", string>>>;
} = {}): IAutoMoviePartAssembly {
  const kind = input.kind ?? "driver";
  const stock = STOCK[kind];
  const length = input.length ?? stock.length;
  const loft = input.loft ?? stock.loft;
  const lie = input.lie ?? 90;
  const hoselDiameter = input.hoselDiameter ?? 0.0155;
  const hoselLength = input.hoselLength ?? stock.hoselLength;
  const shaftDiameter = input.shaftDiameter ?? 0.013;
  const gripDiameter = input.gripDiameter ?? 0.024;
  const gripLength = input.gripLength ?? 0.2667;
  const headWidth = input.headWidth ?? stock.headWidth;
  const headDepth = input.headDepth ?? stock.headDepth;
  const headHeight = input.headHeight ?? stock.headHeight;
  const massKg = input.massKg ?? stock.massKg;
  const headKg = input.headKg ?? stock.headKg;
  const back = input.back ?? stock.back;
  const toe: 1 | -1 = input.hand === "left" ? 1 : -1;
  const colors = { head: stock.headColor, shaft: "#8a8d91", grip: "#1d1f22", ...input.colors };

  const lean = AutoMovieArchetypeMeasure.difference(90, lie);
  const heel = AutoMovieArchetypeMeasure.product([headWidth, AutoMovieArchetypeMeasure.cos(lie)]);
  const faceDepth = AutoMovieArchetypeMeasure.ratio(headHeight, AutoMovieArchetypeMeasure.cos(loft));
  const setback = AutoMovieArchetypeMeasure.product([faceDepth, AutoMovieArchetypeMeasure.sin(loft)]);
  const halfDepth = AutoMovieArchetypeMeasure.product([0.5, headDepth]);
  const fall = AutoMovieArchetypeMeasure.product([0.5, setback]);
  const behind = back === "upright" ? 0 : fall;
  const middle = AutoMovieArchetypeMeasure.product([0.5 * toe, headWidth]);
  const neck = AutoMovieArchetypeMeasure.sum([headHeight, hoselLength]);
  const held = AutoMovieArchetypeMeasure.difference(length, gripLength);
  const gripR = AutoMovieArchetypeMeasure.product([0.5, gripDiameter]);
  const high = AutoMovieArchetypeMeasure.product([0.5, headHeight]);
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);

  const headLeaf = AutoMovieArchetypePart.leaf({
    element: {
      material: "steel",
      color: colors.head,
      weight: { type: "measured", kg: headKg },
      shape: {
        type: "extrusion",
        outer: [
          { x: AutoMovieArchetypeMeasure.sum([halfDepth, fall]), y: 0 },
          { x: AutoMovieArchetypeMeasure.difference(halfDepth, fall), y: headHeight },
          { x: AutoMovieArchetypeMeasure.product([-1, AutoMovieArchetypeMeasure.sum([halfDepth, behind])]), y: headHeight },
          { x: AutoMovieArchetypeMeasure.difference(behind, halfDepth), y: 0 },
        ],
        depth: headWidth,
      },
    },
    ports: { base: AutoMovieArchetypeLocalFrame.port(identity, "both") },
    drawing: golfHeadForm(halfDepth, fall, back === "upright"),
  });
  const headSite = AutoMovieArchetypeContact.point({
    frame: AutoMovieArchetypeLocalFrame.turns(
      [middle, high, 0],
      [{ axis: "z", degrees: AutoMovieArchetypeMeasure.product([toe, lean]) }, { axis: "x", degrees: 180 }],
    ),
  });
  const faceSite = AutoMovieArchetypeContact.of({
    frame: AutoMovieArchetypeLocalFrame.turns(
      [middle, high, halfDepth],
      [{ axis: "x", degrees: AutoMovieArchetypeMeasure.difference(90, loft) }, { axis: "y", degrees: toe < 0 ? 0 : 180 }],
    ),
    shape: { type: "pad", width: headWidth, depth: faceDepth },
  });
  const headFrame = AutoMovieArchetypePart.frame(
    {
      base: AutoMovieArchetypeLocalFrame.port(identity, "both"),
      headMount: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([middle, 0, 0], SPORT_FRAMES.OUT_POS_Y_ALONG_POS_Z), "support"),
      head: AutoMovieArchetypeLocalFrame.port(headSite.frame, "support"),
      face: AutoMovieArchetypeLocalFrame.port(faceSite.frame, "support"),
    },
    { head: headSite, face: faceSite },
  );
  const headAssembly = AutoMovieArchetypePart.assemble({
    base: "frame",
    uses: { frame: AutoMovieArchetypePart.use(headFrame), head: AutoMovieArchetypePart.use(headLeaf) },
    joins: {
      head: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "headMount"), AutoMovieArchetypePart.ref("head", "base")),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("frame", "base"),
      head: AutoMovieArchetypePart.ref("frame", "head"),
      face: AutoMovieArchetypePart.ref("frame", "face"),
    },
    sites: {
      head: AutoMovieArchetypePart.ref("frame", "head"),
      face: AutoMovieArchetypePart.ref("frame", "face"),
    },
  });

  const up = (h: M): readonly [M, M, M] => [0, AutoMovieArchetypeMeasure.sum([heel, h]), 0];
  const steel = { material: "steel", color: colors.shaft, weight: { type: "allocated" as const } };
  const hosel = AutoMovieArchetypeTurned.solid({
    matter: steel,
    stations: [
      { y: 0, radius: AutoMovieArchetypeMeasure.product([0.5, hoselDiameter]) },
      { y: AutoMovieArchetypeMeasure.difference(neck, high), radius: AutoMovieArchetypeMeasure.product([0.5, hoselDiameter]) },
    ],
    drawing: SPORT_DRAWINGS.golfClubHosel,
  });
  const shaft = AutoMovieArchetypeTurned.solid({
    matter: steel,
    stations: [
      { y: 0, radius: AutoMovieArchetypeMeasure.product([0.5, shaftDiameter]) },
      { y: AutoMovieArchetypeMeasure.difference(held, neck), radius: AutoMovieArchetypeMeasure.product([0.5, shaftDiameter]) },
    ],
  });
  const grip = AutoMovieArchetypeTurned.solid({
    matter: { material: "rubber", color: colors.grip, weight: { type: "allocated" } },
    stations: [
      { y: 0, radius: gripR },
      { y: gripLength, radius: gripR },
    ],
    drawing: SPORT_DRAWINGS.golfClubGrip,
  });

  const taken = (mid: number, share: number) => AutoMovieArchetypeContact.grip({
    frame: AutoMovieArchetypeLocalFrame.quaternion(
      up(AutoMovieArchetypeMeasure.sum([held, AutoMovieArchetypeMeasure.product([mid, gripLength])])),
      SPORT_FRAMES.OUT_NEG_Z_ALONG_POS_Y,
    ),
    length: AutoMovieArchetypeMeasure.product([share, gripLength]),
    radius: gripR,
  });
  const gripSite = taken(0.5, 1);
  const primaryGrip = taken(0.25, 0.5);
  const supportGrip = taken(0.75, 0.5);

  const ports: Record<string, IAutoMoviePartPort> = {
    base: AutoMovieArchetypeLocalFrame.port(identity, "both"),
    headMount: AutoMovieArchetypeLocalFrame.port(
      AutoMovieArchetypeLocalFrame.turns(up(0), [{ axis: "z", degrees: AutoMovieArchetypeMeasure.product([-toe, lean]) }]),
      "support",
    ),
    hoselMount: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.turns(up(high), []), "support"),
    shaftMount: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.turns(up(neck), []), "support"),
    gripMount: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.turns(up(held), []), "support"),
    grip: AutoMovieArchetypeLocalFrame.port(gripSite.frame, "support"),
    primaryGrip: AutoMovieArchetypeLocalFrame.port(primaryGrip.frame, "support"),
    supportGrip: AutoMovieArchetypeLocalFrame.port(supportGrip.frame, "support"),
  };
  const frame = AutoMovieArchetypePart.frame(ports, { grip: gripSite, primaryGrip, supportGrip });
  return AutoMovieArchetypePart.assemble({
    base: "frame",
    uses: {
      frame: AutoMovieArchetypePart.use(frame),
      head: AutoMovieArchetypePart.use(headAssembly),
      hosel: AutoMovieArchetypePart.use(hosel),
      shaft: AutoMovieArchetypePart.use(shaft),
      grip: AutoMovieArchetypePart.use(grip),
    },
    joins: {
      head: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "headMount"), AutoMovieArchetypePart.ref("head", "base")),
      hosel: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "hoselMount"), AutoMovieArchetypePart.ref("hosel", "base")),
      shaft: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "shaftMount"), AutoMovieArchetypePart.ref("shaft", "base")),
      grip: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "gripMount"), AutoMovieArchetypePart.ref("grip", "base")),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("frame", "base"),
      grip: AutoMovieArchetypePart.ref("frame", "grip"),
      primaryGrip: AutoMovieArchetypePart.ref("frame", "primaryGrip"),
      supportGrip: AutoMovieArchetypePart.ref("frame", "supportGrip"),
      head: AutoMovieArchetypePart.ref("head", "head"),
      face: AutoMovieArchetypePart.ref("head", "face"),
    },
    sites: {
      grip: AutoMovieArchetypePart.ref("frame", "grip"),
      primaryGrip: AutoMovieArchetypePart.ref("frame", "primaryGrip"),
      supportGrip: AutoMovieArchetypePart.ref("frame", "supportGrip"),
      head: AutoMovieArchetypePart.ref("head", "head"),
      face: AutoMovieArchetypePart.ref("head", "face"),
    },
    totalKg: massKg,
  });
}
