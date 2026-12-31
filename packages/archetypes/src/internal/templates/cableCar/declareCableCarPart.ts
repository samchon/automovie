import type {
  IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartDeclaredFrame,
  IAutoMoviePartLeaf, IAutoMoviePartPort, IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";

type E = IAutoMovieModelDeclaration.IExpression<string>;
type Frame = IAutoMovieModelDeclaration.IBind<IAutoMoviePartDeclaredFrame, string>;
type Site = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>;
type Join = IAutoMoviePartAssembly["joins"][string];

type Dimension =
  | "hangerLength" | "hangerDiameter" | "cabinLength" | "cabinWidth" | "cabinHeight"
  | "wall" | "sill" | "doorWidth" | "seatHeight" | "seatDepth" | "mass";
type Colored = "paint" | "frame" | "glass" | "hanger" | "floor" | "benches";
interface IData { readonly colors: Readonly<Record<Colored, string>>; readonly reference: Readonly<Record<Dimension, number>>; }
interface IInput extends Readonly<Partial<Record<Dimension, E>>> {
  readonly build?: { readonly swing?: number };
  readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
}
const half = (v: E): E => AutoMovieArchetypeMeasure.product([0.5, v]);
const scale = (v: E, f: number): E => AutoMovieArchetypeMeasure.product([f, v]);
const minus = (a: E, b: E): E => AutoMovieArchetypeMeasure.difference(a, b);
const plus = (a: E, b: E): E => AutoMovieArchetypeMeasure.sum([a, b]);
function place(xyz: readonly [E, E, E], turns: readonly { readonly axis: "x" | "y" | "z"; readonly degrees: number }[] = []): Frame { return { type: "turns", xyz, turns }; }
function port(frame: Frame, accepts: IAutoMoviePartPort["accepts"] = "both"): IAutoMoviePartPort { return { frame, accepts }; }
function matter(kind: AutoMovieArchetypeMatter.Kind, color: string): AutoMovieArchetypeMatter.Matter { return { ...AutoMovieArchetypeMatter.shared(kind), color }; }

/** A cable car cabin hung from a grip on the cable, with sliding double doors. */
export function declareCableCarPart(params: IInput, data: IData): IAutoMoviePartAssembly {
  const colors: Readonly<Record<Colored, string>> = { ...data.colors, ...params.colors };
  const size = (name: Dimension): E => params[name] ?? data.reference[name];
  const swing = params.build?.swing ?? 5;
  const hangerLength = size("hangerLength");
  const hangerDiameter = size("hangerDiameter");
  const cabinLength = size("cabinLength");
  const cabinWidth = size("cabinWidth");
  const cabinHeight = size("cabinHeight");
  const wall = size("wall");
  const sill = size("sill");
  const doorWidth = size("doorWidth");
  const seatHeight = size("seatHeight");
  const seatDepth = size("seatDepth");
  const halfWidth: E = half(cabinWidth);
  const halfLength: E = half(cabinLength);
  const floorY: E = minus(0, cabinHeight);
  const seatTop: E = plus(floorY, seatHeight);
  const benchZ: E = scale(halfLength, 0.62);
  const doorLeaf: E = half(doorWidth);
  const doorH: E = minus(cabinHeight, sill);
  const doorY: E = plus(floorY, plus(sill, half(doorH)));

  const bodyMounts: Record<string, IAutoMoviePartPort> = {
    base: port(place([0, 0, 0]), "both"),
    gripMount: port(place([0, 0, 0]), "support"),
    hangerMount: port(place([0, AutoMovieArchetypeMeasure.product([-1, half(hangerLength)]), 0]), "support"),
    hangerPivot: port(place([0, 0, 0], [{ axis: "z", degrees: -90 }]), "support"),
  };
  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, Join> = {};
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};
  const attachBody = (name: string, mount: string, leaf: IAutoMoviePartLeaf): void => {
    uses[name] = AutoMovieArchetypePart.use(leaf);
    joins[name] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", mount), AutoMovieArchetypePart.ref(name, "base"));
  };
  const boxLeaf = (w: E, h: E, d: E, color: string, kind: AutoMovieArchetypeMatter.Kind, drawing?: IAutoMoviePartLeaf["drawing"]): IAutoMoviePartLeaf =>
    AutoMovieArchetypePart.leaf({
      element: { ...matter(kind, color), shape: { type: "box", width: w, height: h, depth: d } },
      ports: { base: port(place([0, 0, 0])) },
      ...(drawing === undefined ? {} : { drawing }),
    });
  attachBody("grip", "gripMount", boxLeaf(hangerDiameter, hangerDiameter, scale(hangerDiameter, 1.4), colors.frame, "steel"));
  attachBody("hanger", "hangerMount", AutoMovieArchetypePart.leaf({
    element: { ...matter("steel", colors.hanger), shape: { type: "cylinder", radius: half(hangerDiameter), height: hangerLength } },
    ports: { base: port(place([0, 0, 0])) },
  }));

  const cabinMounts: Record<string, IAutoMoviePartPort> = {
    base: port(place([0, hangerLength, 0], [{ axis: "z", degrees: -90 }]), "both"),
    cabinMount: port(place([0, minus(0, half(cabinHeight)), 0]), "support"),
    floorMount: port(place([0, floorY, 0]), "support"),
    roofMount: port(place([0, minus(0, half(wall)), 0]), "support"),
    windowsMount: port(place([scale(cabinWidth, 0.55), minus(0, scale(cabinHeight, 0.35)), 0]), "support"),
    frontBenchMount: port(place([0, plus(floorY, half(seatHeight)), benchZ]), "support"),
    rearBenchMount: port(place([0, plus(floorY, half(seatHeight)), AutoMovieArchetypeMeasure.product([-1, benchZ])]), "support"),
    frontDoorMount: port(place([plus(halfWidth, half(wall)), plus(doorY, half(doorH)), half(doorLeaf)], [{ axis: "x", degrees: 90 }]), "support"),
    rearDoorMount: port(place([plus(halfWidth, half(wall)), plus(doorY, half(doorH)), AutoMovieArchetypeMeasure.product([-1, half(doorLeaf)])], [{ axis: "x", degrees: 90 }]), "support"),
    frontDoorMarkPort: port(place([plus(halfWidth, half(wall)), plus(doorY, half(doorH)), 0]), "both"),
    rearDoorMarkPort: port(place([plus(halfWidth, half(wall)), plus(doorY, half(doorH)), 0]), "both"),
  };
  const cabinSites: Record<string, Site> = {
    inside: AutoMovieArchetypeContact.top({ frame: place([0, floorY, 0]), width: cabinWidth, depth: cabinLength }),
    frontSeat: AutoMovieArchetypeContact.top({ frame: place([0, seatTop, benchZ]), width: scale(cabinWidth, 0.7), depth: seatDepth }),
    rearSeat: AutoMovieArchetypeContact.top({ frame: place([0, seatTop, AutoMovieArchetypeMeasure.product([-1, benchZ])]), width: scale(cabinWidth, 0.7), depth: seatDepth }),
  };
  uses.cabin = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(cabinMounts, cabinSites));
  joins.hanger = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", "hangerPivot"), AutoMovieArchetypePart.ref("cabin", "base"), [-swing, swing]);
  controls.hanger = { joint: "hanger" };
  const attachCabin = (name: string, mount: string, leaf: IAutoMoviePartLeaf): void => {
    uses[name] = AutoMovieArchetypePart.use(leaf);
    joins[name] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("cabin", mount), AutoMovieArchetypePart.ref(name, "base"));
  };
  attachCabin("cab", "cabinMount", boxLeaf(cabinWidth, cabinHeight, cabinLength, colors.paint, "aluminium", params.drawings?.["cabin-cab"]));
  attachCabin("floor", "floorMount", boxLeaf(cabinWidth, wall, cabinLength, colors.floor, "wood"));
  attachCabin("roof", "roofMount", boxLeaf(cabinWidth, wall, cabinLength, colors.paint, "aluminium"));
  attachCabin("windows", "windowsMount", boxLeaf(scale(wall, 0.6), scale(cabinHeight, 0.3), scale(cabinLength, 0.7), colors.glass, "glass"));
  attachCabin("frontBench", "frontBenchMount", boxLeaf(scale(cabinWidth, 0.7), seatHeight, seatDepth, colors.benches, "wood"));
  attachCabin("rearBench", "rearBenchMount", boxLeaf(scale(cabinWidth, 0.7), seatHeight, seatDepth, colors.benches, "wood"));
  const door = (name: string, mount: string, control: string, from: E, to: E): void => {
    uses[name] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: { ...matter("aluminium", colors.paint), shape: { type: "box", width: wall, height: doorH, depth: doorLeaf } },
      ports: { base: port(place([0, 0, 0], [{ axis: "x", degrees: 90 }])) },
      ...(params.drawings?.[`cabin-${name}`] === undefined ? {} : { drawing: params.drawings[`cabin-${name}`] }),
    }));
    joins[control] = AutoMovieArchetypePart.slide(AutoMovieArchetypePart.ref("cabin", mount), AutoMovieArchetypePart.ref(name, "base"), [from, to]);
    controls[control] = { joint: control };
  };
  door("frontDoor", "frontDoorMount", "frontDoor", 0, doorLeaf);
  door("rearDoor", "rearDoorMount", "rearDoor", AutoMovieArchetypeMeasure.product([-1, doorLeaf]), 0);
  uses.body = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(bodyMounts));
  return AutoMovieArchetypePart.assemble({
    base: "body", uses, joins,
    ports: {
      base: AutoMovieArchetypePart.ref("body", "base"),
      frontDoorMark: AutoMovieArchetypePart.ref("cabin", "frontDoorMarkPort"),
      rearDoorMark: AutoMovieArchetypePart.ref("cabin", "rearDoorMarkPort"),
    },
    sites: {
      inside: AutoMovieArchetypePart.ref("cabin", "inside"),
      frontSeat: AutoMovieArchetypePart.ref("cabin", "frontSeat"),
      rearSeat: AutoMovieArchetypePart.ref("cabin", "rearSeat"),
    },
    controls, totalKg: size("mass"),
  });
}