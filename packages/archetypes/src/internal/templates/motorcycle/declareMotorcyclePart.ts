import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartUse,
  IAutoMovieRigChannel,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeBandRoll } from "../../../primitives/physics/AutoMovieArchetypeBandRoll";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";

type E = IAutoMovieModelDeclaration.IExpression<string>;
type Pt = readonly [E, E, E];

const INCH = 0.0254;
const SIDES = [["left", 1], ["right", -1]] as const;
const BODY_SHARE = 6;
const FRONT_TYRE_SHARE = 0.2;
const REAR_TYRE_SHARE = 0.25;

export type MotorcycleKind = "motorcycle" | "scooter";
export type MotorcycleFeet = "pegs" | "board";
export type MotorcycleModel = "cb500Hornet" | "mt07";
export type ScooterModel = "pcx125";
export type MotorcycleAffordance =
  | "seat" | "leftGrip" | "rightGrip" | "leftFlank" | "rightFlank"
  | "leftFootrest" | "rightFootrest" | "floorboard" | "leftFloorboard" | "rightFloorboard"
  | "steering" | "frontSpin" | "rearSpin";
export type MotorcycleDimension =
  | "seatHeight" | "wheelbase" | "width" | "wheelDiameter" | "frontWheelDiameter"
  | "tyreWidth" | "frontTyreWidth" | "rake" | "trail" | "groundClearance"
  | "gripDiameter" | "footrestHeight" | "seatWidth" | "seatDepth" | "pegRadius"
  | "forkRise" | "forkBack" | "bodyWidth" | "tyreGap" | "seatBack" | "steeringLock"
  | "lean" | "pegAhead" | "pegLength" | "boardWidth" | "shieldThickness" | "pedestal"
  | "rimDiameter" | "frontRimDiameter" | "rimDepth" | "hubDiameter" | "spokeDiameter"
  | "axleDiameter" | "seatThickness" | "boardThickness" | "forkTube" | "frameTube"
  | "headTube" | "stemShown" | "shieldGap" | "gripLength" | "mass";
export type MotorcycleColored =
  | "body" | "paint" | "steel" | "alloy" | "tyres" | "seat" | "floorboard" | "lampShell" | "metal";

export interface IMotorcycleBuild {
  readonly bodyDensity: number;
  readonly footrest: Readonly<{ readonly clear: number; readonly depth: number }>;
  readonly lamps: Readonly<{
    readonly shell: readonly [number, number, number];
    readonly head: readonly [number, number, number];
    readonly tail: readonly [number, number, number];
    readonly indicator: readonly [number, number, number];
    readonly underShield: number;
    readonly underBar: number;
    readonly beam: Readonly<{ readonly intensity: number; readonly range: number; readonly cone: number; readonly full: number }>;
  }>;
}

interface ISharedInput
  extends Readonly<Partial<Record<Exclude<MotorcycleDimension, "lean">, E>>> {
  readonly feet?: MotorcycleFeet;
  readonly spokes?: number;
  readonly build?: Readonly<Partial<Pick<IMotorcycleBuild, "footrest" | "lamps">>>;
  readonly colors?: Readonly<Partial<Record<MotorcycleColored, string>>>;
  readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
}
export interface IMotorcyclePartInput extends ISharedInput {
  readonly kind?: "motorcycle";
  readonly model?: MotorcycleModel | "specimen";
}
export interface IScooterPartInput extends ISharedInput {
  readonly kind: "scooter";
  readonly model?: ScooterModel | "specimen";
}
export type AnyMotorcyclePartInput = IMotorcyclePartInput | IScooterPartInput;

export const MOTORCYCLE_COLORS: Readonly<Record<MotorcycleColored, string>> = {
  body: "#a33a2c",
  paint: "#a33a2c",
  steel: "#55595f",
  alloy: "#8a8d91",
  tyres: "#22262b",
  seat: "#22262b",
  floorboard: "#55595f",
  lampShell: "#22262b",
  metal: "#8b9096",
};

export const MOTORCYCLE_BUILD: Readonly<IMotorcycleBuild> = {
  bodyDensity: 1000,
  footrest: { clear: 0.025, depth: 0.03 },
  lamps: {
    shell: [0.15, 0.12, 0.045],
    head: [0.14, 0.11, 0.01],
    tail: [0.12, 0.045, 0.02],
    indicator: [0.045, 0.035, 0.03],
    underShield: 0.15,
    underBar: 0.05,
    beam: { intensity: 12000, range: 60, cone: 30, full: 8 },
  },
};

export const MOTORCYCLE_MODELS = {
  motorcycle: {
    cb500Hornet: {
      seatHeight: 0.785,
      wheelbase: 1.41,
      width: 0.8,
      frontWheelDiameter: 17 * INCH + 2 * 0.12 * 0.7,
      wheelDiameter: 17 * INCH + 2 * 0.16 * 0.6,
      frontRimDiameter: 17 * INCH,
      rimDiameter: 17 * INCH,
      frontTyreWidth: 0.12,
      tyreWidth: 0.16,
      rake: 25.5,
      trail: 0.102,
      groundClearance: 0.145,
      mass: 191,
    },
    mt07: {
      seatHeight: 0.805,
      wheelbase: 1.4,
      width: 0.745,
      frontWheelDiameter: 17 * INCH + 2 * 0.12 * 0.7,
      wheelDiameter: 17 * INCH + 2 * 0.18 * 0.55,
      frontRimDiameter: 17 * INCH,
      rimDiameter: 17 * INCH,
      frontTyreWidth: 0.12,
      tyreWidth: 0.18,
      rake: 24 + 50 / 60,
      trail: 0.09,
      groundClearance: 0.14,
      mass: 182,
    },
  },
  scooter: {
    pcx125: {
      seatHeight: 0.763,
      wheelbase: 1.315,
      width: 0.74,
      frontWheelDiameter: 14 * INCH + 2 * 0.11 * 0.7,
      wheelDiameter: 13 * INCH + 2 * 0.13 * 0.7,
      frontRimDiameter: 14 * INCH,
      rimDiameter: 13 * INCH,
      frontTyreWidth: 0.11,
      tyreWidth: 0.13,
      rake: 26.5,
      trail: 0.08,
      groundClearance: 0.135,
      mass: 134,
    },
  },
} as const;

export const MOTORCYCLE_UNITS: Readonly<Record<MotorcycleDimension, AutoMovieModelUnit>> = {
  seatHeight: "m", wheelbase: "m", width: "m", wheelDiameter: "m", frontWheelDiameter: "m",
  tyreWidth: "m", frontTyreWidth: "m", rake: "degrees", trail: "m", groundClearance: "m",
  gripDiameter: "m", footrestHeight: "m", seatWidth: "m", seatDepth: "m", pegRadius: "m",
  forkRise: "m", forkBack: "m", bodyWidth: "m", tyreGap: "m", seatBack: "m",
  steeringLock: "degrees", lean: "degrees", pegAhead: "m", pegLength: "m", boardWidth: "m",
  shieldThickness: "m", pedestal: "m", rimDiameter: "m", frontRimDiameter: "m", rimDepth: "m",
  hubDiameter: "m", spokeDiameter: "m", axleDiameter: "m", seatThickness: "m", boardThickness: "m",
  forkTube: "m", frameTube: "m", headTube: "m", stemShown: "m", shieldGap: "m", gripLength: "m", mass: "kg",
};

const SHARED_REFERENCE = {
  bodyWidth: 0.3,
  tyreGap: 0.02,
  seatBack: 0.245,
  steeringLock: 35,
  rimDepth: 0.025,
  hubDiameter: 0.1,
  spokeDiameter: 0.022,
  axleDiameter: 0.024,
  seatThickness: 0.06,
  forkTube: 0.036,
  frameTube: 0.05,
  stemShown: 0.04,
  gripLength: 0.12,
  pegAhead: 0.05,
  pegLength: 0.15,
  headTube: 0.14,
  boardWidth: 0.4,
  boardThickness: 0.03,
  shieldThickness: 0.04,
  shieldGap: 0.03,
  pedestal: 0.25,
  seatWidth: 0.3,
  seatDepth: 0.35,
  gripDiameter: 0.022225,
  forkRise: 0.2,
  forkBack: 0.3,
  pegRadius: 0.012,
} as const;

const half = (v: E): E => AutoMovieArchetypeMeasure.product([0.5, v]);
const prod = (...vs: [E, E, ...E[]]): E => AutoMovieArchetypeMeasure.product(vs);
const sum = (...vs: [E, E, ...E[]]): E => AutoMovieArchetypeMeasure.sum(vs);
const diff = (a: E, b: E): E => AutoMovieArchetypeMeasure.difference(a, b);
const neg = (v: E): E => AutoMovieArchetypeMeasure.product([-1, v]);
const cos = (deg: E): E => AutoMovieArchetypeMeasure.cos(deg);
const sin = (deg: E): E => AutoMovieArchetypeMeasure.sin(deg);
const idFrame = (xyz: Pt = [0, 0, 0]): IAutoMoviePartPort["frame"] => AutoMovieArchetypeLocalFrame.turns(xyz, []);
const anchor = (xyz: Pt) => ({ part: null, offset: { x: xyz[0], y: xyz[1], z: xyz[2] } });

/** Declare a motorcycle or step-through scooter with steering fork hinge, spoked wheels, pegs or floorboard/shield, and lamps. */
export function declareMotorcyclePart(params: AnyMotorcyclePartInput = { kind: "motorcycle" }): IAutoMoviePartAssembly {
  const kind: MotorcycleKind = params.kind ?? "motorcycle";
  const feet: MotorcycleFeet = params.feet ?? (kind === "scooter" ? "board" : "pegs");
  const board = feet === "board";
  const spokes = params.spokes ?? 10;
  const drawings = params.drawings;
  const colors: Readonly<Record<MotorcycleColored, string>> = { ...MOTORCYCLE_COLORS, ...params.colors };
  const lamps = { ...MOTORCYCLE_BUILD.lamps, ...params.build?.lamps };
  const footrest = { ...MOTORCYCLE_BUILD.footrest, ...params.build?.footrest };

  const specDefaults: Readonly<Record<string, number>> = kind === "scooter"
    ? (params.model === "specimen" ? MOTORCYCLE_MODELS.scooter.pcx125 : MOTORCYCLE_MODELS.scooter.pcx125)
    : params.model === "mt07"
      ? MOTORCYCLE_MODELS.motorcycle.mt07
      : MOTORCYCLE_MODELS.motorcycle.cb500Hornet;

  const s = (name: Exclude<MotorcycleDimension, "lean">): E =>
    params[name] ?? specDefaults[name] ?? (name === "footrestHeight" ? (kind === "scooter" ? 0.275 : 0.34) : SHARED_REFERENCE[name as keyof typeof SHARED_REFERENCE]);

  const seatHeight = s("seatHeight");
  const wheelbase = s("wheelbase");
  const width = s("width");
  const wheelDiameter = s("wheelDiameter");
  const frontWheelDiameter = s("frontWheelDiameter");
  const tyreWidth = s("tyreWidth");
  const frontTyreWidth = s("frontTyreWidth");
  const rake = s("rake");
  const trail = s("trail");
  const groundClearance = s("groundClearance");
  const gripDiameter = s("gripDiameter");
  const footrestHeight = s("footrestHeight");
  const seatWidth = s("seatWidth");
  const seatDepth = s("seatDepth");
  const pegRadius = s("pegRadius");
  const forkRise = s("forkRise");
  const forkBack = s("forkBack");
  const bodyWidth = s("bodyWidth");
  const tyreGap = s("tyreGap");
  const seatBack = s("seatBack");
  const steeringLock = s("steeringLock");
  const pegAhead = s("pegAhead");
  const pegLength = s("pegLength");
  const boardWidth = s("boardWidth");
  const shieldThickness = s("shieldThickness");
  const pedestal = s("pedestal");
  const rimDiameter = s("rimDiameter");
  const frontRimDiameter = s("frontRimDiameter");
  const rimDepth = s("rimDepth");
  const hubDiameter = s("hubDiameter");
  const spokeDiameter = s("spokeDiameter");
  const axleDiameter = s("axleDiameter");
  const seatThickness = s("seatThickness");
  const boardThickness = s("boardThickness");
  const forkTube = s("forkTube");
  const frameTube = s("frameTube");
  const headTube = s("headTube");
  const stemShown = s("stemShown");
  const shieldGap = s("shieldGap");
  const gripLength = s("gripLength");
  const mass = s("mass");

  const frontRadius = half(frontWheelDiameter);
  const rearRadius = half(wheelDiameter);
  const stay = half(forkTube);
  const tube = half(frameTube);
  const spindle = half(axleDiameter);
  const grip = half(gripDiameter);
  const seated = neg(seatBack);
  const front = half(wheelbase);
  const rear = prod(-0.5, wheelbase);

  const groundPt: Pt = [0, 0, sum(front, trail)];
  const upAlong = (from: Pt, dist: E): Pt => [from[0], sum(from[1], prod(dist, cos(rake))), diff(from[2], prod(dist, sin(rake)))];
  const steerer = (dist: E): Pt => upAlong(groundPt, dist);
  const bars: Pt = [0, sum(seatHeight, forkRise), diff(front, forkBack)];
  const top = sum(prod(bars[1], cos(rake)), prod(sum(forkBack, trail), sin(rake)));
  const low = sum(prod(frontRadius, cos(rake)), prod(trail, sin(rake)));

  const frontAxle: Pt = [0, frontRadius, front];
  const rearAxle: Pt = [0, rearRadius, rear];
  const rearEnd = sum(rear, rearRadius, tyreGap);
  const frontEnd = diff(diff(front, frontRadius), tyreGap);
  const bodyFront = board ? sum(seated, pedestal) : frontEnd;
  const bodyTop = diff(seatHeight, seatThickness);
  const shieldBack = diff(frontEnd, shieldThickness);
  const boardUnder = diff(footrestHeight, boardThickness);
  const leg = board ? sum(frontRadius, tyreGap, stay) : diff(top, low);
  const crown = upAlong(frontAxle, leg);
  const throat: E = board ? AutoMovieArchetypeMeasure.quantity("shieldLength") : diff(diff(top, stemShown), headTube);
  const collar = diff(top, stemShown);
  const headFoot = steerer(throat);
  const head = steerer(top);
  const riser = steerer(diff(top, half(stemShown)));
  const headMiddle = steerer(half(sum(throat, collar)));
  const shieldStation = diff(frontEnd, half(shieldThickness));
  const frontLeg = sum(half(frontTyreWidth), tyreGap, stay);
  const rearLeg = sum(half(tyreWidth), tyreGap, stay);

  const paintM = (share?: number): AutoMovieArchetypeMatter.Matter => ({
    ...AutoMovieArchetypeMatter.shared("steel"),
    color: colors.paint,
    weight: share === undefined ? { type: "allocated" } : { type: "allocated", share },
  });
  const absM = (color = colors.floorboard): AutoMovieArchetypeMatter.Matter => ({
    ...AutoMovieArchetypeMatter.shared("abs"),
    color,
    weight: { type: "allocated" },
  });
  const steelM = { ...AutoMovieArchetypeMatter.shared("steel"), color: colors.steel, weight: { type: "allocated" as const } };
  const alloyM = { ...AutoMovieArchetypeMatter.shared("aluminium"), color: colors.alloy, weight: { type: "allocated" as const } };
  const seatM = { ...AutoMovieArchetypeMatter.shared("foamRubber"), color: colors.seat, weight: { type: "allocated" as const } };
  const tyreM = (share: number): AutoMovieArchetypeMatter.Matter => ({
    ...AutoMovieArchetypeMatter.shared("rubber"),
    color: colors.tyres,
    weight: { type: "allocated", share },
  });

  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
  const frames: Record<string, Record<string, IAutoMoviePartPort>> = {
    body: { base: AutoMovieArchetypeLocalFrame.port(idFrame(), "base") },
  };
  const frameSites: Record<string, Record<string, IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>>> = { body: {} };
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};
  const bands: Record<string, AutoMovieArchetypeBandRoll.IInput> = {};
  const pubPorts: Record<string, IAutoMoviePartAssembly.IRef> = {
    base: AutoMovieArchetypePart.ref("body", "base"),
  };
  const pubSites: Record<string, IAutoMoviePartAssembly.IRef> = {};

  const ensureFrame = (owner: string) => {
    if (frames[owner] === undefined) frames[owner] = {};
    if (frameSites[owner] === undefined) frameSites[owner] = {};
  };
  const addLeaf = (
    owner: string,
    key: string,
    shape: IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.Shape, string>,
    matter: AutoMovieArchetypeMatter.Matter,
    frame = idFrame(),
  ): void => {
    ensureFrame(owner);
    const id = `${owner}-${key}`;
    frames[owner]![`m-${id}`] = AutoMovieArchetypeLocalFrame.port(frame, "support");
    uses[id] = AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.leaf({
        element: { ...matter, shape },
        ports: { origin: AutoMovieArchetypeLocalFrame.port(idFrame(), "base") },
        ...(drawings?.[id] === undefined ? {} : { drawing: drawings[id] }),
      }),
    );
    joins[id] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref(owner, `m-${id}`),
      AutoMovieArchetypePart.ref(id, "origin"),
    );
  };
  const rod = (owner: string, key: string, r: E, from: Pt, to: Pt, matter: AutoMovieArchetypeMatter.Matter) =>
    addLeaf(owner, key, { type: "strut", from: anchor(from), to: anchor(to), radius: r }, matter);
  const crossing = (owner: string, key: string, r: E, at: Pt, hw: E, matter: AutoMovieArchetypeMatter.Matter) =>
    addLeaf(owner, key, { type: "tube", stations: [{ y: 0, outer: r, inner: 0 }, { y: prod(2, hw), outer: r, inner: 0 }] }, matter, AutoMovieArchetypeLocalFrame.facing([diff(at[0], hw), at[1], at[2]], [1, 0, 0]));
  const block = (owner: string, key: string, a: Pt, b: Pt, matter: AutoMovieArchetypeMatter.Matter) =>
    addLeaf(owner, key, { type: "box", width: diff(b[0], a[0]), height: diff(b[1], a[1]), depth: diff(b[2], a[2]) }, matter, idFrame([half(sum(a[0], b[0])), half(sum(a[1], b[1])), half(sum(a[2], b[2]))]));

  // Body frame, seat, rear axle, head tube, neck.
  block("body", "body", [prod(-0.5, bodyWidth), groundClearance, rearEnd], [half(bodyWidth), bodyTop, bodyFront], paintM(BODY_SHARE));
  addLeaf("body", "seat", { type: "box", width: seatWidth, height: seatThickness, depth: seatDepth }, seatM, idFrame([0, diff(seatHeight, half(seatThickness)), seated]));
  frameSites.body!.seat = AutoMovieArchetypeContact.seat({ frame: idFrame([0, seatHeight, sum(seated, half(seatDepth))]), width: seatWidth, depth: seatDepth });
  pubSites.seat = AutoMovieArchetypePart.ref("body", "seat");
  crossing("body", "rearAxle", spindle, rearAxle, sum(rearLeg, stay), alloyM);
  rod("body", "headTube", tube, headFoot, steerer(collar), paintM());
  rod("body", "neck", tube, board ? [0, headFoot[1], shieldStation] : [0, diff(bodyTop, tube), diff(bodyFront, tube)], headMiddle, paintM());

  // Steering hinge (fork, yoke, stem, riser, handlebar, grips).
  const steerFrame = AutoMovieArchetypeLocalFrame.turns(head, [{ axis: "x", degrees: neg(rake) }]);
  frames.body!.steeringPivot = AutoMovieArchetypeLocalFrame.port(steerFrame, "support");
  frames.steering = { root: AutoMovieArchetypeLocalFrame.port(steerFrame, "base") };
  frameSites.steering = {};
  crossing("steering", "frontAxle", spindle, frontAxle, sum(frontLeg, stay), alloyM);
  crossing("steering", "yoke", stay, crown, frontLeg, steelM);
  rod("steering", "yokeStem", spindle, crown, board ? steerer(sum(low, leg, stay)) : riser, steelM);
  rod("steering", "stem", spindle, headMiddle, head, steelM);
  rod("steering", "riser", spindle, riser, bars, steelM);
  crossing("steering", "handlebar", grip, bars, half(width), steelM);
  joins.steering = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", "steeringPivot"), AutoMovieArchetypePart.ref("steering", "root"), [neg(steeringLock), steeringLock], { home: 0 });
  controls.steering = { joint: "steering" };

  // Rear swingarms, front forks, handlebar grips.
  for (const [side, sign] of SIDES) {
    rod("body", `${side}Swingarm`, stay, [prod(sign, rearLeg), rearAxle[1], rearAxle[2]], [prod(sign, rearLeg), half(sum(groundClearance, bodyTop)), rearEnd], alloyM);
    rod("steering", `${side}Fork`, stay, [prod(sign, frontLeg), frontAxle[1], frontAxle[2]], [prod(sign, frontLeg), crown[1], crown[2]], alloyM);
    frameSites.steering![`${side}Grip`] = AutoMovieArchetypeContact.grip({
      frame: AutoMovieArchetypeLocalFrame.facing([prod(0.5 * sign, diff(width, gripLength)), bars[1], bars[2]], [0, 1, 0], [sign, 0, 0]),
      length: gripLength,
      radius: grip,
    });
    pubSites[`${side}Grip`] = AutoMovieArchetypePart.ref("steering", `${side}Grip`);
  }

  // Lamps (solid shells + lenses; channel outputs are omitted on the static part API).
  const frontLampOwner = board ? "body" : "steering";
  const frontLampAt: Pt = board ? [0, diff(headFoot[1], lamps.underShield), frontEnd] : [0, diff(bars[1], lamps.underBar), sum(bars[2], grip)];
  const rearLampAt: Pt = [0, diff(seatHeight, half(seatThickness)), diff(seated, half(seatDepth))];
  addLeaf(frontLampOwner, "headlampShell", { type: "box", width: lamps.shell[0], height: lamps.shell[1], depth: lamps.shell[2] }, absM(colors.lampShell), idFrame([frontLampAt[0], frontLampAt[1], sum(frontLampAt[2], 0.5 * lamps.shell[2])]));
  addLeaf(frontLampOwner, "headlamp", { type: "box", width: lamps.head[0], height: lamps.head[1], depth: lamps.head[2] }, absM("#d9d9d9"), idFrame([frontLampAt[0], frontLampAt[1], sum(frontLampAt[2], lamps.shell[2] + 0.5 * lamps.head[2])]));
  addLeaf("body", "tailLamp", { type: "box", width: lamps.tail[0], height: lamps.tail[1], depth: lamps.tail[2] }, absM("#661414"), idFrame([rearLampAt[0], rearLampAt[1], diff(rearLampAt[2], 0.5 * lamps.tail[2])]));
  for (const [side, sign] of SIDES) {
    addLeaf(frontLampOwner, `frontIndicator${side}`, { type: "box", width: lamps.indicator[0], height: lamps.indicator[1], depth: lamps.indicator[2] }, absM("#994414"), idFrame([prod(0.5 * sign, lamps.shell[0] + lamps.indicator[0]), frontLampAt[1], sum(frontLampAt[2], 0.5 * lamps.shell[2])]));
    addLeaf("body", `rearIndicator${side}`, { type: "box", width: lamps.indicator[0], height: lamps.indicator[1], depth: lamps.indicator[2] }, absM("#994414"), idFrame([prod(0.5 * sign, lamps.tail[0] + lamps.indicator[0]), rearLampAt[1], diff(rearLampAt[2], 0.5 * lamps.tail[2])]));
  }

  // Floorboard/shield OR side foot pegs.
  if (board) {
    const across = half(boardWidth);
    const depth = diff(shieldBack, bodyFront);
    block("body", "floorboard", [neg(across), boardUnder, bodyFront], [across, footrestHeight, shieldBack], absM(colors.floorboard));
    block("body", "shield", [neg(across), boardUnder, shieldBack], [across, headFoot[1], frontEnd], paintM());
    rod("steering", "lowerStem", spindle, steerer(sum(low, leg)), headMiddle, steelM);
    const mid: Pt = [0, footrestHeight, half(sum(bodyFront, shieldBack))];
    frameSites.body!.floorboard = AutoMovieArchetypeContact.pad({ frame: idFrame(mid), width: boardWidth, depth });
    pubSites.floorboard = AutoMovieArchetypePart.ref("body", "floorboard");
    for (const [side, sign] of SIDES) {
      frameSites.body![`${side}Floorboard`] = AutoMovieArchetypeContact.point({ frame: idFrame([prod(0.25 * sign, boardWidth), mid[1], mid[2]]) });
      pubSites[`${side}Floorboard`] = AutoMovieArchetypePart.ref("body", `${side}Floorboard`);
    }
  } else {
    for (const [side, sign] of SIDES) {
      const root: Pt = [prod(0.5 * sign, bodyWidth), diff(footrestHeight, pegRadius), sum(seated, pegAhead)];
      rod("body", `${side}Peg`, pegRadius, root, [sum(root[0], prod(sign, pegLength)), root[1], root[2]], steelM);
      frameSites.body![`${side}Footrest`] = AutoMovieArchetypeContact.pad({
        frame: idFrame([sum(root[0], prod(sign, sum(half(pegLength), footrest.clear))), footrestHeight, root[2]]),
        width: diff(pegLength, 2 * footrest.clear),
        depth: footrest.depth,
      });
      pubSites[`${side}Footrest`] = AutoMovieArchetypePart.ref("body", `${side}Footrest`);
      frameSites.body![`${side}Flank`] = AutoMovieArchetypeContact.point({
        frame: AutoMovieArchetypeLocalFrame.facing([prod(0.5 * sign, seatWidth), diff(seatHeight, half(seatThickness)), seated], [sign, 0, 0], [0, 0, 1]),
      });
      pubSites[`${side}Flank`] = AutoMovieArchetypePart.ref("body", `${side}Flank`);
    }
  }

  // Spoked wheels with rolling bands and mark ports.
  const addWheel = (spin: string, owner: string, centre: Pt, radius: E, tw: E, rimD: E, tyreShare: number) => {
    const wFrame = AutoMovieArchetypeLocalFrame.facing(centre, [1, 0, 0], [0, 0, 1]);
    const nearFrame = AutoMovieArchetypeLocalFrame.facing([diff(centre[0], half(tw)), centre[1], centre[2]], [1, 0, 0], [0, 0, 1]);
    const rimOuter = half(rimD);
    const rimInner = diff(rimOuter, rimDepth);
    const hubR = half(hubDiameter);
    frames[owner]![`${spin}Pivot`] = AutoMovieArchetypeLocalFrame.port(wFrame, "support");
    frames[spin] = {
      root: AutoMovieArchetypeLocalFrame.port(wFrame, "base"),
      treadAt: AutoMovieArchetypeLocalFrame.port(nearFrame, "support"),
      [`${spin}Mark`]: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([centre[0], centre[1], sum(centre[2], radius)], [1, 0, 0], [0, 0, 1]), "both"),
    };
    addLeaf(spin, "tyre", { type: "tube", stations: [{ y: 0, outer: radius, inner: rimOuter }, { y: tw, outer: radius, inner: rimOuter }] }, tyreM(tyreShare), nearFrame);
    addLeaf(spin, "rim", { type: "tube", stations: [{ y: 0, outer: rimOuter, inner: rimInner }, { y: tw, outer: rimOuter, inner: rimInner }] }, alloyM, nearFrame);
    addLeaf(spin, "hub", { type: "tube", stations: [{ y: 0, outer: hubR, inner: spindle }, { y: tw, outer: hubR, inner: spindle }] }, alloyM, nearFrame);
    const spokeId = `${spin}-spoke`;
    frames[spin]![`m-${spokeId}`] = AutoMovieArchetypeLocalFrame.port(wFrame, "support");
    uses[spokeId] = AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.leaf({
        element: { ...alloyM, shape: { type: "strut", from: anchor([0, 0, 0]), to: anchor([0, rimInner, 0]), radius: half(spokeDiameter) } },
        ports: { origin: AutoMovieArchetypeLocalFrame.port(idFrame(), "base") },
      }),
      { course: { shape: { type: "circle" }, count: spokes, least: 3 } },
    );
    joins[spokeId] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(spin, `m-${spokeId}`), AutoMovieArchetypePart.ref(spokeId, "origin"));
    joins[spin] = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref(owner, `${spin}Pivot`), AutoMovieArchetypePart.ref(spin, "root"), "endless");
    controls[spin] = { joint: spin };
    pubPorts[`${spin}Mark`] = AutoMovieArchetypePart.ref(spin, `${spin}Mark`);
    bands[`${spin}Road`] = AutoMovieArchetypeBandRoll.of({
      at: AutoMovieArchetypePart.ref(spin, "treadAt"),
      axis: { joint: spin },
      coaxialGap: 0,
      coaxialAngle: 0,
      radius,
      interval: [0, tw],
      material: "rubber",
    });
  };
  addWheel("frontSpin", "steering", frontAxle, frontRadius, frontTyreWidth, frontRimDiameter, FRONT_TYRE_SHARE);
  addWheel("rearSpin", "body", rearAxle, rearRadius, tyreWidth, rimDiameter, REAR_TYRE_SHARE);

  for (const [owner, ports] of Object.entries(frames)) {
    uses[owner] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(ports, frameSites[owner]));
  }
  const channels: IAutoMovieRigChannel[] = [];
  const assembly = AutoMovieArchetypePart.assemble({
    base: "body",
    uses,
    joins,
    ports: pubPorts,
    sites: pubSites,
    controls,
    bands,
    rig: {
      ...(channels.length === 0 ? {} : { channels }),
      symmetries: [
        AutoMovieArchetypeLocalFrame.mirrorSides({
          id: "sides",
          across: "x",
          opposed: ["steering"],
          pairs: [
            ["leftGrip", "rightGrip"],
            ...(board
              ? ([["leftFloorboard", "rightFloorboard"]] as const)
              : ([["leftFootrest", "rightFootrest"], ["leftFlank", "rightFlank"]] as const)),
          ],
        }),
      ],
    },
    totalKg: mass,
  });

  if (!board) return assembly;
  // Note: uses.drawn is retained because IAutoMoviePartAssembly has no assembly-level `bindings` field.
  return AutoMovieArchetypePart.assemble({
    base: "drawn",
    uses: {
      drawn: AutoMovieArchetypePart.use(assembly, {
        draw: AutoMovieArchetypeDraw.draw({
          family: "scooterShield",
          units: { shieldRun: "m", forkAngle: "degrees", shieldLength: "m" },
          laws: {
            shieldLength: { type: "incline", projection: "shieldRun", angle: "forkAngle", axis: "across" },
          },
        }),
        bindings: {
          shieldRun: diff(sum(trail, frontRadius, tyreGap), shieldGap),
          forkAngle: rake,
        },
      }),
    },
    joins: {},
    ports: Object.fromEntries(Object.keys(pubPorts).map((k) => [k, AutoMovieArchetypePart.ref("drawn", k)])),
    sites: Object.fromEntries(Object.keys(pubSites).map((k) => [k, AutoMovieArchetypePart.ref("drawn", k)])),
    controls: Object.fromEntries(Object.keys(controls).map((k) => [k, AutoMovieArchetypePart.ref("drawn", k)])),
    bands: Object.fromEntries(Object.keys(bands).map((k) => [k, AutoMovieArchetypePart.ref("drawn", k)])),
    totalKg: mass,
  });
}
