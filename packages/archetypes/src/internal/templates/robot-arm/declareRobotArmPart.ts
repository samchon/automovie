import type {
  AutoMovieModelUnit,
  IAutoMovieModelConstraint,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelLimit,
  IAutoMoviePartAssembly,
  IAutoMoviePartDeclaredFrame,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeCoupling } from "../../../primitives/physics/AutoMovieArchetypeCoupling";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { ROBOT_ARM_CONSTANTS } from "./ROBOT_ARM_CONSTANTS";

type E = IAutoMovieModelDeclaration.IExpression<string>;
type Frame = IAutoMovieModelDeclaration.IBind<IAutoMoviePartDeclaredFrame, string>;
type Site = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>;
type Join = IAutoMoviePartAssembly["joins"][string];
type Point = readonly [E, E, E];
type Dir = readonly [number, number, number];
type Matter = AutoMovieArchetypeMatter.Matter;

type Lesser =
  | "plateThickness" | "columnDiameter" | "jointDiameter" | "forearmDiameter"
  | "handDiameter" | "wristLength" | "gripperHeight" | "fingerWidth";
type Dimension =
  | "shoulderHeight" | "baseDiameter" | "upperArm" | "forearm" | "hand"
  | "armDiameter" | "fingerLength" | "fingerThickness" | "jaw"
  | "waistTurn" | "shoulderTurn" | "elbowTurn" | "wristTurn" | "rollTurn"
  | "mass" | Lesser;
type Colored = "links" | "joints" | "fingers";

interface IData {
  readonly colors: Readonly<Record<Colored, string>>;
  readonly reference: Readonly<Record<Exclude<Dimension, Lesser>, number>>;
  readonly units: Readonly<Record<Dimension, AutoMovieModelUnit>>;
}
interface IInput extends Readonly<Partial<Record<Exclude<Dimension, "mass">, E>>> {
  readonly mass?: number;
  readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
}

const DIMENSIONS: readonly Dimension[] = [
  "shoulderHeight", "baseDiameter", "upperArm", "forearm", "hand", "armDiameter",
  "fingerLength", "fingerThickness", "jaw", "waistTurn", "shoulderTurn", "elbowTurn",
  "wristTurn", "rollTurn", "mass", "plateThickness", "columnDiameter", "jointDiameter",
  "forearmDiameter", "handDiameter", "wristLength", "gripperHeight", "fingerWidth",
];
const LIMITS: Readonly<Partial<Record<Dimension, string>>> = {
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
  plateThickness: "The plate is solid.",
  columnDiameter: "The column carries the shoulder.",
  jointDiameter: "A housing holds the drive.",
  forearmDiameter: "The forearm carries the hand.",
  handDiameter: "The hand carries the gripper.",
  wristLength: "The hand turns below its wrist.",
  gripperHeight: "The gripper guides the fingers.",
  fingerWidth: "A finger has a face to hold with.",
};
const ANGLE_LIMITS: Readonly<Partial<Record<Dimension, { readonly minimum: number; readonly maximum: number; readonly reason: string }>>> = {
  waistTurn: { minimum: 0, maximum: 360, reason: "The waist turns either way." },
  shoulderTurn: { minimum: 0, maximum: 180, reason: "The shoulder turns either way." },
  elbowTurn: { minimum: 0, maximum: 180, reason: "The elbow turns either way." },
  wristTurn: { minimum: 0, maximum: 180, reason: "The wrist turns either way." },
  rollTurn: { minimum: 0, maximum: 360, reason: "The hand turns either way." },
};
const X = [1, 0, 0] as const;
const Y = [0, 1, 0] as const;
const Z = [0, 0, 1] as const;
const MINUS_X = [-1, 0, 0] as const;
const MINUS_Y = [0, -1, 0] as const;

function point(x: E, y: E, z: E): Point { return [x, y, z]; }
function half(value: E): E { return AutoMovieArchetypeMeasure.product([0.5, value]); }
function plus(a: E, b: E): E { return AutoMovieArchetypeMeasure.sum([a, b]); }
function minus(a: E, b: E): E { return AutoMovieArchetypeMeasure.difference(a, b); }
function by(name: Dimension): IAutoMovieModelDeclaration.IExpression<Dimension> { return { dimension: name }; }
function law(factor: number, name: Dimension): IAutoMovieModelDeclaration.IArithmetic<Dimension> {
  return AutoMovieArchetypeMeasure.product<Dimension>([factor, by(name)]);
}
function turnsAt(xyz: Point, axis: "x" | "y" | "z", degrees: number): Frame {
  return AutoMovieArchetypeLocalFrame.turns(xyz, [{ axis, degrees }]);
}
function facingAt(xyz: Point, out: Dir, along?: Dir): Frame {
  const side = along ?? (out[0] !== 0 ? Z : X);
  return AutoMovieArchetypeLocalFrame.facing(xyz, out, side);
}
function basePort(): IAutoMoviePartPort {
  return { frame: turnsAt([0, 0, 0], "y", 0), accepts: "both" };
}
function allocated(kind: AutoMovieArchetypeMatter.Kind, color: string, share: E): Matter {
  return { ...AutoMovieArchetypeMatter.shared(kind), color, weight: { type: "allocated", share } };
}
function drawn(map: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>> | undefined, key: string): { readonly drawing?: IAutoMoviePartLeaf["drawing"] } {
  const drawing = map?.[key];
  return drawing === undefined ? {} : { drawing };
}

/** An industrial robot arm with a two-finger gripper. */
export function declareRobotArmPart(params: IInput = {}, data: IData = ROBOT_ARM_CONSTANTS): IAutoMoviePartAssembly {
  const colors: Readonly<Record<Colored, string>> = { ...data.colors, ...params.colors };
  const bindings: Record<string, E> = {};
  for (const dimension of DIMENSIONS) {
    if (dimension === "mass") {
      bindings.mass = params.mass ?? data.reference.mass;
    } else if (dimension === "plateThickness" || dimension === "columnDiameter" || dimension === "jointDiameter" ||
      dimension === "forearmDiameter" || dimension === "handDiameter" || dimension === "wristLength" ||
      dimension === "gripperHeight" || dimension === "fingerWidth") {
      const value = params[dimension];
      if (value !== undefined) bindings[dimension] = value;
    } else {
      const value = params[dimension];
      bindings[dimension] = value ?? data.reference[dimension];
    }
  }
  const limits: Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>> = {};
  for (const dimension of DIMENSIONS) {
    const reason = LIMITS[dimension];
    if (reason !== undefined) limits[dimension] = AutoMovieArchetypeDraw.limitPositive<Dimension>(data.units[dimension], reason);
    const angle = ANGLE_LIMITS[dimension];
    if (angle !== undefined) limits[dimension] = AutoMovieArchetypeDraw.limitAngle<Dimension>(angle.minimum, angle.maximum, angle.reason);
  }
  const constraints: readonly IAutoMovieModelConstraint<Dimension>[] = [
    AutoMovieArchetypeDraw.constraint<Dimension>({
      terms: { hand: 1, wristLength: -1, gripperHeight: -1 },
      minimum: 0,
      reason: "The hand turns between its wrist and its gripper.",
    }),
  ];
  const draw: IAutoMovieModelDraw<Dimension> = AutoMovieArchetypeDraw.draw<Dimension>({
    family: "robotArm",
    units: data.units,
    laws: {
      plateThickness: law(0.12, "shoulderHeight"),
      columnDiameter: law(1.5, "armDiameter"),
      jointDiameter: law(1.2, "armDiameter"),
      forearmDiameter: law(0.8, "armDiameter"),
      handDiameter: law(0.6, "armDiameter"),
      fingerWidth: law(0.3, "armDiameter"),
      wristLength: law(0.4, "hand"),
      gripperHeight: law(0.2, "hand"),
    },
    limits,
    constraints,
  });

  const q = (name: Dimension): E => ({ dimension: name });
  const shoulderHeight = q("shoulderHeight");
  const upperArm = q("upperArm");
  const forearm = q("forearm");
  const hand = q("hand");
  const armDiameter = q("armDiameter");
  const fingerLength = q("fingerLength");
  const jaw = q("jaw");
  const plate = q("plateThickness");
  const columnRadius = half(q("columnDiameter"));
  const jointRadius = half(q("jointDiameter"));
  const slimRadius = half(q("forearmDiameter"));
  const palmRadius = half(q("handDiameter"));
  const fingerWidth = q("fingerWidth");
  const gripper = q("gripperHeight");
  const elbowY = plus(shoulderHeight, upperArm);
  const stubY = minus(elbowY, q("wristLength"));
  const palmY = minus(elbowY, hand);
  const tipY = minus(palmY, fingerLength);
  const open = half(jaw);
  const beamTop = plus(palmY, gripper);
  const housingLength = AutoMovieArchetypeMeasure.product([2, columnRadius]);

  const frames: Record<string, Record<string, IAutoMoviePartPort>> = {
    body: { base: basePort() },
    waist: {},
    shoulder: {},
    elbow: {},
    wrist: {},
    roll: {},
    leftFinger: {},
    rightFinger: {},
  };
  const sites: Record<string, Record<string, Site>> = {};
  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, Join> = {};
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};
  const leafKey = (member: string, solid: string): string => `${member}-${solid}`;
  const addLeaf = (member: string, solid: string, frame: Frame, part: IAutoMoviePartLeaf): void => {
    const key = leafKey(member, solid);
    const mount = `solid:${solid}`;
    frames[member]![mount] = { frame, accepts: "support" };
    uses[key] = AutoMovieArchetypePart.use(part);
    joins[`fixed:${key}`] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref(member, mount),
      AutoMovieArchetypePart.ref(key, "base"),
    );
  };
  const box = (width: E, height: E, depth: E, mat: Matter, key: string): IAutoMoviePartLeaf =>
    AutoMovieArchetypePart.leaf({
      element: { ...mat, shape: { type: "box", width, height, depth } },
      ports: { base: basePort() },
      ...drawn(params.drawings, key),
    });
  const cylinder = (radius: E, height: E, mat: Matter, key: string): IAutoMoviePartLeaf =>
    AutoMovieArchetypePart.leaf({
      element: { ...mat, shape: { type: "cylinder", radius, height } },
      ports: { base: basePort() },
      ...drawn(params.drawings, key),
    });
  const sphere = (radius: E, mat: Matter, key: string): IAutoMoviePartLeaf =>
    AutoMovieArchetypePart.leaf({
      element: { ...mat, shape: { type: "sphere", radius } },
      ports: { base: basePort() },
      ...drawn(params.drawings, key),
    });
  const jointFrame = (member: string, joint: string, frame: Frame, accepts: "base" | "support"): void => {
    frames[member]![`joint:${joint}`] = { frame, accepts };
  };

  addLeaf("body", "plate", turnsAt(point(0, half(plate), 0), "y", 0), cylinder(half(q("baseDiameter")), plate, allocated("castIron", colors.joints, 14), leafKey("body", "plate")));

  const waistFrame = facingAt(point(0, plate, 0), Y);
  jointFrame("body", "waist", waistFrame, "support");
  jointFrame("waist", "waist", waistFrame, "base");
  joins.waist = AutoMovieArchetypePart.hinge(
    AutoMovieArchetypePart.ref("body", "joint:waist"),
    AutoMovieArchetypePart.ref("waist", "joint:waist"),
    [minus(0, q("waistTurn")), q("waistTurn")],
  );
  controls.waist = { joint: "waist" };
  addLeaf("waist", "column", turnsAt(point(0, plus(plate, half(minus(shoulderHeight, plate))), 0), "y", 0), cylinder(columnRadius, minus(shoulderHeight, plate), allocated("aluminium", colors.links, 18), leafKey("waist", "column")));
  addLeaf("waist", "housing", turnsAt(point(0, shoulderHeight, 0), "z", -90), cylinder(jointRadius, housingLength, allocated("castIron", colors.joints, 8), leafKey("waist", "housing")));

  const shoulderFrame = facingAt(point(0, shoulderHeight, 0), X);
  jointFrame("waist", "shoulder", shoulderFrame, "support");
  jointFrame("shoulder", "shoulder", shoulderFrame, "base");
  joins.shoulder = AutoMovieArchetypePart.hinge(
    AutoMovieArchetypePart.ref("waist", "joint:shoulder"),
    AutoMovieArchetypePart.ref("shoulder", "joint:shoulder"),
    [minus(0, q("shoulderTurn")), q("shoulderTurn")],
  );
  controls.shoulder = { joint: "shoulder" };
  addLeaf("shoulder", "link", turnsAt(point(0, half(plus(shoulderHeight, elbowY)), 0), "y", 0), cylinder(half(armDiameter), upperArm, allocated("aluminium", colors.links, 8), leafKey("shoulder", "link")));
  addLeaf("shoulder", "housing", turnsAt(point(0, elbowY, 0), "z", -90), cylinder(jointRadius, housingLength, allocated("castIron", colors.joints, 6), leafKey("shoulder", "housing")));

  const elbowFrame = facingAt(point(0, elbowY, 0), X);
  jointFrame("shoulder", "elbow", elbowFrame, "support");
  jointFrame("elbow", "elbow", elbowFrame, "base");
  joins.elbow = AutoMovieArchetypePart.hinge(
    AutoMovieArchetypePart.ref("shoulder", "joint:elbow"),
    AutoMovieArchetypePart.ref("elbow", "joint:elbow"),
    [minus(0, q("elbowTurn")), q("elbowTurn")],
  );
  controls.elbow = { joint: "elbow" };
  addLeaf("elbow", "link", turnsAt(point(0, elbowY, half(forearm)), "x", 90), cylinder(slimRadius, forearm, allocated("aluminium", colors.links, 5), leafKey("elbow", "link")));
  addLeaf("elbow", "housing", turnsAt(point(0, elbowY, forearm), "y", 0), sphere(slimRadius, allocated("castIron", colors.joints, 2), leafKey("elbow", "housing")));

  const wristFrame = facingAt(point(0, elbowY, forearm), X);
  jointFrame("elbow", "wrist", wristFrame, "support");
  jointFrame("wrist", "wrist", wristFrame, "base");
  joins.wrist = AutoMovieArchetypePart.hinge(
    AutoMovieArchetypePart.ref("elbow", "joint:wrist"),
    AutoMovieArchetypePart.ref("wrist", "joint:wrist"),
    [minus(0, q("wristTurn")), q("wristTurn")],
  );
  controls.wrist = { joint: "wrist" };
  addLeaf("wrist", "stub", turnsAt(point(0, half(plus(stubY, elbowY)), forearm), "y", 0), cylinder(palmRadius, minus(elbowY, stubY), allocated("aluminium", colors.links, 1), leafKey("wrist", "stub")));

  const rollFrame = facingAt(point(0, stubY, forearm), MINUS_Y);
  jointFrame("wrist", "roll", rollFrame, "support");
  jointFrame("roll", "roll", rollFrame, "base");
  joins.roll = AutoMovieArchetypePart.hinge(
    AutoMovieArchetypePart.ref("wrist", "joint:roll"),
    AutoMovieArchetypePart.ref("roll", "joint:roll"),
    [minus(0, q("rollTurn")), q("rollTurn")],
  );
  controls.roll = { joint: "roll" };
  addLeaf("roll", "palm", turnsAt(point(0, half(plus(plus(palmY, gripper), stubY)), forearm), "y", 0), cylinder(palmRadius, minus(stubY, beamTop), allocated("aluminium", colors.links, 1), leafKey("roll", "palm")));
  addLeaf(
    "roll",
    "gripper",
    turnsAt(point(0, plus(palmY, half(gripper)), forearm), "y", 0),
    box(AutoMovieArchetypeMeasure.product([2, plus(open, q("fingerThickness"))]), gripper, AutoMovieArchetypeMeasure.product([2, palmRadius]), allocated("aluminium", colors.joints, 1), leafKey("roll", "gripper")),
  );
  const gripFrame = facingAt(point(0, tipY, forearm), MINUS_Y);
  frames.roll!.grip = { frame: gripFrame, accepts: "both" };
  sites.roll = { grip: AutoMovieArchetypeContact.point({ frame: gripFrame }) };

  const fingerJoint = (side: "left" | "right", sign: 1 | -1): void => {
    const member = `${side}Finger`;
    const joint = `${side}Finger`;
    const at = point(AutoMovieArchetypeMeasure.product([sign, open]), palmY, forearm);
    const frame = facingAt(at, sign === 1 ? MINUS_X : X);
    jointFrame("roll", joint, frame, "support");
    jointFrame(member, joint, frame, "base");
    joins[joint] = sign === -1
      ? AutoMovieArchetypePart.slide(
          AutoMovieArchetypePart.ref("roll", `joint:${joint}`),
          AutoMovieArchetypePart.ref(member, `joint:${joint}`),
          [0, open],
          { drive: "follower" },
        )
      : AutoMovieArchetypePart.slide(
          AutoMovieArchetypePart.ref("roll", `joint:${joint}`),
          AutoMovieArchetypePart.ref(member, `joint:${joint}`),
          [0, open],
        );
    controls[joint] = { joint };
    const center = point(
      AutoMovieArchetypeMeasure.product([sign, plus(open, half(q("fingerThickness")))]),
      half(plus(palmY, tipY)),
      forearm,
    );
    addLeaf(
      member,
      "plate",
      turnsAt(center, "y", 0),
      box(q("fingerThickness"), fingerLength, fingerWidth, allocated("aluminium", colors.fingers, 0.2), leafKey(member, "plate")),
    );
  };
  fingerJoint("left", 1);
  fingerJoint("right", -1);

  for (const member of Object.keys(frames)) {
    uses[member] = AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.frame(frames[member]!, sites[member]),
    );
  }
  const inner = AutoMovieArchetypePart.assemble({
    base: "body",
    uses,
    joins,
    ports: {
      base: AutoMovieArchetypePart.ref("body", "base"),
      grip: AutoMovieArchetypePart.ref("roll", "grip"),
    },
    sites: { grip: AutoMovieArchetypePart.ref("roll", "grip") },
    controls,
    rig: {
      couplings: [
        AutoMovieArchetypeCoupling.follow({ id: "rightFingerFollows", leader: "leftFinger", follower: "rightFinger" }),
      ],
    },
    totalKg: q("mass"),
  });
  return wrap(inner, draw, bindings);
}

function wrap<D extends string>(inner: IAutoMoviePartAssembly, draw: IAutoMovieModelDraw<D>, bindings: Readonly<Record<string, E>>): IAutoMoviePartAssembly {
  const refs = (field: "ports" | "sites" | "controls" | "bands"): Record<string, IAutoMoviePartAssembly.IRef> => {
    const result: Record<string, IAutoMoviePartAssembly.IRef> = {};
    for (const name of Object.keys(inner[field] ?? {})) result[name] = AutoMovieArchetypePart.ref("drawn", name);
    return result;
  };
  return AutoMovieArchetypePart.assemble({
    base: "drawn",
    uses: { drawn: AutoMovieArchetypePart.use(inner, { draw: { ...draw, unseeded: "midpoint" }, bindings }) },
    joins: {},
    ports: refs("ports"),
    sites: refs("sites"),
    controls: refs("controls"),
    bands: refs("bands"),
  });
}
