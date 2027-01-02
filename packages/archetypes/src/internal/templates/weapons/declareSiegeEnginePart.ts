import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { buildAssembly } from "./buildAssembly";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Part = Parameters<typeof buildAssembly>[0]["parts"][string];

const SIEGE_REFERENCE = {
  trebuchet: {
    armLength: 5.85, shortArm: 1.2, armMass: 450, counterweight: 2000, projectile: 15,
    axleHeight: 3.15, frameWidth: 2, cocked: 32, release: 70, winchRadius: 0.4,
    winchRatio: 15, mass: 6000,
  },
  mangonel: {
    armLength: 3.9, shortArm: 0.72, armMass: 60, counterweight: 500, projectile: 2.5,
    axleHeight: 3.6576, frameWidth: 3.6576, cocked: 0, release: 60, winchRadius: 0.4,
    winchRatio: 15, mass: 450,
  },
} as const;

function readMeasure(record: Readonly<Record<string, unknown>>, key: string, fallback: Measure): Measure {
  const value = record[key];
  if (typeof value === "number" || (typeof value === "object" && value !== null)) {
    return value as Measure;
  }
  return fallback;
}

/** Declare a trebuchet or mangonel with frame, arm, counterweight/crew pull, sling line, winch and release pin. */
export function declareSiegeEnginePart(input: {
  readonly kind?: "trebuchet" | "mangonel";
  readonly pull?: "box" | "crew";
  readonly sling?: "folded" | "hung";
  readonly armLength?: Measure;
  readonly axleHeight?: Measure;
  readonly frameWidth?: Measure;
  readonly counterweight?: Measure;
  readonly slingLength?: Measure;
  readonly pinLength?: Measure;
  readonly pinTravel?: Measure;
  readonly totalKg?: Measure;
  readonly kg?: Measure;
  readonly colors?: Readonly<Partial<Record<"wood" | "iron" | "cord", string>>>;
  readonly [key: string]: unknown;
} = {}): IAutoMoviePartAssembly {
  const kind = input.kind ?? "trebuchet";
  const ref = SIEGE_REFERENCE[kind];
  const pull = input.pull ?? "box";
  const slingMode = input.sling ?? "hung";
  const armLength = input.armLength ?? ref.armLength;
  const shortArm = readMeasure(input, "shortArm", ref.shortArm);
  const axleHeight = input.axleHeight ?? ref.axleHeight;
  const frameWidth = input.frameWidth ?? ref.frameWidth;
  const cocked = readMeasure(input, "cocked", ref.cocked);
  const release = readMeasure(input, "release", ref.release);
  const postSize = readMeasure(input, "post", 0.2);
  const beamSize = readMeasure(input, "beam", 0.2);
  const boxSide = readMeasure(input, "boxSide", 0.8);
  const buttDiameter = readMeasure(input, "buttDiameter", 0.22);
  const tipDiameter = readMeasure(input, "tipDiameter", 0.14);
  const axleDiameter = readMeasure(input, "axleDiameter", 0.12);
  const pinDiameter = readMeasure(input, "pinDiameter", 0.08);
  const winchHeight = readMeasure(input, "winchHeight", 1);
  const drumDiameter = readMeasure(input, "drumDiameter", 0.32);
  const winchRadius = readMeasure(input, "winchRadius", ref.winchRadius);
  const crankGrip = readMeasure(input, "crankGrip", 0.04);
  const pouchWidth = readMeasure(input, "pouchWidth", 0.3);
  const pouchDepth = readMeasure(input, "pouchDepth", 0.3);
  const pouchWall = readMeasure(input, "pouchWall", 0.015);
  const cordDiameter = readMeasure(input, "cordDiameter", 0.03);
  const hookLength = readMeasure(input, "hookLength", 0.12);
  const hookAngle = readMeasure(input, "hookAngle", 25);
  const slingLength = input.slingLength ?? AutoMovieArchetypeMeasure.product([0.65, armLength]);
  const colors = {
    wood: input.colors?.wood ?? "#6b5a3e",
    iron: input.colors?.iron ?? "#5a5a5a",
    cord: input.colors?.cord ?? "#645139",
  };
  const halfWidth = AutoMovieArchetypeMeasure.product([0.5, frameWidth]);
  const halfArm = AutoMovieArchetypeMeasure.product([0.5, armLength]);
  const armCenterZ = AutoMovieArchetypeMeasure.difference(halfArm, shortArm);
  const pouchY = slingMode === "folded"
    ? AutoMovieArchetypeMeasure.sum([axleHeight, 0.25])
    : AutoMovieArchetypeMeasure.sum([axleHeight, 0.5]);
  const pouchZ = AutoMovieArchetypeMeasure.product([slingMode === "folded" ? 0.35 : 0.55, armLength]);
  const armMassInput = readMeasure(input, "armMass", 0);
  const hasArmMass = input.armMass !== undefined;
  const parts: Record<string, Part> = {
    uprightA: {
      shape: { type: "box", width: postSize, height: axleHeight, depth: postSize },
      at: [halfWidth, AutoMovieArchetypeMeasure.product([0.5, axleHeight]), 0],
      material: "wood", color: colors.wood, weight: { type: "allocated" },
    },
    uprightB: {
      shape: { type: "box", width: postSize, height: axleHeight, depth: postSize },
      at: [AutoMovieArchetypeMeasure.product([-1, halfWidth]), AutoMovieArchetypeMeasure.product([0.5, axleHeight]), 0],
      material: "wood", color: colors.wood, weight: { type: "allocated" },
    },
    base: {
      shape: { type: "box", width: AutoMovieArchetypeMeasure.sum([frameWidth, 1]), height: beamSize, depth: 2 },
      at: [0, AutoMovieArchetypeMeasure.product([0.5, beamSize]), 0],
      material: "wood", color: colors.wood, weight: { type: "allocated" },
    },
    axle: {
      shape: {
        type: "tube",
        stations: [
          { y: 0, outer: AutoMovieArchetypeMeasure.product([0.5, axleDiameter]) },
          { y: frameWidth, outer: AutoMovieArchetypeMeasure.product([0.5, axleDiameter]) },
        ],
      },
      frame: AutoMovieArchetypeLocalFrame.turns([AutoMovieArchetypeMeasure.product([-1, halfWidth]), axleHeight, 0], [{ axis: "z", degrees: -90 }]),
      material: "iron", color: colors.iron, weight: { type: "drawing" },
    },
    arm: {
      shape: {
        type: "tube",
        stations: [
          { y: 0, outer: AutoMovieArchetypeMeasure.product([0.5, buttDiameter]) },
          { y: armLength, outer: AutoMovieArchetypeMeasure.product([0.5, tipDiameter]) },
        ],
      },
      frame: AutoMovieArchetypeLocalFrame.turns(
        [0, axleHeight, AutoMovieArchetypeMeasure.product([-1, shortArm])],
        [{ axis: "x", degrees: 90 }],
      ),
      material: "wood", color: colors.wood,
      weight: hasArmMass ? { type: "measured", kg: armMassInput } : { type: "allocated" },
      motion: { type: "hinge", range: [AutoMovieArchetypeMeasure.product([-1, cocked]), release], control: "arm" },
      ports: {
        slingTip: {
          frame: AutoMovieArchetypeLocalFrame.turns([0, armLength, 0], []),
          accepts: "support",
        },
      },
    },
    hook: {
      carrier: "arm",
      shape: { type: "tube", stations: [{ y: 0, outer: 0.015 }, { y: hookLength, outer: 0.015 }] },
      frame: AutoMovieArchetypeLocalFrame.turns([0, armLength, 0], [{ axis: "x", degrees: hookAngle }]),
      material: "iron", color: colors.iron, weight: { type: "drawing" },
    },
    ...(pull === "crew"
      ? {
          pullRopes: {
            shape: { type: "tube", stations: [{ y: 0, outer: AutoMovieArchetypeMeasure.product([0.5, cordDiameter]) }, { y: AutoMovieArchetypeMeasure.product([0.6, axleHeight]), outer: AutoMovieArchetypeMeasure.product([0.5, cordDiameter]) }] },
            at: [0, AutoMovieArchetypeMeasure.difference(axleHeight, AutoMovieArchetypeMeasure.product([0.6, axleHeight])), AutoMovieArchetypeMeasure.product([-1, shortArm])],
            material: "cord", color: colors.cord, weight: { type: "allocated" },
          },
        }
      : {
          counterweight: {
            shape: { type: "box", width: AutoMovieArchetypeMeasure.product([0.5, frameWidth]), height: boxSide, depth: boxSide },
            at: [0, AutoMovieArchetypeMeasure.difference(axleHeight, AutoMovieArchetypeMeasure.product([0.5, boxSide])), AutoMovieArchetypeMeasure.product([-1, shortArm])],
            material: "wood", color: colors.wood,
            weight: input.counterweight === undefined
              ? { type: "allocated" }
              : { type: "measured", kg: input.counterweight },
          },
        }),
    pouch: {
      shape: { type: "box", width: pouchWidth, height: 0.35, depth: pouchDepth },
      at: [0, pouchY, pouchZ],
      material: "cord", color: colors.cord, hollow: pouchWall, weight: { type: "allocated" },
      motion: { type: "hinge", range: [-90, 90], control: "sling" },
      ports: {
        slingMount: {
          frame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []),
          accepts: "base",
        },
      },
    },
    winchDrum: {
      shape: {
        type: "tube",
        stations: [
          { y: 0, outer: AutoMovieArchetypeMeasure.product([0.5, drumDiameter]) },
          { y: winchRadius, outer: AutoMovieArchetypeMeasure.product([0.5, drumDiameter]) },
        ],
      },
      frame: AutoMovieArchetypeLocalFrame.turns([halfWidth, winchHeight, 0], [{ axis: "z", degrees: 90 }]),
      material: "wood", color: colors.wood, weight: { type: "allocated" },
      motion: { type: "hinge", range: "endless", control: "winch" },
    },
    winchCrank: {
      carrier: "winchDrum",
      shape: { type: "box", width: crankGrip, height: winchRadius, depth: crankGrip },
      at: [0, winchRadius, AutoMovieArchetypeMeasure.product([0.5, winchRadius])],
      material: "iron", color: colors.iron, weight: { type: "drawing" },
    },
    releasePin: {
      shape: {
        type: "tube",
        stations: [
          { y: 0, outer: AutoMovieArchetypeMeasure.product([0.5, pinDiameter]) },
          { y: input.pinLength ?? 0.3, outer: AutoMovieArchetypeMeasure.product([0.5, pinDiameter]) },
        ],
      },
      frame: AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.product([0.5, beamSize]), armCenterZ], [{ axis: "x", degrees: 90 }]),
      material: "iron", color: colors.iron, weight: { type: "allocated" },
      motion: { type: "slide", range: [0, input.pinTravel ?? 0.3], control: "pin" },
    },
  };
  const sites: Record<string, IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>> = {
    frame: AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []),
    }),
    pin: AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.product([0.5, beamSize]), armCenterZ], []),
    }),
    pouch: AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.turns([0, pouchY, pouchZ], []),
    }),
    winch: AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.turns([halfWidth, winchHeight, 0], []),
    }),
  };
  const lines: NonNullable<IAutoMoviePartAssembly["lines"]> = {
    sling: {
      radius: AutoMovieArchetypeMeasure.product([0.5, cordDiameter]),
      length: slingLength,
      from: { at: AutoMovieArchetypePart.ref("arm", "slingTip") },
      to: { at: AutoMovieArchetypePart.ref("pouch", "slingMount") },
      color: colors.cord,
    },
  };
  return buildAssembly({
    parts,
    sites,
    lines,
    totalKg: input.totalKg ?? input.kg ?? ref.mass,
  });
}
