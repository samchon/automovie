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
import { TURNSTILE_CONSTANTS } from "./TURNSTILE_CONSTANTS";

type E = IAutoMovieModelDeclaration.IExpression<string>;
type Frame = IAutoMovieModelDeclaration.IBind<IAutoMoviePartDeclaredFrame, string>;
type Site = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>;
type Join = IAutoMoviePartAssembly["joins"][string];
type Point = readonly [E, E, E];
type Dir = readonly [number, number, number];
type Matter = AutoMovieArchetypeMatter.Matter;
type Shape = IAutoMoviePartLeaf["element"]["shape"];

type Kind = "tripod" | "flap";
type Shared =
  | "passageWidth" | "cabinetWidth" | "cabinetHeight" | "cabinetLength"
  | "plinthHeight" | "lidThickness" | "cabinetRecess" | "endRadius"
  | "readerInset" | "readerWidth" | "readerLength" | "readerHeight" | "mass";
type Tripod = "armHeight" | "hubReach" | "hubDiameter" | "armLength" | "armDiameter";
type Flap = "leafHeight" | "leafThickness" | "leafClearance" | "leafGap" | "postDiameter" | "bearingHeight";
type Dimension = Shared | Tripod | Flap;
type Colored = "cabinets" | "plinths" | "lids" | "reader" | "fittings" | "arms" | "posts" | "leaves";

interface IData {
  readonly colors: Readonly<Record<Colored, string>>;
  readonly reference: {
    readonly tripod: Readonly<Record<Shared | Tripod, number>>;
    readonly flap: Readonly<Record<Shared | Flap, number>>;
  };
  readonly units: Readonly<Record<Dimension, AutoMovieModelUnit>>;
}
interface IInput extends Readonly<Partial<Record<Exclude<Dimension, "mass">, E>>> {
  readonly kind?: Kind;
  readonly farCabinet?: boolean;
  readonly build?: { readonly swing?: number };
  readonly mass?: number;
  readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
}

interface Ctx {
  readonly frames: Record<string, Record<string, IAutoMoviePartPort>>;
  readonly sites: Record<string, Record<string, Site>>;
  readonly uses: Record<string, IAutoMoviePartUse>;
  readonly joins: Record<string, Join>;
}

const SHARED_DIMENSIONS: readonly Shared[] = [
  "passageWidth", "cabinetWidth", "cabinetHeight", "cabinetLength", "plinthHeight",
  "lidThickness", "cabinetRecess", "endRadius", "readerInset", "readerWidth",
  "readerLength", "readerHeight", "mass",
];
const TRIPOD_DIMENSIONS: readonly Tripod[] = ["armHeight", "hubReach", "hubDiameter", "armLength", "armDiameter"];
const FLAP_DIMENSIONS: readonly Flap[] = ["leafHeight", "leafThickness", "leafClearance", "leafGap", "postDiameter", "bearingHeight"];
const SHARED_LIMITS: Readonly<Record<Shared, string>> = {
  passageWidth: "People walk between the cabinets.",
  cabinetWidth: "The cabinet houses the drive.",
  cabinetHeight: "The cabinet stands on the floor.",
  cabinetLength: "The cabinet runs along the passage.",
  plinthHeight: "The plinth lifts the body off the floor.",
  lidThickness: "The lid closes the body.",
  cabinetRecess: "Plinth and lid stand back from the body's faces.",
  endRadius: "The body's upper ends are round.",
  readerInset: "The reader stands in from the lid's entrance end.",
  readerWidth: "The reader takes a card.",
  readerLength: "The reader takes a card.",
  readerHeight: "The reader stands on the lid.",
  mass: "Weigh the assembled gate.",
};
const TRIPOD_LIMITS: Readonly<Record<Tripod, string>> = {
  armHeight: "The level arm bars the passage above the floor.",
  hubReach: "The hub's head stands off the cabinet's face.",
  hubDiameter: "The hub holds three arms.",
  armLength: "The arm bars the passage.",
  armDiameter: "The arm is a solid bar.",
};
const FLAP_LIMITS: Readonly<Record<Flap, string>> = {
  leafHeight: "The leaf bars the passage.",
  leafThickness: "The leaf is a solid pane.",
  leafClearance: "The leaf hangs above the floor.",
  leafGap: "The leaves meet without touching.",
  postDiameter: "The leaf turns on a solid post.",
  bearingHeight: "A bearing holds each end of the post.",
};
const X = [1, 0, 0] as const;
const Y = [0, 1, 0] as const;
const Z = [0, 0, 1] as const;
const MINUS_X = [-1, 0, 0] as const;
const MINUS_Y = [0, -1, 0] as const;
const MINUS_Z = [0, 0, -1] as const;
const HUB_OUT = [1, -1, 0] as const;
const HUB_ALONG = [-1, -1, 0] as const;

function point(x: E, y: E, z: E): Point { return [x, y, z]; }
function half(value: E): E { return AutoMovieArchetypeMeasure.product([0.5, value]); }
function scale(value: E, factor: number): E { return AutoMovieArchetypeMeasure.product([factor, value]); }
function plus(a: E, b: E): E { return AutoMovieArchetypeMeasure.sum([a, b]); }
function minus(a: E, b: E): E { return AutoMovieArchetypeMeasure.difference(a, b); }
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
function drawingOf(map: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>> | undefined, key: string): { readonly drawing?: IAutoMoviePartLeaf["drawing"] } {
  const drawing = map?.[key];
  return drawing === undefined ? {} : { drawing };
}

function ctxOf(bodyPorts: Record<string, IAutoMoviePartPort>): Ctx {
  return {
    frames: { body: bodyPorts },
    sites: { body: {} },
    uses: {},
    joins: {},
  };
}

function addLeaf(ctx: Ctx, owner: string, key: string, mount: Frame, leaf: IAutoMoviePartLeaf, joinName?: string): void {
  if (ctx.frames[owner] === undefined) ctx.frames[owner] = {};
  if (ctx.sites[owner] === undefined) ctx.sites[owner] = {};
  const mountName = `solid:${key}`;
  const useKey = `${owner}-${key}`;
  ctx.frames[owner]![mountName] = { frame: mount, accepts: "support" };
  ctx.uses[useKey] = AutoMovieArchetypePart.use(leaf);
  ctx.joins[joinName ?? `fixed:${useKey}`] = AutoMovieArchetypePart.fixed(
    AutoMovieArchetypePart.ref(owner, mountName),
    AutoMovieArchetypePart.ref(useKey, "base"),
  );
}

function boxLeaf(width: E, height: E, depth: E, mat: Matter, drawingMap: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>> | undefined, drawingKey: string): IAutoMoviePartLeaf {
  return AutoMovieArchetypePart.leaf({
    element: { ...mat, shape: { type: "box", width, height, depth } },
    ports: { base: basePort() },
    ...drawingOf(drawingMap, drawingKey),
  });
}
function cylinderLeaf(radius: E, height: E, mat: Matter, drawingMap: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>> | undefined, drawingKey: string): IAutoMoviePartLeaf {
  return AutoMovieArchetypePart.leaf({
    element: { ...mat, shape: { type: "cylinder", radius, height } },
    ports: { base: basePort() },
    ...drawingOf(drawingMap, drawingKey),
  });
}
function sphereLeaf(radius: E, mat: Matter, drawingMap: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>> | undefined, drawingKey: string): IAutoMoviePartLeaf {
  return AutoMovieArchetypePart.leaf({
    element: { ...mat, shape: { type: "sphere", radius } },
    ports: { base: basePort() },
    ...drawingOf(drawingMap, drawingKey),
  });
}
function tubeLeaf(radius: E, length: E, arc: { readonly from: number; readonly to: number }, mat: Matter, drawingMap: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>> | undefined, drawingKey: string): IAutoMoviePartLeaf {
  const shape: Shape = {
    type: "tube",
    arc,
    stations: [{ y: 0, outer: radius, inner: 0 }, { y: length, outer: radius, inner: 0 }],
  };
  return AutoMovieArchetypePart.leaf({
    element: { ...mat, shape },
    ports: { base: basePort() },
    ...drawingOf(drawingMap, drawingKey),
  });
}

/** A fare gate: a turning tripod or a pair of paddle leaves. */
export function declareTurnstilePart(params: IInput = {}, data: IData = TURNSTILE_CONSTANTS): IAutoMoviePartAssembly {
  const resolved = { ...params, kind: params.kind ?? "tripod" };
  const colors: Readonly<Record<Colored, string>> = { ...data.colors, ...resolved.colors };
  return resolved.kind === "tripod"
    ? tripodPart(resolved, data, colors)
    : flapPart(resolved, data, colors);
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

function addCabinets(
  ctx: Ctx,
  q: (name: Shared) => E,
  stands: readonly ("left" | "right")[],
  taken: E,
  colors: Readonly<Record<Colored, string>>,
  drawings: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>> | undefined,
): void {
  const passageWidth = q("passageWidth");
  const cabinetWidth = q("cabinetWidth");
  const cabinetHeight = q("cabinetHeight");
  const cabinetLength = q("cabinetLength");
  const plinthHeight = q("plinthHeight");
  const lidThickness = q("lidThickness");
  const recess = q("cabinetRecess");
  const endRadius = q("endRadius");
  const readerWidth = q("readerWidth");
  const readerLength = q("readerLength");
  const readerHeight = q("readerHeight");
  const readerInset = q("readerInset");
  const near = half(passageWidth);
  const halfLength = half(cabinetLength);
  const lidY = minus(cabinetHeight, lidThickness);
  const crownY = minus(lidY, endRadius);
  const recess2 = scale(recess, 2);
  const bodyCol = colors.cabinets;
  for (const side of stands) {
    const sign = side === "left" ? 1 : -1;
    const centerX = sign === 1 ? plus(near, half(cabinetWidth)) : scale(plus(near, half(cabinetWidth)), -1);
    const westOuter = sign === 1 ? near : scale(plus(near, cabinetWidth), -1);
    addLeaf(
      ctx,
      "body",
      `${side}Plinth`,
      turnsAt(point(centerX, half(plinthHeight), 0), "y", 0),
      boxLeaf(
        minus(cabinetWidth, recess2),
        plinthHeight,
        minus(cabinetLength, recess2),
        allocated("steel", colors.plinths, 6),
        drawings,
        `body-${side}Plinth`,
      ),
    );
    addLeaf(
      ctx,
      "body",
      `${side}Cabinet`,
      turnsAt(point(centerX, half(plus(plinthHeight, crownY)), 0), "y", 0),
      boxLeaf(
        cabinetWidth,
        minus(crownY, plinthHeight),
        cabinetLength,
        allocated("stainlessSteel", bodyCol, 36),
        drawings,
        `body-${side}Cabinet`,
      ),
    );
    addLeaf(
      ctx,
      "body",
      `${side}Crown`,
      turnsAt(point(centerX, half(plus(crownY, lidY)), 0), "y", 0),
      boxLeaf(
        cabinetWidth,
        minus(lidY, crownY),
        minus(cabinetLength, scale(endRadius, 2)),
        allocated("stainlessSteel", bodyCol, 3),
        drawings,
        `body-${side}Crown`,
      ),
    );
    addLeaf(
      ctx,
      "body",
      `${side}Lid`,
      turnsAt(point(centerX, plus(lidY, half(lidThickness)), 0), "y", 0),
      boxLeaf(
        minus(cabinetWidth, recess2),
        lidThickness,
        minus(cabinetLength, scale(endRadius, 2)),
        allocated("glass", colors.lids, 1.5),
        drawings,
        `body-${side}Lid`,
      ),
    );
    const endZ = minus(halfLength, endRadius);
    addLeaf(
      ctx,
      "body",
      `${side}Front`,
      facingAt(point(westOuter, crownY, endZ), X, Z),
      tubeLeaf(endRadius, cabinetWidth, { from: 0, to: 90 }, allocated("stainlessSteel", bodyCol, 0.5), drawings, `body-${side}Front`),
    );
    addLeaf(
      ctx,
      "body",
      `${side}Back`,
      facingAt(point(westOuter, crownY, scale(endZ, -1)), X, Z),
      tubeLeaf(endRadius, cabinetWidth, { from: 90, to: 180 }, allocated("stainlessSteel", bodyCol, 0.5), drawings, `body-${side}Back`),
    );
  }
  const across = scale(plus(near, half(cabinetWidth)), -1);
  const readerZ = plus(minus(endRadius, halfLength), plus(readerInset, half(readerLength)));
  addLeaf(
    ctx,
    "body",
    "reader",
    turnsAt(point(across, plus(cabinetHeight, half(readerHeight)), readerZ), "y", 0),
    boxLeaf(readerWidth, readerHeight, readerLength, allocated("abs", colors.reader, 0.4), drawings, "body-reader"),
  );
  const readerFrame = facingAt(point(across, plus(cabinetHeight, readerHeight), readerZ), Y);
  const passageWidthClear = minus(passageWidth, taken);
  const passageFrame = facingAt(point(0, 0, 0), Y);
  ctx.frames.body!.cardReader = { frame: readerFrame, accepts: "both" };
  ctx.frames.body!.passageCorridor = { frame: passageFrame, accepts: "both" };
  ctx.sites.body!.cardReader = AutoMovieArchetypeContact.pad({ frame: readerFrame, width: readerWidth, depth: readerLength });
  ctx.sites.body!.passageCorridor = AutoMovieArchetypeContact.opening({
    frame: passageFrame,
    width: passageWidthClear,
    height: cabinetHeight,
  });
}

function tripodPart(params: IInput, data: IData, colors: Readonly<Record<Colored, string>>): IAutoMoviePartAssembly {
  type DrawDim = Shared | Tripod;
  const reference = data.reference.tripod;
  const dimensions: readonly DrawDim[] = [...SHARED_DIMENSIONS, ...TRIPOD_DIMENSIONS];
  const bindings: Record<string, E> = {};
  for (const dimension of dimensions) {
    if (dimension === "mass") bindings.mass = params.mass ?? reference.mass;
    else bindings[dimension] = params[dimension] ?? reference[dimension];
  }
  const units: Readonly<Record<DrawDim, AutoMovieModelUnit>> = data.units;
  const limits: Partial<Record<DrawDim, IAutoMovieModelLimit<DrawDim>>> = {};
  for (const dimension of SHARED_DIMENSIONS) {
    limits[dimension] = AutoMovieArchetypeDraw.limitPositive<DrawDim>(data.units[dimension], SHARED_LIMITS[dimension]);
  }
  for (const dimension of TRIPOD_DIMENSIONS) {
    limits[dimension] = AutoMovieArchetypeDraw.limitPositive<DrawDim>(data.units[dimension], TRIPOD_LIMITS[dimension]);
  }
  const constraints: readonly IAutoMovieModelConstraint<DrawDim>[] = [
    AutoMovieArchetypeDraw.constraint<DrawDim>({
      terms: { cabinetHeight: 1, plinthHeight: -1, lidThickness: -1, endRadius: -1 },
      minimum: 0,
      reason: "The body stands between its plinth and its lid.",
    }),
    AutoMovieArchetypeDraw.constraint<DrawDim>({
      terms: { passageWidth: 1, hubReach: -1, armLength: -1, armDiameter: -0.5 },
      minimum: 0,
      reason: "The level arm stops short of the passage's far side.",
    }),
  ];
  const draw = AutoMovieArchetypeDraw.draw<DrawDim>({
    family: "turnstile",
    units,
    limits,
    constraints,
  });
  const q = (name: DrawDim): E => ({ dimension: name });
  const passageWidth = q("passageWidth");
  const armHeight = q("armHeight");
  const hubReach = q("hubReach");
  const hubDiameter = q("hubDiameter");
  const armLength = q("armLength");
  const armDiameter = q("armDiameter");
  const hubRadius = half(hubDiameter);
  const armRadius = half(armDiameter);
  const face = scale(half(passageWidth), -1);
  const headX = plus(face, hubReach);
  const hubLength = AutoMovieArchetypeMeasure.ratio(plus(hubReach, hubRadius), AutoMovieArchetypeMeasure.cos(45));

  const ctx = ctxOf({ base: basePort() });
  const far = params.farCabinet === true;
  addCabinets(ctx, q, far ? ["left", "right"] : ["right"], 0, colors, params.drawings);
  const hubFrame = facingAt(point(headX, armHeight, 0), HUB_OUT, HUB_ALONG);
  ctx.frames.body!.hubAxis = { frame: hubFrame, accepts: "support" };

  const armBaseFrame = turnsAt(point(0, scale(armLength, -0.5), 0), "y", 0);
  const armBarFrame = facingAt(point(0, half(hubRadius), 0), MINUS_X, Y);
  const armDrawing = params.drawings?.["barrierArm-arm0"] ?? params.drawings?.["barrierArm-arm"];
  const armLeaf = AutoMovieArchetypePart.leaf({
    element: {
      ...allocated("stainlessSteel", colors.arms, 1),
      shape: { type: "cylinder", radius: armRadius, height: armLength },
    },
    ports: {
      base: { frame: armBaseFrame, accepts: "both" },
      armBar: { frame: armBarFrame, accepts: "both" },
    },
    sites: {
      armBar: AutoMovieArchetypeContact.grip({
        frame: armBarFrame,
        length: minus(armLength, hubRadius),
        radius: armRadius,
      }),
    },
    ...(armDrawing === undefined ? {} : { drawing: armDrawing }),
  });
  const singleArm = AutoMovieArchetypePart.assemble({
    base: "root",
    uses: {
      root: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
        base: basePort(),
        armMount: { frame: turnsAt([0, 0, 0], "z", 45), accepts: "support" },
      })),
      arm: AutoMovieArchetypePart.use(armLeaf),
    },
    joins: {
      arm: AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("root", "armMount"),
        AutoMovieArchetypePart.ref("arm", "base"),
      ),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("root", "base"),
      armBar: AutoMovieArchetypePart.ref("arm", "armBar"),
    },
    sites: { armBar: AutoMovieArchetypePart.ref("arm", "armBar") },
  });

  const rotorFiles = ctxOf({ base: basePort() });
  const pivotFrames = rotorFiles.frames.body!;
  pivotFrames.hubMount = { frame: turnsAt(point(0, scale(hubLength, -0.5), 0), "y", 0), accepts: "support" };
  pivotFrames.headMount = { frame: turnsAt(point(0, 0, 0), "y", 0), accepts: "support" };
  addLeaf(
    rotorFiles,
    "body",
    "hub",
    turnsAt(point(0, scale(hubLength, -0.5), 0), "y", 0),
    cylinderLeaf(hubRadius, hubLength, allocated("stainlessSteel", colors.fittings, 3), params.drawings, "barrierArm-hub"),
  );
  addLeaf(
    rotorFiles,
    "body",
    "head",
    turnsAt(point(0, 0, 0), "y", 0),
    sphereLeaf(hubRadius, allocated("stainlessSteel", colors.fittings, 1.5), params.drawings, "barrierArm-head"),
  );
  rotorFiles.uses.arms = AutoMovieArchetypePart.course(AutoMovieArchetypePart.use(singleArm), {
    shape: { type: "circle" },
    count: 3,
    keys: ["arm0", "arm1", "arm2"],
  });
  rotorFiles.uses.body = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(pivotFrames));
  const rotor = AutoMovieArchetypePart.assemble({
    base: "body",
    uses: rotorFiles.uses,
    joins: rotorFiles.joins,
    ports: {
      base: AutoMovieArchetypePart.ref("body", "base"),
      armBar: AutoMovieArchetypePart.ref("arms", "armBar", "arm0"),
    },
    sites: { armBar: AutoMovieArchetypePart.ref("arms", "armBar", "arm0") },
  });

  ctx.uses.rotor = AutoMovieArchetypePart.use(rotor);
  ctx.joins.barrierArm = AutoMovieArchetypePart.hinge(
    AutoMovieArchetypePart.ref("body", "hubAxis"),
    AutoMovieArchetypePart.ref("rotor", "base"),
    [0, 360],
  );
  ctx.uses.body = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(ctx.frames.body!, ctx.sites.body));
  const inner = AutoMovieArchetypePart.assemble({
    base: "body",
    uses: ctx.uses,
    joins: ctx.joins,
    ports: {
      base: AutoMovieArchetypePart.ref("body", "base"),
      cardReader: AutoMovieArchetypePart.ref("body", "cardReader"),
      passageCorridor: AutoMovieArchetypePart.ref("body", "passageCorridor"),
      armBar: AutoMovieArchetypePart.ref("rotor", "armBar"),
    },
    sites: {
      cardReader: AutoMovieArchetypePart.ref("body", "cardReader"),
      passageCorridor: AutoMovieArchetypePart.ref("body", "passageCorridor"),
      armBar: AutoMovieArchetypePart.ref("rotor", "armBar"),
    },
    controls: {
      barrierArm: { joint: "barrierArm" },
      release: { channel: "release" },
    },
    rig: {
      channels: [AutoMovieArchetypeCoupling.release("release")],
      couplings: [
        AutoMovieArchetypeCoupling.pawl({
          id: "barrierArmPawl",
          turned: "barrierArm",
          range: { least: 0, most: 360 },
          toward: "greater",
          tooth: 120,
        }),
        ...[0, 120, 240].map((angle) => AutoMovieArchetypeCoupling.hold({
          id: `barrierArmCatch${angle}`,
          held: "barrierArm",
          at: angle,
          while: [{ by: "release", from: 0, to: 0 }],
        })),
      ],
    },
    totalKg: q("mass"),
  });
  return wrap(inner, draw, bindings);
}

function flapPart(params: IInput, data: IData, colors: Readonly<Record<Colored, string>>): IAutoMoviePartAssembly {
  type DrawDim = Shared | Flap;
  const reference = data.reference.flap;
  const dimensions: readonly DrawDim[] = [...SHARED_DIMENSIONS, ...FLAP_DIMENSIONS];
  const bindings: Record<string, E> = {};
  for (const dimension of dimensions) {
    if (dimension === "mass") bindings.mass = params.mass ?? reference.mass;
    else bindings[dimension] = params[dimension] ?? reference[dimension];
  }
  const units: Readonly<Record<DrawDim, AutoMovieModelUnit>> = data.units;
  const limits: Partial<Record<DrawDim, IAutoMovieModelLimit<DrawDim>>> = {};
  for (const dimension of SHARED_DIMENSIONS) {
    limits[dimension] = AutoMovieArchetypeDraw.limitPositive<DrawDim>(data.units[dimension], SHARED_LIMITS[dimension]);
  }
  for (const dimension of FLAP_DIMENSIONS) {
    limits[dimension] = AutoMovieArchetypeDraw.limitPositive<DrawDim>(data.units[dimension], FLAP_LIMITS[dimension]);
  }
  const constraints: readonly IAutoMovieModelConstraint<DrawDim>[] = [
    AutoMovieArchetypeDraw.constraint<DrawDim>({
      terms: { cabinetHeight: 1, plinthHeight: -1, lidThickness: -1, endRadius: -1 },
      minimum: 0,
      reason: "The body stands between its plinth and its lid.",
    }),
    AutoMovieArchetypeDraw.constraint<DrawDim>({
      terms: { passageWidth: 1, leafGap: -1, postDiameter: -2 },
      minimum: 0,
      reason: "Two leaves reach from their posts to the gap between them.",
    }),
  ];
  const draw = AutoMovieArchetypeDraw.draw<DrawDim>({
    family: "turnstile",
    units,
    limits,
    constraints,
  });
  const q = (name: DrawDim): E => ({ dimension: name });
  const passageWidth = q("passageWidth");
  const leafHeight = q("leafHeight");
  const leafThickness = q("leafThickness");
  const leafClearance = q("leafClearance");
  const leafGap = q("leafGap");
  const postDiameter = q("postDiameter");
  const bearingHeight = q("bearingHeight");
  const swing = params.build?.swing ?? 90;
  const postRadius = half(postDiameter);
  const axis = minus(half(passageWidth), postRadius);
  const low = leafClearance;
  const high = plus(low, leafHeight);
  const leafWidth = minus(axis, half(leafGap));
  const middleY = plus(low, half(leafHeight));
  const taken = scale(postDiameter, 2);

  const ctx = ctxOf({ base: basePort() });
  addCabinets(ctx, q, ["left", "right"], taken, colors, params.drawings);
  const sides = [
    { side: "left" as const, sign: 1 as const, joint: "leftPaddleLeaf", face: "leftLeafFace" },
    { side: "right" as const, sign: -1 as const, joint: "rightPaddleLeaf", face: "rightLeafFace" },
  ];
  for (const { side, sign, joint, face } of sides) {
    const x = scale(axis, sign);
    const middle = scale(minus(axis, half(leafWidth)), sign);
    for (const [end, y] of [
      ["Low", minus(low, half(bearingHeight))],
      ["High", plus(high, half(bearingHeight))],
    ] as const) {
      addLeaf(
        ctx,
        "body",
        `${side}Bearing${end}`,
        turnsAt(point(x, y, 0), "y", 0),
        boxLeaf(postDiameter, bearingHeight, postDiameter, allocated("stainlessSteel", colors.fittings, 0.3), params.drawings, `body-${side}Bearing${end}`),
      );
    }
    const jointFrame = facingAt(
      point(x, low, 0),
      sign === 1 ? Y : MINUS_Y,
      sign === 1 ? MINUS_X : X,
    );
    ctx.frames[joint] = {
      [`joint:${joint}`]: { frame: jointFrame, accepts: "base" },
      "solid:post": { frame: turnsAt(point(x, middleY, 0), "y", 0), accepts: "support" },
      "solid:pane": { frame: turnsAt(point(middle, middleY, 0), "y", 0), accepts: "support" },
    };
    ctx.frames.body![`joint:${joint}`] = { frame: jointFrame, accepts: "support" };
    ctx.sites[joint] = {};
    addLeaf(
      ctx,
      joint,
      "post",
      turnsAt(point(x, middleY, 0), "y", 0),
      cylinderLeaf(postRadius, leafHeight, allocated("stainlessSteel", colors.posts, 3), params.drawings, `${joint}-post`),
    );
    addLeaf(
      ctx,
      joint,
      "pane",
      turnsAt(point(middle, middleY, 0), "y", 0),
      boxLeaf(leafWidth, leafHeight, leafThickness, allocated("glass", colors.leaves, 5), params.drawings, `${joint}-pane`),
    );
    const faceFrame = facingAt(point(middle, middleY, scale(leafThickness, -0.5)), MINUS_Z);
    ctx.frames[joint]![face] = { frame: faceFrame, accepts: "both" };
    ctx.sites[joint]![face] = AutoMovieArchetypeContact.pad({
      frame: faceFrame,
      width: leafWidth,
      depth: leafHeight,
    });
    ctx.joins[joint] = AutoMovieArchetypePart.hinge(
      AutoMovieArchetypePart.ref("body", `joint:${joint}`),
      AutoMovieArchetypePart.ref(joint, `joint:${joint}`),
      [0, swing],
    );
  }
  const owners = Object.keys(ctx.frames);
  for (const owner of owners) {
    ctx.uses[owner] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(ctx.frames[owner]!, ctx.sites[owner]));
  }
  const inner = AutoMovieArchetypePart.assemble({
    base: "body",
    uses: ctx.uses,
    joins: ctx.joins,
    ports: {
      base: AutoMovieArchetypePart.ref("body", "base"),
      cardReader: AutoMovieArchetypePart.ref("body", "cardReader"),
      passageCorridor: AutoMovieArchetypePart.ref("body", "passageCorridor"),
      leftLeafFace: AutoMovieArchetypePart.ref("leftPaddleLeaf", "leftLeafFace"),
      rightLeafFace: AutoMovieArchetypePart.ref("rightPaddleLeaf", "rightLeafFace"),
    },
    sites: {
      cardReader: AutoMovieArchetypePart.ref("body", "cardReader"),
      passageCorridor: AutoMovieArchetypePart.ref("body", "passageCorridor"),
      leftLeafFace: AutoMovieArchetypePart.ref("leftPaddleLeaf", "leftLeafFace"),
      rightLeafFace: AutoMovieArchetypePart.ref("rightPaddleLeaf", "rightLeafFace"),
    },
    controls: {
      leftPaddleLeaf: { joint: "leftPaddleLeaf" },
      rightPaddleLeaf: { joint: "rightPaddleLeaf" },
      release: { channel: "release" },
    },
    rig: {
      channels: [AutoMovieArchetypeCoupling.release("release")],
      couplings: [
        AutoMovieArchetypeCoupling.hold({
          id: "leftPaddleLeafCatch",
          held: "leftPaddleLeaf",
          at: 0,
          while: [{ by: "release", from: 0, to: 0 }],
        }),
        AutoMovieArchetypeCoupling.hold({
          id: "rightPaddleLeafCatch",
          held: "rightPaddleLeaf",
          at: 0,
          while: [{ by: "release", from: 0, to: 0 }],
        }),
      ],
      symmetries: [
        AutoMovieArchetypeLocalFrame.mirrorSides({
          id: "sides",
          across: "x",
          pairs: [["leftPaddleLeaf", "rightPaddleLeaf"], ["leftLeafFace", "rightLeafFace"]],
        }),
      ],
    },
    totalKg: q("mass"),
  });
  return wrap(inner, draw, bindings);
}
