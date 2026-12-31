import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeCoupling } from "../../../primitives/physics/AutoMovieArchetypeCoupling";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";

type E = IAutoMovieModelDeclaration.IExpression<string>;
type Pt = readonly [E, E, E];

export type CableCarColored = "paint" | "frame" | "glass" | "hanger" | "floor" | "benches";
export type CableCarDimension =
  | "hangerLength" | "hangerDiameter" | "cabinLength" | "cabinWidth" | "cabinHeight"
  | "wall" | "sill" | "doorWidth" | "seatHeight" | "seatDepth" | "mass";

export interface ICableCarBuild {
  readonly swing: number;
  readonly grip: { readonly width: number; readonly height: number; readonly depth: number };
  readonly glazing: number;
  readonly bench: number;
}

export const CABLE_CAR_COLORS: Readonly<Record<CableCarColored, string>> = {
  paint: "#c23b2c",
  frame: "#d9dcdf",
  glass: "#a9c7d6",
  hanger: "#3a3f45",
  floor: "#4a4f55",
  benches: "#6b4a35",
};

export const CABLE_CAR_BUILD: Readonly<ICableCarBuild> = {
  swing: 45,
  grip: { width: 1.6, height: 1.4, depth: 4 },
  glazing: 0.35,
  bench: 0.204,
};

export const CABLE_CAR_UNITS: Readonly<Record<CableCarDimension, AutoMovieModelUnit>> = {
  hangerLength: "m", hangerDiameter: "m", cabinLength: "m", cabinWidth: "m", cabinHeight: "m",
  wall: "m", sill: "m", doorWidth: "m", seatHeight: "m", seatDepth: "m", mass: "kg",
};

export const CABLE_CAR_REFERENCE: Readonly<Record<CableCarDimension, number>> = {
  hangerLength: 2.2, hangerDiameter: 0.12, cabinLength: 2.4, cabinWidth: 2, cabinHeight: 2.2,
  wall: 0.05, sill: 0.85, doorWidth: 0.8, seatHeight: 0.45, seatDepth: 0.42, mass: 650,
};

export interface ICableCarPartInput
  extends Readonly<Partial<Record<CableCarDimension, IAutoMovieModelDeclaration.IBind<number, string>>>> {
  readonly build?: Readonly<Partial<ICableCarBuild>>;
  readonly colors?: Readonly<Partial<Record<CableCarColored, string>>>;
  readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
}

const sum = (...t: readonly E[]): E =>
  t.length === 0 ? 0 : t.length === 1 ? t[0]! : AutoMovieArchetypeMeasure.sum([t[0]!, t[1]!, ...t.slice(2)]);
const diff = (a: E, b: E): E => AutoMovieArchetypeMeasure.difference(a, b);
const prod = (...f: readonly E[]): E =>
  f.length === 0 ? 1 : f.length === 1 ? f[0]! : AutoMovieArchetypeMeasure.product([f[0]!, f[1]!, ...f.slice(2)]);
const half = (v: E): E => prod(0.5, v);
const neg = (v: E): E => prod(-1, v);
const idFrame = (xyz: Pt = [0, 0, 0]) => AutoMovieArchetypeLocalFrame.turns(xyz, []);

const PANE = 0.005;
const BOARD = 0.015;

/**
 * Declare a suspended cable car cabin that swings along `+X` under its grip, with opposing benches
 * and two coupled sliding doors on its `+X` side.
 */
export function declareCableCarPart(params: ICableCarPartInput = {}): IAutoMoviePartAssembly {
  const { build, colors: colorOverrides, drawings, ...stated } = params;
  const { swing, grip } = { ...CABLE_CAR_BUILD, ...build };
  const colors: Readonly<Record<CableCarColored, string>> = { ...CABLE_CAR_COLORS, ...colorOverrides };
  const s = (k: CableCarDimension): E => stated[k] ?? CABLE_CAR_REFERENCE[k];

  const hangerLength = s("hangerLength");
  const hangerDiameter = s("hangerDiameter");
  const cabinLength = s("cabinLength");
  const cabinWidth = s("cabinWidth");
  const cabinHeight = s("cabinHeight");
  const wall = s("wall");
  const sill = s("sill");
  const doorWidth = s("doorWidth");
  const seatHeight = s("seatHeight");
  const seatDepth = s("seatDepth");
  const mass = s("mass");

  const roof = neg(hangerLength);
  const bottom = diff(roof, cabinHeight);
  const floor = sum(bottom, wall);
  const room = diff(cabinHeight, prod(2, wall));
  const pane = diff(room, sill);
  const inside = diff(cabinLength, prod(2, wall));
  const across = diff(cabinWidth, prod(2, wall));
  const beside = half(diff(inside, doorWidth));
  const leaf = half(doorWidth);
  const x = half(diff(cabinWidth, wall));
  const z = half(diff(cabinLength, wall));
  const end = half(inside);
  const middle = sum(floor, half(room));
  const low = sum(floor, half(sill));
  const high = sum(floor, sill, half(pane));
  const sitting = sum(floor, seatHeight);
  const outside = half(cabinWidth);

  const paintM = (kind: AutoMovieArchetypeMatter.Kind, color: string, extra?: Partial<AutoMovieArchetypeMatter.Matter>) => ({
    ...AutoMovieArchetypeMatter.shared(kind),
    color,
    weight: { type: "allocated" as const },
    ...extra,
  });

  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
  const frames: Record<string, Record<string, IAutoMoviePartPort>> = {
    body: { base: AutoMovieArchetypeLocalFrame.port(idFrame(), "base") },
    hanger: {
      root: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [1, 0, 0]), "base"),
    },
  };
  const frameSites: Record<string, Record<string, IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>>> = {
    hanger: {},
  };
  const pubPorts: Record<string, IAutoMoviePartAssembly.IRef> = { base: AutoMovieArchetypePart.ref("body", "base") };
  const pubSites: Record<string, IAutoMoviePartAssembly.IRef> = {};

  const addBox = (owner: string, key: string, w: E, h: E, d: E, at: Pt, matter: AutoMovieArchetypeMatter.Matter) => {
    const id = `${owner}-${key}`;
    frames[owner]![id] = AutoMovieArchetypeLocalFrame.port(idFrame(at), "support");
    uses[id] = AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.leaf({
        element: { ...matter, shape: { type: "box", width: w, height: h, depth: d } },
        ports: { origin: AutoMovieArchetypeLocalFrame.port(idFrame(), "base") },
        ...(drawings?.[id] === undefined ? {} : { drawing: drawings[id] }),
      }),
    );
    joins[id] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(owner, id), AutoMovieArchetypePart.ref(id, "origin"));
  };

  addBox("body", "grip", prod(grip.width, hangerDiameter), prod(grip.height, hangerDiameter), prod(grip.depth, hangerDiameter), [0, 0, 0], paintM("steel", colors.hanger));
  frames.hanger!.barMount = AutoMovieArchetypeLocalFrame.port(idFrame([0, roof, 0]), "support");
  uses["hanger-bar"] = AutoMovieArchetypePart.use(
    AutoMovieArchetypePart.leaf({
      element: { ...paintM("steel", colors.hanger), shape: { type: "tube", stations: [{ y: 0, outer: half(hangerDiameter), inner: 0 }, { y: hangerLength, outer: half(hangerDiameter), inner: 0 }] } },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(idFrame(), "base") },
      ...(drawings?.["hanger-bar"] === undefined ? {} : { drawing: drawings["hanger-bar"] }),
    }),
  );
  joins["hanger-bar"] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("hanger", "barMount"), AutoMovieArchetypePart.ref("hanger-bar", "origin"));

  addBox("hanger", "roof", cabinWidth, wall, cabinLength, [0, diff(roof, half(wall)), 0], paintM("aluminium", colors.paint));
  addBox("hanger", "deck", cabinWidth, wall, cabinLength, [0, sum(bottom, half(wall)), 0], paintM("aluminium", colors.floor));
  addBox("hanger", "blindPanel", wall, sill, inside, [neg(x), low, 0], paintM("aluminium", colors.paint));
  addBox("hanger", "blindPane", PANE, pane, inside, [neg(x), high, 0], paintM("acrylic", colors.glass, { opacity: 0.3, roughness: 0.08 }));

  for (const [cx, sx] of [["L", 1], ["R", -1]] as const) {
    for (const [cz, sz] of [["F", 1], ["B", -1]] as const) {
      addBox("hanger", `post${cx}${cz}`, wall, room, wall, [prod(sx, x), middle, prod(sz, z)], paintM("aluminium", colors.frame));
    }
  }

  for (const [name, sign] of [["front", 1], ["rear", -1]] as const) {
    addBox("hanger", `${name}Panel`, across, sill, wall, [0, low, prod(sign, z)], paintM("aluminium", colors.paint));
    addBox("hanger", `${name}Pane`, across, pane, PANE, [0, high, prod(sign, z)], paintM("acrylic", colors.glass, { opacity: 0.3, roughness: 0.08 }));
    const side = prod(sign, diff(end, half(beside)));
    addBox("hanger", `${name}SidePanel`, wall, sill, beside, [x, low, side], paintM("aluminium", colors.paint));
    addBox("hanger", `${name}SidePane`, PANE, pane, beside, [x, high, side], paintM("acrylic", colors.glass, { opacity: 0.3, roughness: 0.08 }));
    addBox("hanger", `${name}Bench`, across, BOARD, seatDepth, [0, diff(sitting, half(BOARD)), prod(sign, diff(end, half(seatDepth)))], paintM("birch", colors.benches));
    addBox("hanger", `${name}BenchFront`, across, diff(seatHeight, BOARD), BOARD, [0, sum(floor, half(diff(seatHeight, BOARD))), prod(sign, diff(end, diff(seatDepth, half(BOARD))))], paintM("birch", colors.benches));

    const doorName = `${name}Door`;
    const dFrame = AutoMovieArchetypeLocalFrame.facing([sum(outside, wall), middle, 0], [0, 0, sign]);
    frames.hanger![`${doorName}Pivot`] = AutoMovieArchetypeLocalFrame.port(dFrame, "support");
    frames[doorName] = {
      root: AutoMovieArchetypeLocalFrame.port(dFrame, "base"),
      [`${doorName}Mark`]: AutoMovieArchetypeLocalFrame.port(idFrame([sum(outside, wall), middle, 0]), "both"),
    };
    addBox(doorName, "leaf", wall, room, leaf, [sum(outside, half(wall)), middle, prod(0.5, sign, leaf)], paintM("acrylic", colors.glass, { opacity: 0.3, roughness: 0.08 }));
    joins[doorName] = AutoMovieArchetypePart.slide(
      AutoMovieArchetypePart.ref("hanger", `${doorName}Pivot`),
      AutoMovieArchetypePart.ref(doorName, "root"),
      [0, leaf],
      sign === 1 ? undefined : { drive: "follower" },
    );
    pubPorts[`${doorName}Mark`] = AutoMovieArchetypePart.ref(doorName, `${doorName}Mark`);
  }

  frameSites.hanger = {
    inside: AutoMovieArchetypeContact.pad({ frame: idFrame([0, floor, 0]), width: across, depth: diff(inside, prod(2, seatDepth)) }),
    frontSeat: AutoMovieArchetypeContact.seat({ frame: AutoMovieArchetypeLocalFrame.facing([0, sitting, diff(end, seatDepth)], [0, 1, 0], [-1, 0, 0]), width: across, depth: seatDepth }),
    rearSeat: AutoMovieArchetypeContact.seat({ frame: idFrame([0, sitting, diff(seatDepth, end)]), width: across, depth: seatDepth }),
  };
  for (const [k, s] of Object.entries(frameSites.hanger)) {
    frames.hanger![k] = AutoMovieArchetypeLocalFrame.port(s.frame, "both");
    pubSites[k] = AutoMovieArchetypePart.ref("hanger", k);
    pubPorts[k] = AutoMovieArchetypePart.ref("hanger", k);
  }

  frames.body!.hangerPivot = AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [1, 0, 0]), "support");
  joins.hanger = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", "hangerPivot"), AutoMovieArchetypePart.ref("hanger", "root"), [neg(swing), swing]);

  for (const m of Object.keys(frames)) uses[m] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(frames[m]!, frameSites[m]));

  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses,
    joins,
    ports: pubPorts,
    sites: pubSites,
    controls: {
      hanger: { joint: "hanger" },
      frontDoor: { joint: "frontDoor" },
      rearDoor: { joint: "rearDoor" },
    },
    rig: {
      couplings: [AutoMovieArchetypeCoupling.follow({ id: "rearDoorFollows", leader: "frontDoor", follower: "rearDoor" })],
      symmetries: [
        AutoMovieArchetypeLocalFrame.mirrorSides({
          id: "frontRear",
          across: "z",
          pairs: [["frontSeat", "rearSeat"], ["frontDoor", "rearDoor"]],
          opposed: ["hanger"],
        }),
      ],
    },
    totalKg: mass,
  });
}
