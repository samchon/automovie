import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelCoupling,
  IAutoMovieModelDeclaration,
  IAutoMovieModelSource,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeBandRoll } from "../../../primitives/physics/AutoMovieArchetypeBandRoll";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeCoupling } from "../../../primitives/physics/AutoMovieArchetypeCoupling";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";

type E = IAutoMovieModelDeclaration.IExpression<string>;
type Pt = readonly [E, E, E];

const INCH = 0.0254;
const POUND = 0.45359237;
const FLOOR_SHARE = 0.2;
const WALL_SHARE = 0.1;
const TYRE_SHARE = 0.08;
const GORE_SHARE = 0.05;
const HOOD_GORES = 3;
const DEFAULT_HOOD_CLOTH = 0.004;
const SIDES = [["Left", 1], ["Right", -1]] as const;

export type PramAffordance =
  | "grip"
  | "bassinet"
  | "axleStep"
  | "frontLeftSpin"
  | "frontRightSpin"
  | "backLeftSpin"
  | "backRightSpin"
  | "frontLeftSwivel"
  | "frontRightSwivel"
  | "hood"
  | "hoodFold"
  | "brake"
  | "brakePedal";

export type PramDrawnDimension =
  | "length"
  | "width"
  | "handleHeight"
  | "frontWheelDiameter"
  | "rearWheelDiameter"
  | "mass";

export type PramSize = "published" | "specimen";

export type PramDimension =
  | PramDrawnDimension
  | "clearance"
  | "depth"
  | "floor"
  | "reach"
  | "grip"
  | "wheelWidth"
  | "wall"
  | "tyreDepth"
  | "wheelRim"
  | "spokeDiameter"
  | "castorTrail";

export type PramColored = "cloth" | "hood" | "frame" | "handle" | "wheels" | "tyres";

export interface IPramWheel {
  readonly front: number;
  readonly rear: number;
}

export interface IPramBuild {
  readonly hold: number;
  readonly pedal: number;
  readonly beside: number;
  readonly hub: number;
  readonly head: number;
}

export interface IPramHood {
  readonly radius: number;
  readonly cover: number;
  readonly cloth?: number;
}

export interface IPramBrake {
  readonly travel: number;
  readonly pedalLength: number;
  readonly pedalWidth: number;
}

export interface IPramPartInput
  extends Readonly<Partial<Record<PramDimension, IAutoMovieModelDeclaration.IBind<number, string>>>> {
  readonly spokes?: number;
  readonly frontWheels?: "swivel" | "fixed";
  readonly hood?: Readonly<IPramHood>;
  readonly brake?: Readonly<IPramBrake>;
  readonly build?: Readonly<Partial<IPramBuild>>;
  readonly colors?: Readonly<Partial<Record<PramColored, string>>>;
  readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
}

export const PRAM_WHEEL: Readonly<IPramWheel> = {
  front: (8.5 * INCH) / 2,
  rear: (12 * INCH) / 2,
};

export const PRAM_BUILD: Readonly<IPramBuild> = {
  hold: 0.5,
  pedal: 0.012,
  beside: 0.005,
  hub: 0.008,
  head: 3,
};

export const PRAM_COLORS: Readonly<Record<PramColored, string>> = {
  cloth: "#3a4a6b",
  hood: "#2e3b57",
  frame: "#8a8d91",
  handle: "#2c2f33",
  wheels: "#55595f",
  tyres: "#1d1f22",
};

export const PRAM_UNITS: Readonly<Record<PramDimension, AutoMovieModelUnit>> = {
  length: "m",
  width: "m",
  handleHeight: "m",
  frontWheelDiameter: "m",
  rearWheelDiameter: "m",
  wheelWidth: "m",
  mass: "kg",
  clearance: "m",
  depth: "m",
  floor: "m",
  reach: "m",
  grip: "m",
  wall: "m",
  tyreDepth: "m",
  wheelRim: "m",
  spokeDiameter: "m",
  castorTrail: "m",
};

const PRAM_BUGABOO_SOURCE: IAutoMovieModelSource = {
  type: "several",
  sources: [
    {
      type: "web",
      title: "Modern Nursery, Bugaboo Fox 5",
      address: "https://www.modernnursery.com/collections/all/products/bugaboo-fox-5-stroller",
    },
    {
      type: "web",
      title: "Bugaboo, refurbished Fox 5 base",
      address: "https://www.bugaboo.com/fr-en/refurbished/refurbished-parts/refurbished-bugaboo-fox-5-base-graphitegrey-melange-PP100052022.html",
    },
    {
      type: "web",
      title: "Snuggle Bugz, Bugaboo Fox 5 review",
      address: "https://snugglebugz.ca/learning_centre/bugaboo-fox-5-stroller-review",
    },
  ],
  reads: "36.6 x 23.6 x 41.3 in open, 22.9 to 27.8 lb by configuration, 8.5 in front and 12 in rear wheels",
};

export const PRAM_BANDS: Readonly<Record<PramDrawnDimension, IAutoMovieModelBand | IAutoMovieModelValue>> = {
  length: AutoMovieArchetypeDraw.value("m", 36.6 * INCH, PRAM_BUGABOO_SOURCE),
  width: AutoMovieArchetypeDraw.value("m", 23.6 * INCH, PRAM_BUGABOO_SOURCE),
  handleHeight: AutoMovieArchetypeDraw.value("m", 41.3 * INCH, {
    ...PRAM_BUGABOO_SOURCE,
    reads: "36.6 x 23.6 x 41.3 in open, 22.9 to 27.8 lb by configuration, 8.5 in front and 12 in rear wheels; its height open, the push bar's",
  }),
  frontWheelDiameter: AutoMovieArchetypeDraw.value("m", 2 * PRAM_WHEEL.front, PRAM_BUGABOO_SOURCE),
  rearWheelDiameter: AutoMovieArchetypeDraw.value("m", 2 * PRAM_WHEEL.rear, PRAM_BUGABOO_SOURCE),
  mass: AutoMovieArchetypeDraw.band("kg", 22.9 * POUND, 27.8 * POUND, PRAM_BUGABOO_SOURCE),
};

export const PRAM_REFERENCE = {
  clearance: 0.15,
  depth: 0.25,
  floor: 0.03,
  reach: 0.3,
  grip: 0.03,
} as const;

const PRAM_ESTIMATES: Readonly<Record<PramDimension, number>> = {
  length: 36.6 * INCH,
  width: 23.6 * INCH,
  handleHeight: 41.3 * INCH,
  frontWheelDiameter: 2 * PRAM_WHEEL.front,
  rearWheelDiameter: 2 * PRAM_WHEEL.rear,
  mass: (22.9 * POUND + 27.8 * POUND) / 2,
  ...PRAM_REFERENCE,
  wheelWidth: 0.03,
  wall: 0.02,
  tyreDepth: 0.02,
  wheelRim: 0.012,
  spokeDiameter: 0.008,
  castorTrail: 0.03,
};

const half = (v: E): E => AutoMovieArchetypeMeasure.product([0.5, v]);
const prod = (...vs: [E, E, ...E[]]): E => AutoMovieArchetypeMeasure.product(vs);
const sum = (...vs: [E, E, ...E[]]): E => AutoMovieArchetypeMeasure.sum(vs);
const diff = (a: E, b: E): E => AutoMovieArchetypeMeasure.difference(a, b);
const neg = (v: E): E => AutoMovieArchetypeMeasure.product([-1, v]);
const ratio = (a: E, b: E): E => AutoMovieArchetypeMeasure.ratio(a, b);
const idFrame = (xyz: Pt = [0, 0, 0]): IAutoMoviePartPort["frame"] => AutoMovieArchetypeLocalFrame.turns(xyz, []);
const anchor = (xyz: Pt) => ({ part: null, offset: { x: xyz[0], y: xyz[1], z: xyz[2] } });

/** Declare a pram on four spoked wheels with bassinet, push bar, optional swivel casters, hood and brake. */
export function declarePramPart(params: IPramPartInput = {}): IAutoMoviePartAssembly {
  const { frontWheels = "swivel", hood, brake, build, spokes = 8, colors: colorPatch, drawings } = params;
  const colors: Readonly<Record<PramColored, string>> = { ...PRAM_COLORS, ...colorPatch };
  const form: IPramBuild = { ...PRAM_BUILD, ...build };
  const free = frontWheels === "swivel";
  const s = (name: PramDimension): E => params[name] ?? PRAM_ESTIMATES[name];

  const length = s("length");
  const width = s("width");
  const handleHeight = s("handleHeight");
  const frontWheelDiameter = s("frontWheelDiameter");
  const rearWheelDiameter = s("rearWheelDiameter");
  const clearance = s("clearance");
  const depth = s("depth");
  const floor = s("floor");
  const reach = s("reach");
  const grip = s("grip");
  const wheelWidth = s("wheelWidth");
  const wall = s("wall");
  const tyreDepth = s("tyreDepth");
  const wheelRim = s("wheelRim");
  const spokeDiameter = s("spokeDiameter");
  const castorTrail = s("castorTrail");
  const mass = s("mass");

  const frontRadius = half(frontWheelDiameter);
  const rearRadius = half(rearWheelDiameter);
  const tube = half(grip);
  const bed = diff(diff(diff(length, reach), frontRadius), tube);
  const front = half(bed);
  const back = prod(-0.5, bed);
  const across = diff(width, prod(2, wheelWidth));
  const rods = diff(diff(across, grip), prod(2, form.beside));
  const middle = half(diff(width, wheelWidth));
  const under = sum(rearWheelDiameter, clearance);
  const bedded = sum(under, floor);
  const rim = sum(under, depth);
  const side = half(across);
  const crown = sum(frontWheelDiameter, form.beside, tube);
  const pinned = sum(front, castorTrail);
  const head = sum(crown, prod(form.head, tube));
  const innerSize = (whole: E): E => diff(whole, prod(2, wall));

  const frameM = { ...AutoMovieArchetypeMatter.shared("aluminium"), color: colors.frame, weight: { type: "allocated" as const } };
  const handleM = { ...AutoMovieArchetypeMatter.shared("aluminium"), color: colors.handle, weight: { type: "allocated" as const } };
  const pedalM = { ...AutoMovieArchetypeMatter.shared("nylon"), color: colors.handle, weight: { type: "allocated" as const } };
  const clothFloorM = { ...AutoMovieArchetypeMatter.shared("foamRubber"), color: colors.cloth, weight: { type: "allocated" as const, share: FLOOR_SHARE } };
  const clothWallM = { ...AutoMovieArchetypeMatter.shared("foamRubber"), color: colors.cloth, weight: { type: "allocated" as const, share: WALL_SHARE } };
  const hoodM = { ...AutoMovieArchetypeMatter.shared("polyester"), color: colors.hood, weight: { type: "allocated" as const, share: GORE_SHARE } };
  const tyreM = { ...AutoMovieArchetypeMatter.shared("rubber"), color: colors.tyres, weight: { type: "allocated" as const, share: TYRE_SHARE } };
  const rimM = { ...AutoMovieArchetypeMatter.shared("nylon"), color: colors.wheels, weight: { type: "allocated" as const } };
  const spokeM = { ...AutoMovieArchetypeMatter.shared("nylon"), color: colors.wheels, weight: { type: "allocated" as const } };

  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
  const frames: Record<string, Record<string, IAutoMoviePartPort>> = {
    body: { base: AutoMovieArchetypeLocalFrame.port(idFrame(), "base") },
  };
  const frameSites: Record<string, Record<string, IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>>> = {
    body: {
      grip: AutoMovieArchetypeContact.grip({
        frame: idFrame([0, handleHeight, diff(back, reach)]),
        length: rods,
        radius: tube,
      }),
      bassinet: AutoMovieArchetypeContact.pad({
        frame: idFrame([0, bedded, 0]),
        width: innerSize(across),
        depth: innerSize(bed),
      }),
      axleStep: AutoMovieArchetypeContact.point({
        frame: idFrame([prod(0.25, rods), sum(rearRadius, tube), back]),
      }),
    },
  };
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};
  const bands: Record<string, AutoMovieArchetypeBandRoll.IInput> = {};
  const pubPorts: Record<string, IAutoMoviePartAssembly.IRef> = {
    base: AutoMovieArchetypePart.ref("body", "base"),
  };
  const pubSites: Record<string, IAutoMoviePartAssembly.IRef> = {
    grip: AutoMovieArchetypePart.ref("body", "grip"),
    bassinet: AutoMovieArchetypePart.ref("body", "bassinet"),
    axleStep: AutoMovieArchetypePart.ref("body", "axleStep"),
  };
  const couplings: IAutoMovieModelDeclaration.IBind<IAutoMovieModelCoupling, string>[] = [];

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

  const rod = (owner: string, key: string, from: Pt, to: Pt, matter = frameM) =>
    addLeaf(owner, key, { type: "strut", from: anchor(from), to: anchor(to), radius: tube }, matter);

  const crossing = (owner: string, key: string, hw: E, y: E, z: E, matter = frameM) =>
    rod(owner, key, [neg(hw), y, z], [hw, y, z], matter);

  // Bassinet floor and four side walls.
  addLeaf(
    "body",
    "bassinet",
    { type: "box", width: across, height: floor, depth: bed },
    clothFloorM,
    idFrame([0, sum(under, half(floor)), 0]),
  );
  const wallH = diff(rim, bedded);
  const wallMidY = sum(bedded, half(wallH));
  addLeaf("body", "wallLeft", { type: "box", width: wall, height: wallH, depth: bed }, clothWallM, idFrame([diff(side, half(wall)), wallMidY, 0]));
  addLeaf("body", "wallRight", { type: "box", width: wall, height: wallH, depth: bed }, clothWallM, idFrame([sum(neg(side), half(wall)), wallMidY, 0]));
  addLeaf("body", "wallBack", { type: "box", width: innerSize(across), height: wallH, depth: wall }, clothWallM, idFrame([0, wallMidY, sum(back, half(wall))]));
  addLeaf("body", "wallFront", { type: "box", width: innerSize(across), height: wallH, depth: wall }, clothWallM, idFrame([0, wallMidY, diff(front, half(wall))]));

  // Chassis axles and push bar.
  crossing("body", "backAxle", middle, rearRadius, back);
  if (!free) crossing("body", "frontAxle", middle, frontRadius, front);
  crossing("body", "pushBar", half(rods), handleHeight, diff(back, reach), handleM);

  // Helper for a spoked wheel rotating about +X.
  const addWheel = (spin: string, owner: string, centre: Pt, radius: E): void => {
    ensureFrame(owner);
    const wFrame = AutoMovieArchetypeLocalFrame.facing(centre, [1, 0, 0], [0, 0, 1]);
    const nearFrame = AutoMovieArchetypeLocalFrame.facing([diff(centre[0], half(wheelWidth)), centre[1], centre[2]], [1, 0, 0], [0, 0, 1]);
    const rimOuter = diff(radius, tyreDepth);
    const rimInner = diff(rimOuter, wheelRim);
    const hubR = sum(tube, form.hub);
    frames[owner]![`${spin}Pivot`] = AutoMovieArchetypeLocalFrame.port(wFrame, "support");
    frames[spin] = {
      root: AutoMovieArchetypeLocalFrame.port(wFrame, "base"),
      treadAt: AutoMovieArchetypeLocalFrame.port(nearFrame, "support"),
      [`${spin}Mark`]: AutoMovieArchetypeLocalFrame.port(
        AutoMovieArchetypeLocalFrame.facing([centre[0], centre[1], sum(centre[2], radius)], [1, 0, 0], [0, 0, 1]),
        "both",
      ),
    };
    addLeaf(spin, "tyre", { type: "tube", stations: [{ y: 0, outer: radius, inner: rimOuter }, { y: wheelWidth, outer: radius, inner: rimOuter }] }, tyreM, nearFrame);
    addLeaf(spin, "rim", { type: "tube", stations: [{ y: 0, outer: rimOuter, inner: rimInner }, { y: wheelWidth, outer: rimOuter, inner: rimInner }] }, rimM, nearFrame);
    addLeaf(spin, "hub", { type: "tube", stations: [{ y: 0, outer: hubR, inner: tube }, { y: wheelWidth, outer: hubR, inner: tube }] }, rimM, nearFrame);
    const spokeId = `${spin}-spoke`;
    frames[spin]![`m-${spokeId}`] = AutoMovieArchetypeLocalFrame.port(wFrame, "support");
    uses[spokeId] = AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.leaf({
        element: { ...spokeM, shape: { type: "strut", from: anchor([0, 0, 0]), to: anchor([0, rimInner, 0]), radius: half(spokeDiameter) } },
        ports: { origin: AutoMovieArchetypeLocalFrame.port(idFrame(), "base") },
      }),
      { course: { shape: { type: "circle" }, count: spokes, least: 3 } },
    );
    joins[spokeId] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref(spin, `m-${spokeId}`),
      AutoMovieArchetypePart.ref(spokeId, "origin"),
    );
    joins[spin] = AutoMovieArchetypePart.hinge(
      AutoMovieArchetypePart.ref(owner, `${spin}Pivot`),
      AutoMovieArchetypePart.ref(spin, "root"),
      "endless",
    );
    controls[spin] = { joint: spin };
    pubPorts[`${spin}Mark`] = AutoMovieArchetypePart.ref(spin, `${spin}Mark`);
    bands[`${spin}Road`] = AutoMovieArchetypeBandRoll.of({
      at: AutoMovieArchetypePart.ref(spin, "treadAt"),
      axis: { joint: spin },
      coaxialGap: 0,
      coaxialAngle: 0,
      radius,
      interval: [0, wheelWidth],
      material: "rubber",
    });
  };

  for (const [name, sign] of SIDES) {
    const inside = prod(0.5 * sign, rods);
    const over = prod(sign, middle);
    const corner = prod(sign, diff(side, wall));
    rod("body", `pushRod${name}`, [corner, rim, back], [inside, handleHeight, diff(back, reach)]);
    rod("body", `back${name}Leg`, [inside, rearRadius, back], [corner, under, sum(back, wall)]);
    rod(
      "body",
      `front${name}Leg`,
      free ? [over, head, pinned] : [inside, frontRadius, front],
      [corner, under, diff(front, wall)],
    );
    const pin = `front${name}Swivel`;
    if (free) {
      const pinFrame = AutoMovieArchetypeLocalFrame.facing([over, crown, pinned], [0, 1, 0], [1, 0, 0]);
      frames.body![`${pin}Pivot`] = AutoMovieArchetypeLocalFrame.port(pinFrame, "support");
      frames[pin] = { root: AutoMovieArchetypeLocalFrame.port(pinFrame, "base") };
      rod(pin, "stub", [inside, frontRadius, front], [over, frontRadius, front]);
      rod(pin, "arm", [inside, frontRadius, front], [inside, crown, front]);
      rod(pin, "crown", [inside, crown, front], [over, crown, pinned]);
      rod(pin, "pin", [over, crown, pinned], [over, head, pinned]);
      joins[pin] = AutoMovieArchetypePart.hinge(
        AutoMovieArchetypePart.ref("body", `${pin}Pivot`),
        AutoMovieArchetypePart.ref(pin, "root"),
        "endless",
      );
      controls[pin] = { joint: pin };
    }
    addWheel(`front${name}Spin`, free ? pin : "body", [over, frontRadius, front], frontRadius);
    addWheel(`back${name}Spin`, "body", [over, rearRadius, back], rearRadius);
  }

  // Optional folding hood (3 nested dome gores, hoodFold follows hood at 0.5).
  if (hood !== undefined) {
    const { radius, cover, cloth = DEFAULT_HOOD_CLOTH } = hood;
    const line: Pt = [0, rim, diff(front, radius)];
    const gore = ratio(cover, HOOD_GORES);
    const hoodFrame = AutoMovieArchetypeLocalFrame.facing(line, [1, 0, 0], [0, 1, 0]);
    const dome = (order: number): IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.Shape, string> => {
      const inset = prod(2 * order, cloth);
      return {
        type: "dome",
        radii: { x: diff(radius, inset), y: diff(half(across), inset), z: diff(radius, inset) },
        wall: cloth,
        latitude: { from: -90, to: 90 },
        arc: { from: diff(prod(order, gore), 90), to: diff(prod(order + 1, gore), 90) },
      };
    };
    addLeaf("body", "hoodFoot", dome(0), hoodM, hoodFrame);
    frames.body!.hoodPivot = AutoMovieArchetypeLocalFrame.port(hoodFrame, "support");
    frames.hood = {
      root: AutoMovieArchetypeLocalFrame.port(hoodFrame, "base"),
      hoodEdge: AutoMovieArchetypeLocalFrame.port(
        AutoMovieArchetypeLocalFrame.turns(
          [0, 0, diff(radius, prod(2 * (HOOD_GORES - 1), cloth))],
          [{ axis: "x", degrees: cover }],
        ),
        "both",
      ),
    };
    addLeaf("hood", "lip", dome(2), hoodM, hoodFrame);
    joins.hood = AutoMovieArchetypePart.hinge(
      AutoMovieArchetypePart.ref("body", "hoodPivot"),
      AutoMovieArchetypePart.ref("hood", "root"),
      [0, prod(HOOD_GORES - 1, gore)],
      { home: 0 },
    );
    controls.hood = { joint: "hood" };
    pubPorts.hoodEdge = AutoMovieArchetypePart.ref("hood", "hoodEdge");

    frames.body!.hoodFoldPivot = AutoMovieArchetypeLocalFrame.port(hoodFrame, "support");
    frames.hoodFold = { root: AutoMovieArchetypeLocalFrame.port(hoodFrame, "base") };
    addLeaf("hoodFold", "middle", dome(1), hoodM, hoodFrame);
    joins.hoodFold = AutoMovieArchetypePart.hinge(
      AutoMovieArchetypePart.ref("body", "hoodFoldPivot"),
      AutoMovieArchetypePart.ref("hoodFold", "root"),
      [0, gore],
      { home: 0, drive: "follower" },
    );
    controls.hoodFold = { joint: "hoodFold" };
    couplings.push(AutoMovieArchetypeCoupling.follow({ id: "hoodFoldFollowsHood", leader: "hood", follower: "hoodFold" }, 0.5));
  }

  // Optional parking brake pedal locking both rear wheels past hold * travel.
  if (brake !== undefined) {
    const { travel, pedalLength, pedalWidth } = brake;
    const pedalled = diff(diff(back, tube), half(pedalLength));
    const brakeFrame = AutoMovieArchetypeLocalFrame.facing([0, rearRadius, back], [-1, 0, 0], [0, 0, -1]);
    frames.body!.brakePivot = AutoMovieArchetypeLocalFrame.port(brakeFrame, "support");
    frames.brake = { root: AutoMovieArchetypeLocalFrame.port(brakeFrame, "base") };
    frameSites.brake = {
      brakePedal: AutoMovieArchetypeContact.pad({
        frame: idFrame([0, sum(rearRadius, half(form.pedal)), pedalled]),
        width: pedalWidth,
        depth: pedalLength,
      }),
    };
    addLeaf("brake", "lever", { type: "box", width: pedalWidth, height: form.pedal, depth: pedalLength }, pedalM, idFrame([0, rearRadius, pedalled]));
    joins.brake = AutoMovieArchetypePart.hinge(
      AutoMovieArchetypePart.ref("body", "brakePivot"),
      AutoMovieArchetypePart.ref("brake", "root"),
      [0, travel],
      { home: 0 },
    );
    controls.brake = { joint: "brake" };
    pubSites.brakePedal = AutoMovieArchetypePart.ref("brake", "brakePedal");
    const freed = form.hold * travel;
    for (const spin of ["backLeftSpin", "backRightSpin"]) {
      couplings.push(AutoMovieArchetypeCoupling.brake({ id: `${spin}Brake`, leader: "brake", follower: spin }, { least: 0, most: freed }));
    }
  }

  for (const [owner, ports] of Object.entries(frames)) {
    uses[owner] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(ports, frameSites[owner]));
  }

  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses,
    joins,
    ports: pubPorts,
    sites: pubSites,
    controls,
    bands,
    rig: {
      ...(couplings.length === 0 ? {} : { couplings }),
      symmetries: [
        AutoMovieArchetypeLocalFrame.mirrorSides({
          id: "sides",
          across: "x",
          pairs: [
            ["frontLeftSpin", "frontRightSpin"],
            ["backLeftSpin", "backRightSpin"],
            ...(free ? ([["frontLeftSwivel", "frontRightSwivel"]] as const) : []),
          ],
          opposed: free ? ["frontLeftSwivel", "frontRightSwivel"] : [],
        }),
      ],
    },
    totalKg: mass,
  });
}
