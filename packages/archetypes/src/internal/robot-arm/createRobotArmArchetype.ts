import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeRobotArm } from "../../models/architecture/interior/AutoMovieArchetypeRobotArm";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { boxPart } from "../device-parts/boxPart";
import { difference } from "../authored-measures/difference";
import { placeAt } from "../device-parts/placeAt";
import { rodPart } from "../device-parts/rodPart";
import { roundPart } from "../device-parts/roundPart";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { ROBOT_ARM_UNITS } from "./ROBOT_ARM_UNITS";

type Dimension = AutoMovieArchetypeRobotArm.Dimension;

/** Authored joint limits, degrees to either side. */
const TURNS = {
  waist: 170,
  shoulder: 100,
  elbow: 130,
  wrist: 110,
  roll: 180,
} as const;

/** Authored share of the shoulder's height that the floor plate takes. */
const PLATE: number = 0.12;

/** Authored radii of the column, forearm and hand, in upper arm diameters. */
const RADII = { column: 0.75, joint: 0.6, forearm: 0.4, hand: 0.3 } as const;

/** Authored share of the hand that stays on the wrist's side of its turn. */
const STUB: number = 0.4;

const PAINT: string = "#e0861f";
const DARK: string = "#2f3338";

/** A level axis along `X`, turning what lies ahead downward. */
const LEVEL = {
  out: { x: 1, y: 0, z: 0 },
  along: { x: 0, y: 0, z: 1 },
} as const;

/** A turning column, two arm links, a turning hand and a pair of fingers. */
export function createRobotArmArchetype(
  params: AutoMovieArchetypeRobotArm.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeRobotArm.Affordance, Dimension> {
  const { location, id, ...fixed } = params;
  const shoulderHeight = { dimension: "shoulderHeight" } as const;
  const upperArm = { dimension: "upperArm" } as const;
  const forearm = { dimension: "forearm" } as const;
  const hand = { dimension: "hand" } as const;
  const armDiameter = { dimension: "armDiameter" } as const;
  const fingerLength = { dimension: "fingerLength" } as const;
  const fingerThickness = { dimension: "fingerThickness" } as const;
  const jaw = { dimension: "jaw" } as const;
  const plate = scaled<Dimension>(PLATE, shoulderHeight);
  const elbowY = sum<Dimension>(shoulderHeight, upperArm);
  const stubY = difference<Dimension>(elbowY, scaled(STUB, hand));
  const palmY = difference<Dimension>(elbowY, hand);
  const tipY = difference<Dimension>(palmY, fingerLength);
  const joint = scaled<Dimension>(RADII.joint, armDiameter);
  const wide = scaled<Dimension>(RADII.column, armDiameter);
  const handRadius = scaled<Dimension>(RADII.hand, armDiameter);
  const halfJaw = scaled<Dimension>(0.5, jaw);
  const housing = (id: string, y: typeof elbowY | typeof shoulderHeight) =>
    rodPart<Dimension>(
      id,
      joint,
      { x: scaled(-1, wide), y },
      { x: wide, y },
      DARK,
      false,
    );
  return {
    type: "model",
    location,
    id: id ?? "robotArm",
    name: "robot arm",
    draw: {
      family: "robotArm",
      units: ROBOT_ARM_UNITS,
      seed,
      fixed,
      limits: authoredLimits(ROBOT_ARM_UNITS, {
        shoulderHeight: "The shoulder stands above the floor.",
        baseDiameter: "The plate keeps the arm up.",
        upperArm: "The upper arm is a link.",
        forearm: "The forearm is a link.",
        hand: "The hand is a link.",
        armDiameter: "The upper arm carries the rest.",
        fingerLength: "A finger holds the load.",
        fingerThickness: "A finger is a plate.",
        jaw: "The fingers open.",
        mass: "The arm weighs something.",
      }),
      constraints: [
        {
          terms: { shoulderHeight: 0.88, armDiameter: -0.6 },
          minimum: 0,
          reason: "The shoulder turns clear of the floor plate.",
        },
        {
          terms: { baseDiameter: 0.5, armDiameter: -0.75 },
          minimum: 0,
          reason: "The column stands on its plate.",
        },
      ],
    },
    parts: [
      roundPart<Dimension>(
        "plate",
        scaled(0.5, { dimension: "baseDiameter" }),
        plate,
        DARK,
      ),
      rodPart<Dimension>(
        "column",
        wide,
        { y: plate },
        { y: shoulderHeight },
        PAINT,
        false,
      ),
      housing("shoulderHousing", shoulderHeight),
      rodPart<Dimension>(
        "upperLink",
        scaled(0.5, armDiameter),
        { y: shoulderHeight },
        { y: elbowY },
        PAINT,
        false,
      ),
      housing("elbowHousing", elbowY),
      rodPart<Dimension>(
        "foreLink",
        scaled(RADII.forearm, armDiameter),
        { y: elbowY },
        { y: elbowY, z: forearm },
        PAINT,
        false,
      ),
      {
        id: "wristHousing",
        color: DARK,
        shape: {
          type: "sphere",
          radius: scaled<Dimension>(RADII.forearm, armDiameter),
        },
      },
      rodPart<Dimension>(
        "stub",
        handRadius,
        { y: elbowY, z: forearm },
        { y: stubY, z: forearm },
        PAINT,
        false,
      ),
      rodPart<Dimension>(
        "palm",
        handRadius,
        { y: stubY, z: forearm },
        { y: palmY, z: forearm },
        DARK,
        false,
      ),
      ...(["left", "right"] as const).map((side) =>
        boxPart<Dimension>(
          `${side}Jaw`,
          fingerThickness,
          fingerLength,
          handRadius,
          "#b9bcc2",
        ),
      ),
    ],
    connections: [
      placeAt<Dimension>("wristHousing", { y: elbowY, z: forearm }),
      placeAt<Dimension>(
        "leftJaw",
        { x: halfJaw, y: palmY, z: forearm },
        { x: "min", y: "max" },
      ),
      placeAt<Dimension>(
        "rightJaw",
        { x: scaled(-1, halfJaw), y: palmY, z: forearm },
        { x: "max", y: "max" },
      ),
    ],
    joints: [
      {
        id: "waist",
        kind: "hinge",
        at: { part: null, offset: { y: plate } },
        travel: TURNS.waist,
        reverse: TURNS.waist,
        carries: ["column", "shoulderHousing"],
        rides: null,
      },
      {
        id: "shoulder",
        kind: "hinge",
        at: { part: null, offset: { y: shoulderHeight }, facing: LEVEL },
        travel: TURNS.shoulder,
        reverse: TURNS.shoulder,
        carries: ["upperLink", "elbowHousing"],
        rides: "waist",
      },
      {
        id: "elbow",
        kind: "hinge",
        at: { part: null, offset: { y: elbowY }, facing: LEVEL },
        travel: TURNS.elbow,
        reverse: TURNS.elbow,
        carries: ["foreLink", "wristHousing"],
        rides: "shoulder",
      },
      {
        id: "wrist",
        kind: "hinge",
        at: { part: null, offset: { y: elbowY, z: forearm }, facing: LEVEL },
        travel: TURNS.wrist,
        reverse: TURNS.wrist,
        carries: ["stub"],
        rides: "elbow",
      },
      {
        id: "roll",
        kind: "hinge",
        at: {
          part: null,
          offset: { y: stubY, z: forearm },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        travel: TURNS.roll,
        reverse: TURNS.roll,
        carries: ["palm"],
        rides: "wrist",
      },
      {
        id: "leftFinger",
        kind: "slider",
        at: {
          part: "leftJaw",
          align: { x: "min" },
          axes: "model",
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: -1, y: 0, z: 0 } },
        },
        travel: halfJaw,
        carries: ["leftJaw"],
        rides: "roll",
      },
      {
        id: "rightFinger",
        kind: "slider",
        at: {
          part: "rightJaw",
          align: { x: "max" },
          axes: "model",
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        follows: { type: "ratio", id: "leftFinger", ratio: 1 },
        carries: ["rightJaw"],
        rides: "roll",
      },
    ],
    sites: [
      {
        id: "grip",
        kind: "socket",
        direction: "along",
        at: {
          part: null,
          offset: { y: tipY, z: forearm },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        rides: "roll",
      },
    ],
    physics: {
      mass: { dimension: "mass" },
      material: "composite",
      acoustic: "metal",
    },
  };
}
