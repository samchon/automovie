import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelCoupling,
  IAutoMovieModelDeclaration,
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
import type { IStandingFittings } from "../transport/vehicle-structures/IStandingFittings";
import { STANDING_BUILD } from "../transport/vehicle-structures/STANDING_BUILD";
import { STANDING_COLORS } from "../transport/vehicle-structures/STANDING_COLORS";

type E = IAutoMovieModelDeclaration.IExpression<string>;
type Pt = readonly [E, E, E];

const FOOT = 0.3048;
const INCH = 0.0254;
const POUND = 0.45359237;
const LEAF = 27 * INCH;
const PANE = 0.008;
const TUBE = 0.002;
const PLATFORM_DOORWAYS = [
  { id: "rearDoor", station: -25 * FOOT },
  { id: "door", station: 0 },
  { id: "frontDoor", station: 25 * FOOT },
] as const;

export type RailCarriageDimension = "seatHeight";
export type RailCarriageColored = "body" | "under" | "glass" | "seats";
export type RailCarriageDoorwayId =
  | "door"
  | "rearDoor"
  | "frontDoor"
  | `door${number}`
  | `farDoor${number}`;
export type RailCarriageTruckId = "frontTruck" | "rearTruck" | `truck${number}`;
export interface IRailCarriageReference {
  readonly width: number;
  readonly floor: number;
}
export type RailCarriageAffordance =
  | "threshold" | "doorway" | "aisle" | "seat" | "grabRail"
  | "overheadRail" | "stopButton" | "stopButtonFace"
  | `strapGrip${number}` | `strapPendulum${number}`
  | RailCarriageTruckId
  | `${RailCarriageTruckId}${"FrontAxle" | "RearAxle" | `MiddleAxle${number}`}`
  | RailCarriageDoorwayId
  | `${RailCarriageDoorwayId}Follower`;

export interface IRailDoorway {
  readonly id: string;
  readonly station: number;
}
export interface IRailTruck {
  readonly wheelbase: number;
  readonly gauge: number;
  readonly foot: number;
  readonly height: number;
  readonly width: number;
  readonly length: number;
  readonly bolster: number;
  readonly wheel: number;
  readonly tread: number;
  readonly axle: number;
  readonly swing: number;
}
export interface IRailTruckPlace {
  readonly id: string;
  readonly station: number;
  readonly axles: number;
}
export interface IRailCarriageBuild {
  readonly length: number;
  readonly width: number;
  readonly height: number;
  readonly floor: number;
  readonly ceiling: number;
  readonly floorThickness: number;
  readonly wall: number;
  readonly endWall: number;
  readonly threshold: number;
  readonly doorways: { readonly platform: readonly IRailDoorway[]; readonly far: readonly IRailDoorway[] };
  readonly door: {
    readonly leaf: number; readonly height: number; readonly lower: number; readonly cap: number;
    readonly thickness: number; readonly inset: number; readonly liner: number; readonly linerInset: number;
  };
  readonly window: { readonly sill: number; readonly lintel: number; readonly pitch: number; readonly post: number };
  readonly seat: { readonly width: number; readonly depth: number; readonly back: number; readonly backThickness: number; readonly pad: number; readonly pitch: number };
  readonly rows: readonly { readonly station: number; readonly count: number; readonly side?: "platform" | "far" }[];
  readonly pole: { readonly diameter: number; readonly inboard: number; readonly beyondDoor: number };
  readonly overhead: { readonly length: number; readonly height: number };
  readonly trucks: readonly IRailTruckPlace[];
  readonly truck: IRailTruck;
  readonly coupler: { readonly length: number; readonly width: number; readonly height: number; readonly shank: number };
  readonly mass: number;
  readonly glassDensity: number;
}

export interface IRailCarriagePartInput {
  readonly seatHeight?: E;
  readonly principal?: RailCarriageDoorwayId;
  readonly build?: Readonly<Partial<IRailCarriageBuild>>;
  readonly colors?: Readonly<Partial<Record<RailCarriageColored, string>>>;
  readonly standingFittings?: IStandingFittings;
  readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
}

export const RAIL_CARRIAGE_COLORS: Readonly<Record<RailCarriageColored, string>> = {
  body: "#bfc8ce",
  under: "#363d46",
  glass: "#526d7e",
  seats: "#326878",
};

export const RAIL_CARRIAGE_REFERENCE: Readonly<IRailCarriageReference> = {
  width: 126 * INCH,
  floor: 40 * INCH,
};

export const RAIL_CARRIAGE_BANDS: Readonly<Record<RailCarriageDimension, IAutoMovieModelBand>> = {
  seatHeight: AutoMovieArchetypeDraw.band("m", 17 * INCH, 19 * INCH, {
    type: "web",
    title: "U.S. Access Board RVAA Committee Final Report, Appendix §V.1, Transfer Seat Details",
    address: "https://www.access-board.gov/advisory-committee-reports/rail/rvaac-report/#v-transfer-seat-details",
  }),
};

export const RAIL_CARRIAGE_UNITS: Readonly<Record<RailCarriageDimension, AutoMovieModelUnit>> = {
  seatHeight: "m",
};

export const RAIL_CARRIAGE_BUILD: Readonly<IRailCarriageBuild> = {
  length: 75 * FOOT,
  width: 2.65,
  height: 130 * INCH,
  floor: 1.016,
  ceiling: 86 * INCH,
  floorThickness: 0.18,
  wall: 0.04,
  endWall: 0.06,
  threshold: 0.36,
  doorways: {
    platform: PLATFORM_DOORWAYS,
    far: [
      { id: "farDoor0", station: PLATFORM_DOORWAYS[0].station },
      { id: "farDoor1", station: PLATFORM_DOORWAYS[1].station },
      { id: "farDoor2", station: PLATFORM_DOORWAYS[2].station },
    ],
  },
  door: { leaf: LEAF, height: 2.03, lower: 1.04, cap: 0.15, thickness: 0.03, inset: 0.06, liner: 0.025, linerInset: 0.1125 },
  window: { sill: 0.96, lintel: 0.12, pitch: 1.5, post: 0.1 },
  seat: { width: 22 * INCH, depth: 0.42, back: 0.48, backThickness: 0.08, pad: 0.07, pitch: 32 * INCH },
  rows: PLATFORM_DOORWAYS.slice(0, 2).map(({ station }) => ({ station: station + 2 * LEAF + 0.11, count: 6 })),
  pole: { diameter: 1.375 * INCH, inboard: 0.47, beyondDoor: 0.16 },
  overhead: { length: 9, height: 1.9 },
  trucks: [
    { id: "rearTruck", station: -26 * FOOT, axles: 2 },
    { id: "frontTruck", station: 26 * FOOT, axles: 2 },
  ],
  truck: {
    wheelbase: 90 * INCH, gauge: 56.5 * INCH, foot: 0.465, height: 0.23, width: 1.24, length: 2.6,
    bolster: 0.44, wheel: 15 * INCH, tread: 0.13, axle: 0.07, swing: 6,
  },
  coupler: { length: 0.35, width: 0.36, height: 0.18, shank: 0.6 },
  mass: 65_000 * POUND,
  glassDensity: 1.66,
};

const RAIL_DOOR_PAIRS = [
  ["rearDoor", "farDoor0"],
  ["rearDoorFollower", "farDoor0Follower"],
  ["door", "farDoor1"],
  ["doorFollower", "farDoor1Follower"],
  ["frontDoor", "farDoor2"],
  ["frontDoorFollower", "farDoor2Follower"],
] as const;

const SIDES = [["far", -1], ["platform", 1]] as const;
const half = (v: E): E => AutoMovieArchetypeMeasure.product([0.5, v]);
const sum = (...vs: [E, E, ...E[]]): E => AutoMovieArchetypeMeasure.sum(vs);
const diff = (a: E, b: E): E => AutoMovieArchetypeMeasure.difference(a, b);
const idFrame = (xyz: Pt = [0, 0, 0]): IAutoMoviePartPort["frame"] => AutoMovieArchetypeLocalFrame.turns(xyz, []);

/** Declare a rapid-transit rail carriage on swiveling bogie trucks with sliding paired doors and rowed seats. */
export function declareRailCarriagePart(params: IRailCarriagePartInput = {}): IAutoMoviePartAssembly {
  const build: IRailCarriageBuild = { ...RAIL_CARRIAGE_BUILD, ...params.build };
  const colors: Readonly<Record<RailCarriageColored, string>> = { ...RAIL_CARRIAGE_COLORS, ...params.colors };
  const seatHeight: E = params.seatHeight ?? 18 * INCH;
  const drawings = params.drawings;
  const { standingFittings } = params;
  const { door, window: win, wall, floor, seat, pole, overhead, threshold, coupler, truck } = build;
  const halfW = 0.5 * build.width;
  const endZ = 0.5 * build.length - coupler.length;
  const under = floor - build.floorThickness;
  const ceiling = floor + build.ceiling;
  const head = floor + door.height;
  const aisle = halfW - wall - 2 * seat.width;

  const steelM = (color = colors.body): AutoMovieArchetypeMatter.Matter => ({
    ...AutoMovieArchetypeMatter.shared("steel"),
    color,
    weight: { type: "allocated" },
  });
  const glassM: AutoMovieArchetypeMatter.Matter = {
    ...AutoMovieArchetypeMatter.shared("glass"),
    color: colors.glass,
    opacity: 0.35,
    weight: { type: "allocated" },
  };
  const seatM: AutoMovieArchetypeMatter.Matter = {
    ...AutoMovieArchetypeMatter.shared("polyurethaneFoam"),
    color: colors.seats,
    weight: { type: "allocated" },
  };

  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
  const frames: Record<string, Record<string, IAutoMoviePartPort>> = {
    body: { base: AutoMovieArchetypeLocalFrame.port(idFrame(), "base") },
  };
  const frameSites: Record<string, Record<string, IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>>> = {
    body: {
      aisle: AutoMovieArchetypeContact.pad({ frame: idFrame([0, floor, 0]), width: 2 * aisle, depth: 2 * (endZ - build.endWall) }),
    },
  };
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};
  const bands: Record<string, AutoMovieArchetypeBandRoll.IInput> = {};
  const pubPorts: Record<string, IAutoMoviePartAssembly.IRef> = { base: AutoMovieArchetypePart.ref("body", "base") };
  const pubSites: Record<string, IAutoMoviePartAssembly.IRef> = { aisle: AutoMovieArchetypePart.ref("body", "aisle") };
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
    joins[id] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(owner, `m-${id}`), AutoMovieArchetypePart.ref(id, "origin"));
  };
  const box = (owner: string, key: string, w: E, h: E, d: E, xyz: Pt, matter = steelM()) =>
    addLeaf(owner, key, { type: "box", width: w, height: h, depth: d }, matter, idFrame(xyz));

  // Floor, roof, couplers, end gangway walls.
  box("body", "floor", 2 * (halfW - threshold), floor - under, 2 * endZ, [0, 0.5 * (under + floor), 0], steelM("#7a7f85"));
  box("body", "roof", 2 * halfW, build.height - ceiling, 2 * endZ, [0, 0.5 * (ceiling + build.height), 0], steelM("#aeb2b6"));
  for (const [name, way] of [["front", 1], ["rear", -1]] as const) {
    box("body", `${name}Coupler`, coupler.width, coupler.height, coupler.length + coupler.shank, [0, under - 0.5 * coupler.height, way * (endZ + 0.5 * (coupler.length - coupler.shank))], steelM("#4a4f55"));
    for (const [side, sign] of SIDES) {
      box("body", `${name}Wall-${side}`, halfW - aisle, build.ceiling, build.endWall, [0.5 * sign * (halfW + aisle), floor + 0.5 * build.ceiling, way * (endZ - 0.5 * build.endWall)]);
    }
  }

  // Sides: sills, headers, glazing, paired sliding doors, grab poles, rowed seats.
  for (const [side, sign] of SIDES) {
    const plate = (owner: string, key: string, [inner, outer]: readonly [number, number], [low, high]: readonly [number, number], [aft, fore]: readonly [number, number], matter = steelM()) =>
      box(owner, key, outer - inner, high - low, fore - aft, [0.5 * sign * (inner + outer), 0.5 * (low + high), 0.5 * (aft + fore)], matter);

    plate("body", `${side}Edge`, [halfW - threshold, halfW], [under, floor], [-endZ, endZ], steelM("#7a7f85"));
    plate("body", `${side}Header`, [halfW - wall, halfW], [head, ceiling], [-endZ, endZ]);

    // Continuous sill/lintel/window intervals between doorways.
    const doorways = [...build.doorways[side]].sort((a, b) => a.station - b.station);
    const intervals: [number, number][] = [];
    let cursor = -endZ;
    for (const { station } of doorways) {
      const lo = station - door.leaf;
      const hi = station + door.leaf;
      if (lo > cursor) intervals.push([cursor, lo]);
      cursor = Math.max(cursor, hi);
    }
    if (cursor < endZ) intervals.push([cursor, endZ]);
    intervals.forEach(([aft, fore], gi) => {
      plate("body", `${side}Sill${gi}`, [halfW - wall, halfW], [floor, floor + win.sill], [aft, fore]);
      plate("body", `${side}Lintel${gi}`, [halfW - wall, halfW], [head - win.lintel, head], [aft, fore]);
      const span = fore - aft;
      const cells = Math.max(1, Math.ceil(span / win.pitch));
      const cell = span / cells;
      for (let ci = 0; ci < cells; ci++) {
        const z0 = aft + ci * cell;
        plate("body", `${side}Post${gi}_${ci}`, [halfW - wall, halfW], [floor + win.sill, head - win.lintel], [z0, z0 + win.post]);
        const gx = sign * (halfW - 0.5 * wall);
        box("body", `${side}Pane${gi}_${ci}`, PANE, head - win.lintel - (floor + win.sill), Math.max(0.01, cell - win.post), [gx, 0.5 * (floor + win.sill + head - win.lintel), z0 + win.post + 0.5 * Math.max(0.01, cell - win.post)], glassM);
      }
    });

    // Paired sliding door leaves with follower coupling & grab pole.
    for (const { id, station } of doorways) {
      const outer = halfW - door.inset;
      const lining = halfW - door.linerInset;
      for (const [leaf, way] of [[id, 1], [`${id}Follower`, -1]] as const) {
        const span = (from: number): readonly [number, number] =>
          way === 1 ? [station + from, station + from + door.leaf] : [station - from - door.leaf, station - from];
        plate("body", `${leaf}Liner`, [lining - door.liner, lining], [floor, floor + door.lower], span(door.leaf));
        const midX = sign * (outer - 0.5 * door.thickness);
        const mark: Pt = [midX, floor + 0.5 * door.height, station];
        const dFrame = AutoMovieArchetypeLocalFrame.facing(mark, [0, 0, way], [1, 0, 0]);
        frames.body![`${leaf}Pivot`] = AutoMovieArchetypeLocalFrame.port(dFrame, "support");
        frames[leaf] = { root: AutoMovieArchetypeLocalFrame.port(dFrame, "base"), [`${leaf}Mark`]: AutoMovieArchetypeLocalFrame.port(idFrame(mark), "both") };
        plate(leaf, "lower", [outer - door.thickness, outer], [floor, floor + door.lower], span(0), steelM("#8f969d"));
        plate(leaf, "cap", [outer - door.thickness, outer], [floor + door.height - door.cap, floor + door.height], span(0), steelM("#8f969d"));
        box(leaf, "pane", PANE, door.height - door.lower - door.cap, door.leaf, [midX, floor + 0.5 * (door.lower + door.height - door.cap), station + 0.5 * way * door.leaf], glassM);
        joins[leaf] = AutoMovieArchetypePart.slide(AutoMovieArchetypePart.ref("body", `${leaf}Pivot`), AutoMovieArchetypePart.ref(leaf, "root"), [0, door.leaf], way === 1 ? undefined : { drive: "follower" });
        controls[leaf] = { joint: leaf };
        pubPorts[`${leaf}Mark`] = AutoMovieArchetypePart.ref(leaf, `${leaf}Mark`);
      }
      couplings.push(AutoMovieArchetypeCoupling.follow({ id: `${id}Follows`, leader: id, follower: `${id}Follower` }, 1));
      addLeaf("body", `${id}Pole`, { type: "tube", stations: [{ y: 0, outer: 0.5 * pole.diameter, inner: 0.5 * pole.diameter - TUBE }, { y: build.ceiling, outer: 0.5 * pole.diameter, inner: 0.5 * pole.diameter - TUBE }] }, steelM("#8a8d91"), idFrame([sign * (halfW - pole.inboard), floor, station + door.leaf + pole.beyondDoor]));
    }

    // Rowed double seats along each stretch.
    build.rows.forEach(({ station, count: rows, side: only }, stretch) => {
      if (only !== undefined && only !== side) return;
      const sx = sign * (halfW - wall - seat.width);
      const sw = 2 * seat.width;
      const baseH = diff(seatHeight, seat.pad);
      const padTop = sum(floor, seatHeight);
      for (let ri = 0; ri < rows; ri++) {
        const rz = station + ri * seat.pitch;
        const key = `${side}Seat${stretch}_${ri}`;
        box("body", `${key}Base`, sw, baseH, seat.depth, [sx, sum(floor, half(baseH)), rz + 0.5 * seat.depth], steelM("#5b6168"));
        box("body", `${key}Pad`, sw, seat.pad, seat.depth, [sx, diff(padTop, 0.5 * seat.pad), rz + 0.5 * seat.depth], seatM);
        box("body", `${key}Back`, sw, seat.back, seat.backThickness, [sx, sum(padTop, 0.5 * seat.back), rz - 0.5 * seat.backThickness], seatM);
      }
      if (side === "far" && rows > 0 && frameSites.body!.seat === undefined) {
        frameSites.body!.seat = AutoMovieArchetypeContact.seat({ frame: idFrame([-(aisle + 0.5 * seat.width), padTop, station + seat.depth]), width: seat.width, depth: seat.depth });
        pubSites.seat = AutoMovieArchetypePart.ref("body", "seat");
      }
    });
  }

  // Bogie trucks with steel wheelsets and rolling bands.
  for (const place of build.trucks) {
    const top = truck.foot + truck.height;
    const tFrame = AutoMovieArchetypeLocalFrame.facing([0, top, place.station], [0, 1, 0], [0, 0, 1]);
    frames.body![`${place.id}Pivot`] = AutoMovieArchetypeLocalFrame.port(tFrame, "support");
    frames[place.id] = { root: AutoMovieArchetypeLocalFrame.port(tFrame, "base") };
    box(place.id, "frame", truck.width, truck.height, truck.length, [0, truck.foot + 0.5 * truck.height, place.station], steelM("#4a4f55"));
    box(place.id, "bolster", truck.width, under - top, truck.bolster, [0, 0.5 * (under + top), place.station], steelM("#4a4f55"));
    joins[place.id] = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", `${place.id}Pivot`), AutoMovieArchetypePart.ref(place.id, "root"), [-truck.swing, truck.swing]);
    controls[place.id] = { joint: place.id };

    const count = Math.max(2, place.axles);
    for (let ai = 0; ai < count; ai++) {
      const along = -0.5 * truck.wheelbase + (truck.wheelbase * ai) / (count - 1);
      const axName = ai === count - 1 ? `${place.id}FrontAxle` : ai === 0 ? `${place.id}RearAxle` : `${place.id}MiddleAxle${ai}`;
      const z = place.station + along;
      const across = AutoMovieArchetypeLocalFrame.facing([0, truck.wheel, z], [1, 0, 0], [0, 0, 1]);
      const leftX = 0.5 * (truck.gauge - truck.tread);
      const rightX = -0.5 * (truck.gauge + truck.tread);
      frames[place.id]![`${axName}Pivot`] = AutoMovieArchetypeLocalFrame.port(across, "support");
      frames[axName] = {
        root: AutoMovieArchetypeLocalFrame.port(across, "base"),
        [`${axName}Mark`]: AutoMovieArchetypeLocalFrame.port(idFrame([0.5 * truck.gauge, truck.wheel, z + truck.wheel]), "both"),
        leftTread: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([leftX, truck.wheel, z], [1, 0, 0], [0, 0, 1]), "support"),
        rightTread: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([rightX, truck.wheel, z], [1, 0, 0], [0, 0, 1]), "support"),
      };
      addLeaf(axName, "axle", { type: "tube", stations: [{ y: 0, outer: truck.axle, inner: 0 }, { y: truck.gauge, outer: truck.axle, inner: 0 }] }, steelM("#4a4f55"), AutoMovieArchetypeLocalFrame.facing([-0.5 * truck.gauge, truck.wheel, z], [1, 0, 0], [0, 0, 1]));
      addLeaf(axName, "wheelLeft", { type: "tube", stations: [{ y: 0, outer: truck.wheel, inner: 0 }, { y: truck.tread, outer: truck.wheel, inner: 0 }] }, steelM("#4a4f55"), AutoMovieArchetypeLocalFrame.facing([leftX, truck.wheel, z], [1, 0, 0], [0, 0, 1]));
      addLeaf(axName, "wheelRight", { type: "tube", stations: [{ y: 0, outer: truck.wheel, inner: 0 }, { y: truck.tread, outer: truck.wheel, inner: 0 }] }, steelM("#4a4f55"), AutoMovieArchetypeLocalFrame.facing([rightX, truck.wheel, z], [1, 0, 0], [0, 0, 1]));
      joins[axName] = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref(place.id, `${axName}Pivot`), AutoMovieArchetypePart.ref(axName, "root"), "endless");
      controls[axName] = { joint: axName };
      pubPorts[`${axName}Mark`] = AutoMovieArchetypePart.ref(axName, `${axName}Mark`);
      bands[`${axName}LeftRoad`] = AutoMovieArchetypeBandRoll.of({ at: AutoMovieArchetypePart.ref(axName, "leftTread"), axis: { joint: axName }, coaxialGap: 0, coaxialAngle: 0, radius: truck.wheel, interval: [0, truck.tread], material: "steel" });
      bands[`${axName}RightRoad`] = AutoMovieArchetypeBandRoll.of({ at: AutoMovieArchetypePart.ref(axName, "rightTread"), axis: { joint: axName }, coaxialGap: 0, coaxialAngle: 0, radius: truck.wheel, interval: [0, truck.tread], material: "steel" });
    }
  }

  // Principal doorway, threshold, and grab rail sites.
  const principal = build.doorways.platform.find(({ id }) => id === (params.principal ?? "door"));
  if (principal !== undefined) {
    const grasp: Pt = [halfW - pole.inboard, floor + 0.5 * build.ceiling, principal.station + door.leaf + pole.beyondDoor];
    frameSites.body!.grabRail = AutoMovieArchetypeContact.grip({ frame: AutoMovieArchetypeLocalFrame.facing(grasp, [-1, 0, 0], [0, 1, 0]), length: build.ceiling, radius: 0.5 * pole.diameter });
    frameSites.body!.threshold = AutoMovieArchetypeContact.pad({ frame: idFrame([halfW - 0.5 * threshold, floor, principal.station]), width: threshold, depth: 2 * door.leaf });
    frameSites.body!.doorway = AutoMovieArchetypeContact.opening({ frame: AutoMovieArchetypeLocalFrame.facing([halfW, floor, principal.station], [0, 1, 0], [0, 0, -1]), width: 2 * door.leaf, height: door.height });
    pubSites.grabRail = AutoMovieArchetypePart.ref("body", "grabRail");
    pubSites.threshold = AutoMovieArchetypePart.ref("body", "threshold");
    pubSites.doorway = AutoMovieArchetypePart.ref("body", "doorway");
  }

  // Optional standing fittings: overhead rail, vertical stays, swinging straps and stop button.
  const groups: IAutoMoviePartAssembly.IGroup[] = [];
  if (standingFittings !== undefined) {
    const fitColors = { ...STANDING_COLORS, ...standingFittings.colors };
    const fitBuild = { ...STANDING_BUILD, ...standingFittings.build };
    const { strap, button } = fitBuild;
    const railR = 0.5 * pole.diameter;
    const railStart = -0.5 * overhead.length;
    const railEnd = 0.5 * overhead.length;
    const railY = floor + overhead.height;
    const railX = aisle;
    const railM = steelM(fitColors.rail);
    const absStrapM: AutoMovieArchetypeMatter.Matter = { ...AutoMovieArchetypeMatter.shared("abs"), color: fitColors.straps, weight: { type: "allocated" } };
    const nylonStrapM: AutoMovieArchetypeMatter.Matter = { ...AutoMovieArchetypeMatter.shared("nylon"), color: fitColors.straps, weight: { type: "allocated" } };
    addLeaf("body", "overheadRail", { type: "tube", stations: [{ y: 0, outer: railR, inner: railR - TUBE }, { y: railEnd - railStart, outer: railR, inner: railR - TUBE }] }, railM, AutoMovieArchetypeLocalFrame.facing([railX, railY, railStart], [0, 0, 1], [1, 0, 0]));
    frameSites.body!.overheadRail = AutoMovieArchetypeContact.grip({
      frame: AutoMovieArchetypeLocalFrame.facing([railX, railY, 0.5 * (railStart + railEnd)], [0, -1, 0], [0, 0, 1]),
      length: railEnd - railStart,
      radius: railR,
    });
    pubSites.overheadRail = AutoMovieArchetypePart.ref("body", "overheadRail");

    const step = (railEnd - railStart) / standingFittings.straps;
    for (let si = 0; si <= standingFittings.straps; si++) {
      addLeaf("body", `stay${si}`, { type: "tube", stations: [{ y: 0, outer: railR, inner: railR - TUBE }, { y: ceiling - railY, outer: railR, inner: railR - TUBE }] }, railM, idFrame([railX, railY, railStart + si * step]));
    }

    const count = { name: "straps", value: standingFittings.straps, least: 1, reason: "Passengers hold on to a strap." };
    const outer = railR + strap.collar.fit + strap.collar.wall;
    const graspY = railY - strap.drop;
    const zExpr: E = AutoMovieArchetypeMeasure.sum([railStart, AutoMovieArchetypeMeasure.product([AutoMovieArchetypeMeasure.sum([{ dimension: "{strap}" }, 0.5]), step])]);
    const loopPt = (up: number, along: number): Pt => [railX, graspY + up, AutoMovieArchetypeMeasure.sum([zExpr, along])];
    const anchor = (xyz: Pt) => ({ part: null, offset: { x: xyz[0], y: xyz[1], z: xyz[2] } });
    const pendKey = "strapPendulum{strap.number}";
    const gripKey = "strapGrip{strap.number}";
    const pivotFrame = AutoMovieArchetypeLocalFrame.facing([railX, railY, zExpr], [0, 0, 1], [1, 0, 0]);
    const bandH = strap.drop - strap.top - railR - strap.collar.fit;
    const bandY = 0.5 * (graspY + strap.top + railY - railR - strap.collar.fit);
    const collarAt = AutoMovieArchetypeLocalFrame.facing([railX, railY, AutoMovieArchetypeMeasure.difference(zExpr, 0.5 * strap.collar.length)], [0, 0, 1], [1, 0, 0]);
    const strapUses: Record<string, IAutoMoviePartUse> = {
      [pendKey]: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.frame(
          {
            root: AutoMovieArchetypeLocalFrame.port(pivotFrame, "base"),
            origin: AutoMovieArchetypeLocalFrame.port(idFrame(), "support"),
            collarAt: AutoMovieArchetypeLocalFrame.port(collarAt, "support"),
            bandAt: AutoMovieArchetypeLocalFrame.port(idFrame([railX, bandY, zExpr]), "support"),
            [gripKey]: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([railX, graspY, zExpr], [0, 1, 0], [0, 0, 1]), "both"),
          },
          {
            [gripKey]: AutoMovieArchetypeContact.grip({
              frame: AutoMovieArchetypeLocalFrame.facing([railX, graspY, zExpr], [0, 1, 0], [0, 0, 1]),
              length: 2 * (strap.half - strap.bar),
              radius: strap.bar,
            }),
          },
        ),
      ),
      [`${pendKey}-collar`]: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.leaf({
          element: { ...absStrapM, shape: { type: "tube", stations: [{ y: 0, outer, inner: railR + strap.collar.fit }, { y: strap.collar.length, outer, inner: railR + strap.collar.fit }] } },
          ports: { origin: AutoMovieArchetypeLocalFrame.port(idFrame(), "base") },
        }),
      ),
      [`${pendKey}-band`]: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.leaf({
          element: { ...nylonStrapM, shape: { type: "box", width: strap.band.width, height: bandH, depth: strap.band.depth } },
          ports: { origin: AutoMovieArchetypeLocalFrame.port(idFrame(), "base") },
        }),
      ),
    };
    const strapJoins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {
      [pendKey]: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", `${pendKey}Mount`), AutoMovieArchetypePart.ref(pendKey, "root"), [-strap.swing, strap.swing]),
      [`${pendKey}-collar`]: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(pendKey, "collarAt"), AutoMovieArchetypePart.ref(`${pendKey}-collar`, "origin")),
      [`${pendKey}-band`]: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(pendKey, "bandAt"), AutoMovieArchetypePart.ref(`${pendKey}-band`, "origin")),
    };
    for (const [bName, from, to] of [
      ["bar", loopPt(0, -strap.half), loopPt(0, strap.half)],
      ["front", loopPt(0, strap.half), loopPt(strap.shoulder, strap.half)],
      ["rear", loopPt(0, -strap.half), loopPt(strap.shoulder, -strap.half)],
      ["frontShoulder", loopPt(strap.shoulder, strap.half), loopPt(strap.top, strap.crown)],
      ["rearShoulder", loopPt(strap.shoulder, -strap.half), loopPt(strap.top, -strap.crown)],
      ["crown", loopPt(strap.top, -strap.crown), loopPt(strap.top, strap.crown)],
    ] as const) {
      const id = `${pendKey}-${bName}`;
      strapUses[id] = AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.leaf({
          element: { ...absStrapM, shape: { type: "strut", from: anchor(from), to: anchor(to), radius: strap.bar } },
          ports: { origin: AutoMovieArchetypeLocalFrame.port(idFrame(), "base") },
        }),
      );
      strapJoins[id] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(pendKey, "origin"), AutoMovieArchetypePart.ref(id, "origin"));
    }
    groups.push({
      index: "strap",
      count,
      each: {
        uses: strapUses,
        joins: strapJoins,
        childPorts: { body: { [`${pendKey}Mount`]: AutoMovieArchetypeLocalFrame.port(pivotFrame, "support") } },
        ports: { [gripKey]: AutoMovieArchetypePart.ref(pendKey, gripKey) },
        sites: { [gripKey]: AutoMovieArchetypePart.ref(pendKey, gripKey) },
        controls: { [pendKey]: { joint: pendKey } },
      },
    });

    if (principal !== undefined) {
      const poleZ = principal.station + door.leaf + pole.beyondDoor;
      const poleX = halfW - pole.inboard;
      const btnY = floor + 0.5 * build.ceiling - button.below;
      const depth = railR + button.housing.depth;
      const awayX = (dx: number): number => poleX - dx;
      const housingM: AutoMovieArchetypeMatter.Matter = { ...AutoMovieArchetypeMatter.shared("abs"), color: fitColors.housing, weight: { type: "allocated" } };
      const bezelM: AutoMovieArchetypeMatter.Matter = { ...AutoMovieArchetypeMatter.shared("abs"), color: fitColors.bezel, weight: { type: "allocated" } };
      const capM: AutoMovieArchetypeMatter.Matter = { ...AutoMovieArchetypeMatter.shared("abs"), color: fitColors.button, weight: { type: "allocated" } };
      box("body", "stopHousing", depth, button.housing.height, button.housing.width, [awayX(0.5 * depth), btnY, poleZ], housingM);
      addLeaf("body", "stopBezel", { type: "tube", stations: [{ y: 0, outer: button.bezel.outer, inner: button.bezel.inner }, { y: button.bezel.height, outer: button.bezel.outer, inner: button.bezel.inner }] }, bezelM, AutoMovieArchetypeLocalFrame.facing([awayX(depth), btnY, poleZ], [-1, 0, 0]));
      const btnFrame = AutoMovieArchetypeLocalFrame.facing([awayX(depth + button.cap.face), btnY, poleZ], [1, 0, 0]);
      frames.body!.stopButtonPivot = AutoMovieArchetypeLocalFrame.port(btnFrame, "support");
      frames.stopButton = { root: AutoMovieArchetypeLocalFrame.port(btnFrame, "base") };
      addLeaf("stopButton", "cap", { type: "tube", stations: [{ y: 0, outer: button.cap.radius, inner: 0 }, { y: button.cap.face - button.cap.back, outer: button.cap.radius, inner: 0 }] }, capM, AutoMovieArchetypeLocalFrame.facing([awayX(depth + button.cap.back), btnY, poleZ], [-1, 0, 0]));
      frameSites.stopButton = {
        stopButtonFace: AutoMovieArchetypeContact.round({ frame: AutoMovieArchetypeLocalFrame.facing([awayX(depth + button.cap.face), btnY, poleZ], [-1, 0, 0]), radius: button.cap.radius }),
      };
      joins.stopButton = AutoMovieArchetypePart.slide(AutoMovieArchetypePart.ref("body", "stopButtonPivot"), AutoMovieArchetypePart.ref("stopButton", "root"), [0, button.press]);
      controls.stopButton = { joint: "stopButton" };
      pubSites.stopButtonFace = AutoMovieArchetypePart.ref("stopButton", "stopButtonFace");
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
    ...(groups.length === 0 ? {} : { groups }),
    rig: {
      couplings,
      ...(standingFittings === undefined && params.build?.doorways === undefined ? {
        symmetries: [
          AutoMovieArchetypeLocalFrame.mirrorSides({
            id: "sides",
            across: "x",
            pairs: RAIL_DOOR_PAIRS,
            opposed: build.trucks.map(({ id }) => id),
          }),
        ],
      } : {}),
    },
    totalKg: build.mass,
  });
}
