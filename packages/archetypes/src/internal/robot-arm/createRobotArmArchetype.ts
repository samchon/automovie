import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeRobotArm } from "../../models/architecture/interior/AutoMovieArchetypeRobotArm";
import { angleLimit } from "../authored-measures/angleLimit";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { boxPart } from "../device-parts/boxPart";
import { placeAt } from "../device-parts/placeAt";
import { rodPart } from "../device-parts/rodPart";
import { roundPart } from "../device-parts/roundPart";
import { AutoMovieArchetypeCoupling } from "../../primitives/physics/AutoMovieArchetypeCoupling";
import { ROBOT_ARM_COLORS } from "./ROBOT_ARM_COLORS";
import { ROBOT_ARM_LAWS } from "./ROBOT_ARM_LAWS";
import { ROBOT_ARM_UNITS } from "./ROBOT_ARM_UNITS";

type Dimension = AutoMovieArchetypeRobotArm.Dimension;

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
  const { location, id, colors: painted, ...fixed } = params;
  const colors = { ...ROBOT_ARM_COLORS, ...painted };
  const shoulderHeight = quantity<Dimension>("shoulderHeight");
  const forearm = quantity<Dimension>("forearm");
  const fingerThickness = quantity<Dimension>("fingerThickness");
  const gripperHeight = quantity<Dimension>("gripperHeight");
  const handDiameter = quantity<Dimension>("handDiameter");
  const jaw = quantity<Dimension>("jaw");
  const waistTurn = quantity<Dimension>("waistTurn");
  const shoulderTurn = quantity<Dimension>("shoulderTurn");
  const elbowTurn = quantity<Dimension>("elbowTurn");
  const wristTurn = quantity<Dimension>("wristTurn");
  const rollTurn = quantity<Dimension>("rollTurn");
  const plate = quantity<Dimension>("plateThickness");
  const elbowY = sum<Dimension>(
    shoulderHeight,
    quantity<Dimension>("upperArm"),
  );
  const stubY = difference<Dimension>(
    elbowY,
    quantity<Dimension>("wristLength"),
  );
  const palmY = difference<Dimension>(elbowY, quantity<Dimension>("hand"));
  const beamY = sum<Dimension>(palmY, gripperHeight);
  const tipY = difference<Dimension>(
    palmY,
    quantity<Dimension>("fingerLength"),
  );
  const joint = scaled<Dimension>(0.5, quantity<Dimension>("jointDiameter"));
  const wide = scaled<Dimension>(0.5, quantity<Dimension>("columnDiameter"));
  const slim = scaled<Dimension>(0.5, quantity<Dimension>("forearmDiameter"));
  const handRadius = scaled<Dimension>(0.5, handDiameter);
  const halfJaw = scaled<Dimension>(0.5, jaw);
  const housing = (name: string, y: typeof elbowY | typeof shoulderHeight) =>
    rodPart<Dimension>(
      name,
      joint,
      { x: scaled(-1, wide), y },
      { x: wide, y },
      colors.joints,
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
      laws: ROBOT_ARM_LAWS,
      limits: {
        ...authoredLimits<Dimension>(ROBOT_ARM_UNITS, {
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
        ...authoredLimits<Dimension>(ROBOT_ARM_UNITS, {
          plateThickness: "The plate is solid.",
          columnDiameter: "The column carries the shoulder.",
          jointDiameter: "A housing holds the drive.",
          forearmDiameter: "The forearm carries the hand.",
          handDiameter: "The hand carries the gripper.",
          wristLength: "The hand turns below its wrist.",
          gripperHeight: "The gripper guides the fingers.",
          fingerWidth: "A finger has a face to hold with.",
        }),
        waistTurn: angleLimit(0, 360, "The waist turns either way."),
        shoulderTurn: angleLimit(0, 180, "The shoulder turns either way."),
        elbowTurn: angleLimit(0, 180, "The elbow turns either way."),
        wristTurn: angleLimit(0, 180, "The wrist turns either way."),
        rollTurn: angleLimit(0, 360, "The hand turns either way."),
      },
      constraints: [
        {
          terms: { hand: 1, wristLength: -1, gripperHeight: -1 },
          minimum: 0,
          reason: "The hand turns between its wrist and its gripper.",
        },
      ],
    },
    parts: [
      roundPart<Dimension>(
        "plate",
        scaled(0.5, quantity<Dimension>("baseDiameter")),
        plate,
        colors.joints,
      ),
      rodPart<Dimension>(
        "column",
        wide,
        { y: plate },
        { y: shoulderHeight },
        colors.links,
        false,
      ),
      housing("shoulderHousing", shoulderHeight),
      rodPart<Dimension>(
        "upperLink",
        scaled(0.5, quantity<Dimension>("armDiameter")),
        { y: shoulderHeight },
        { y: elbowY },
        colors.links,
        false,
      ),
      housing("elbowHousing", elbowY),
      rodPart<Dimension>(
        "foreLink",
        slim,
        { y: elbowY },
        { y: elbowY, z: forearm },
        colors.links,
        false,
      ),
      {
        id: "wristHousing",
        color: colors.joints,
        shape: { type: "sphere", radius: slim },
      },
      rodPart<Dimension>(
        "stub",
        handRadius,
        { y: elbowY, z: forearm },
        { y: stubY, z: forearm },
        colors.links,
        false,
      ),
      rodPart<Dimension>(
        "palm",
        handRadius,
        { y: stubY, z: forearm },
        { y: beamY, z: forearm },
        colors.joints,
        false,
      ),
      // The fingers run along the underside of a beam as wide as both when open.
      boxPart<Dimension>(
        "gripper",
        sum(jaw, scaled(2, fingerThickness)),
        gripperHeight,
        handDiameter,
        colors.joints,
      ),
      ...(["left", "right"] as const).map((side) =>
        boxPart<Dimension>(
          `${side}Jaw`,
          fingerThickness,
          quantity<Dimension>("fingerLength"),
          quantity<Dimension>("fingerWidth"),
          colors.fingers,
        ),
      ),
    ],
    connections: [
      placeAt<Dimension>("wristHousing", { y: elbowY, z: forearm }),
      placeAt<Dimension>("gripper", { y: palmY, z: forearm }, { y: "min" }),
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
    fits: [
      { parts: ["column", "shoulderHousing", "upperLink"], depth: joint },
      { parts: ["upperLink", "elbowHousing", "foreLink"], depth: joint },
      { parts: ["foreLink", "wristHousing", "stub"], depth: slim },
    ],
    relations: [
      { type: "on", things: ["column"], of: "plate" },
      {
        type: "apart",
        things: ["shoulderHousing", "upperLink"],
        from: ["plate"],
      },
      { type: "on", things: ["leftJaw", "rightJaw"], of: "gripper" },
    ],
    joints: [
      {
        id: "waist",
        kind: "hinge",
        at: { part: null, offset: { y: plate } },
        travel: waistTurn,
        reverse: waistTurn,
        carries: ["column", "shoulderHousing"],
        rides: null,
      },
      {
        id: "shoulder",
        kind: "hinge",
        at: { part: null, offset: { y: shoulderHeight }, facing: LEVEL },
        travel: shoulderTurn,
        reverse: shoulderTurn,
        carries: ["upperLink", "elbowHousing"],
        rides: "waist",
      },
      {
        id: "elbow",
        kind: "hinge",
        at: { part: null, offset: { y: elbowY }, facing: LEVEL },
        travel: elbowTurn,
        reverse: elbowTurn,
        carries: ["foreLink", "wristHousing"],
        rides: "shoulder",
      },
      {
        id: "wrist",
        kind: "hinge",
        at: { part: null, offset: { y: elbowY, z: forearm }, facing: LEVEL },
        travel: wristTurn,
        reverse: wristTurn,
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
        travel: rollTurn,
        reverse: rollTurn,
        carries: ["palm", "gripper"],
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
        carries: ["rightJaw"],
        rides: "roll",
      },
    ],
    sites: touching([
      {
        id: "grip",
        at: {
          part: null,
          offset: { y: tipY, z: forearm },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        rides: "roll",
      },
    ]),
    rig: { couplings: [AutoMovieArchetypeCoupling.follow({ id: "rightFingerGear", leader: "leftFinger", follower: "rightFinger" })] },
    physics: {
      mass: { dimension: "mass" },
      material: "composite",
      acoustic: "metal",
    },
  };
}
