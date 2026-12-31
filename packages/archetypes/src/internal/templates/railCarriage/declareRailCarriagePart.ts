import type {
  IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartDeclaredFrame,
  IAutoMoviePartLeaf, IAutoMoviePartPort, IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeBandRoll } from "../../../primitives/physics/AutoMovieArchetypeBandRoll";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";

type E = IAutoMovieModelDeclaration.IExpression<string>;
type Frame = IAutoMovieModelDeclaration.IBind<IAutoMoviePartDeclaredFrame, string>;
type Site = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>;
type Join = IAutoMoviePartAssembly["joins"][string];
type BandMap = Record<string, AutoMovieArchetypeBandRoll.IInput>;
type Dimension = "length" | "width" | "height" | "floor" | "seatHeight" | "doorWidth" | "doorHeight" | "wheelDiameter" | "mass";
type Colored = "body" | "roof" | "floor" | "glass" | "seat" | "trim";
interface IData { readonly colors: Readonly<Record<Colored, string>>; readonly reference: Readonly<Record<Dimension, number>>; }
interface IInput extends Readonly<Partial<Record<Dimension, E>>> {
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

/** A level-boarding rail carriage with sliding side doors and rolling wheels. */
export function declareRailCarriagePart(params: IInput, data: IData): IAutoMoviePartAssembly {
  const colors: Readonly<Record<Colored, string>> = { ...data.colors, ...params.colors };
  const size = (name: Dimension): E => params[name] ?? data.reference[name];
  const length = size("length");
  const width = size("width");
  const height = size("height");
  const floor = size("floor");
  const seatHeight = size("seatHeight");
  const doorWidth = size("doorWidth");
  const doorHeight = size("doorHeight");
  const wheelRadius: E = half(size("wheelDiameter"));
  const halfWidth: E = half(width);
  const wall: E = scale(width, 0.025);
  const bodyHeight: E = minus(height, plus(floor, wall));
  const bodyY: E = plus(floor, half(bodyHeight));
  const doorY: E = plus(plus(floor, wall), half(doorHeight));
  const wheelZ: E = scale(length, 0.32);
  const wheelX: E = minus(halfWidth, scale(width, 0.06));

  const mounts: Record<string, IAutoMoviePartPort> = {
    base: port(place([0, 0, 0]), "both"),
    bodyMount: port(place([0, bodyY, 0]), "support"),
    windowsMount: port(place([0, plus(floor, scale(bodyHeight, 0.62)), 0]), "support"),
    seatMount: port(place([0, plus(floor, half(seatHeight)), 0]), "support"),
    floorMount: port(place([0, minus(floor, half(wall)), 0]), "support"),
    roofMount: port(place([0, height, 0]), "support"),
    leftDoorMount: port(place([plus(halfWidth, half(wall)), doorY, 0], [{ axis: "x", degrees: 90 }]), "support"),
    rightDoorMount: port(place([minus(0, plus(halfWidth, half(wall))), doorY, 0], [{ axis: "x", degrees: 90 }]), "support"),
    frontLeftPivot: port(place([AutoMovieArchetypeMeasure.product([-1, wheelX]), wheelRadius, wheelZ], [{ axis: "z", degrees: -90 }]), "support"),
    frontRightPivot: port(place([wheelX, wheelRadius, wheelZ], [{ axis: "z", degrees: -90 }]), "support"),
    rearLeftPivot: port(place([AutoMovieArchetypeMeasure.product([-1, wheelX]), wheelRadius, AutoMovieArchetypeMeasure.product([-1, wheelZ])], [{ axis: "z", degrees: -90 }]), "support"),
    rearRightPivot: port(place([wheelX, wheelRadius, AutoMovieArchetypeMeasure.product([-1, wheelZ])], [{ axis: "z", degrees: -90 }]), "support"),
    thresholdPort: port(place([halfWidth, floor, 0]), "both"),
    doorwayPort: port(place([halfWidth, plus(floor, half(doorHeight)), 0], [{ axis: "z", degrees: -90 }]), "both"),
    aislePort: port(place([0, floor, 0]), "both"),
    seatPort: port(place([0, plus(floor, seatHeight), 0]), "both"),
    grabRailPort: port(place([scale(width, -0.32), plus(floor, scale(doorHeight, 0.8)), 0]), "both"),
  };
  const sites: Record<string, Site> = {
    threshold: AutoMovieArchetypeContact.pad({ frame: place([halfWidth, floor, 0]), width: scale(width, 0.12), depth: doorWidth }),
    doorway: AutoMovieArchetypeContact.opening({
      frame: place([halfWidth, plus(floor, half(doorHeight)), 0], [{ axis: "z", degrees: -90 }]),
      width: doorWidth, height: doorHeight,
    }),
    aisle: AutoMovieArchetypeContact.top({ frame: place([0, floor, 0]), width: scale(width, 0.35), depth: scale(length, 0.85) }),
    seat: AutoMovieArchetypeContact.seat({ frame: place([0, plus(floor, seatHeight), 0]), width: scale(width, 0.7), depth: scale(length, 0.5) }),
    grabRail: AutoMovieArchetypeContact.grip({
      frame: place([scale(width, -0.32), plus(floor, scale(doorHeight, 0.8)), 0], [{ axis: "y", degrees: 90 }]),
      length: scale(length, 0.4), radius: scale(width, 0.02),
    }),
  };
  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, Join> = {};
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};
  const bands: BandMap = {};
  const attach = (name: string, mount: string, leaf: IAutoMoviePartLeaf): void => {
    uses[name] = AutoMovieArchetypePart.use(leaf);
    joins[name] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", mount), AutoMovieArchetypePart.ref(name, "base"));
  };
  const boxLeaf = (w: E, h: E, d: E, color: string, kind: AutoMovieArchetypeMatter.Kind, drawing?: IAutoMoviePartLeaf["drawing"]): IAutoMoviePartLeaf =>
    AutoMovieArchetypePart.leaf({
      element: { ...matter(kind, color), shape: { type: "box", width: w, height: h, depth: d } },
      ports: { base: port(place([0, 0, 0])) },
      ...(drawing === undefined ? {} : { drawing }),
    });
  attach("cabin", "bodyMount", boxLeaf(width, bodyHeight, length, colors.body, "steel", params.drawings?.["body-cabin"]));
  attach("floor", "floorMount", boxLeaf(width, wall, length, colors.floor, "steel"));
  attach("roof", "roofMount", boxLeaf(width, wall, length, colors.roof, "steel"));
  attach("windows", "windowsMount", boxLeaf(scale(width, 0.9), scale(doorHeight, 0.55), scale(length, 0.7), colors.glass, "glass"));
  attach("seat", "seatMount", boxLeaf(scale(width, 0.7), seatHeight, scale(length, 0.5), colors.seat, "fabric"));
  const door = (name: string, mount: string, control: string, sign: 1 | -1): void => {
    uses[name] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: { ...matter("steel", colors.trim), shape: { type: "box", width: wall, height: doorHeight, depth: doorWidth } },
      ports: { base: port(place([0, 0, 0], [{ axis: "x", degrees: 90 }])) },
    }));
    joins[control] = AutoMovieArchetypePart.slide(
      AutoMovieArchetypePart.ref("body", mount),
      AutoMovieArchetypePart.ref(name, "base"),
      sign > 0 ? [0, doorWidth] : [AutoMovieArchetypeMeasure.product([-1, doorWidth]), 0],
    );
    controls[control] = { joint: control };
  };
  door("leftDoor", "leftDoorMount", "leftDoor", 1);
  door("rightDoor", "rightDoorMount", "rightDoor", -1);
  const wheel = (name: string, pivot: string, spin: string): void => {
    uses[name] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: { ...matter("steel", colors.trim), shape: { type: "cylinder", radius: wheelRadius, height: scale(width, 0.1) } },
      ports: { base: port(place([0, 0, 0])) },
    }));
    joins[spin] = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", pivot), AutoMovieArchetypePart.ref(name, "base"), "endless");
    controls[spin] = { joint: spin };
    bands[spin + "Road"] = AutoMovieArchetypeBandRoll.of({
      at: AutoMovieArchetypePart.ref(name, "base"), axis: { joint: spin }, coaxialGap: 0, coaxialAngle: 0,
      radius: wheelRadius, interval: [AutoMovieArchetypeMeasure.product([-1, scale(width, 0.05)]), scale(width, 0.05)], material: "steel",
    });
  };
  wheel("frontLeftWheel", "frontLeftPivot", "frontLeftSpin");
  wheel("frontRightWheel", "frontRightPivot", "frontRightSpin");
  wheel("rearLeftWheel", "rearLeftPivot", "rearLeftSpin");
  wheel("rearRightWheel", "rearRightPivot", "rearRightSpin");
  uses.body = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(mounts, sites));
  return AutoMovieArchetypePart.assemble({
    base: "body", uses, joins,
    ports: {
      base: AutoMovieArchetypePart.ref("body", "base"),
      threshold: AutoMovieArchetypePart.ref("body", "thresholdPort"),
      doorway: AutoMovieArchetypePart.ref("body", "doorwayPort"),
      aisle: AutoMovieArchetypePart.ref("body", "aislePort"),
      seat: AutoMovieArchetypePart.ref("body", "seatPort"),
      grabRail: AutoMovieArchetypePart.ref("body", "grabRailPort"),
    },
    sites: {
      threshold: AutoMovieArchetypePart.ref("body", "threshold"),
      doorway: AutoMovieArchetypePart.ref("body", "doorway"),
      aisle: AutoMovieArchetypePart.ref("body", "aisle"),
      seat: AutoMovieArchetypePart.ref("body", "seat"),
      grabRail: AutoMovieArchetypePart.ref("body", "grabRail"),
    },
    controls, bands, totalKg: size("mass"),
  });
}