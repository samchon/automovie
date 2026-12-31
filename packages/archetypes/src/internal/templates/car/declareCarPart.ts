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

type Kind = "sedan" | "hatchback" | "van" | "pickup" | "own";
type Dimension =
  | "length" | "width" | "height" | "wheelbase" | "wheelDiameter" | "tyreWidth"
  | "floorHeight" | "beltHeight" | "frontDoor" | "rearDoor" | "mass";
type Colored = "body" | "glass" | "tyres" | "trim" | "lamps";
interface IData { readonly colors: Readonly<Record<Colored, string>>; readonly reference: Readonly<Record<Dimension, number>>; }
interface IInput extends Readonly<Partial<Record<Dimension, E>>> {
  readonly kind?: Kind;
  readonly drive?: "left" | "right";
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

/** A road car with four rolling wheels and side doors. */
export function declareCarPart(params: IInput, data: IData): IAutoMoviePartAssembly {
  const colors: Readonly<Record<Colored, string>> = { ...data.colors, ...params.colors };
  const size = (name: Dimension): E => params[name] ?? data.reference[name];
  const kind: Kind = params.kind ?? "sedan";
  const driveSign: 1 | -1 = params.drive === "right" ? -1 : 1;
  const length = size("length");
  const width = size("width");
  const height = size("height");
  const wheelbase = size("wheelbase");
  const wheelDiameter = size("wheelDiameter");
  const floorHeight = size("floorHeight");
  const beltHeight = size("beltHeight");
  const frontDoor = size("frontDoor");
  const rearDoor = size("rearDoor");
  const mass = size("mass");
  const wheelRadius: E = half(wheelDiameter);
  const wheelWidth: E = size("tyreWidth");
  const halfBase: E = half(wheelbase);
  const halfWidth: E = half(width);
  const bodyBottom: E = scale(floorHeight, 0.6);
  const bodyHeight: E = minus(beltHeight, bodyBottom);
  const bodyY: E = plus(bodyBottom, half(bodyHeight));
  const cabinHeight: E = minus(height, beltHeight);
  const cabinY: E = plus(beltHeight, half(cabinHeight));
  const cabinDepth: E = kind === "van" ? scale(length, 0.62) : kind === "pickup" ? scale(length, 0.3) : plus(frontDoor, rearDoor);
  const cabinZ: E = kind === "sedan" ? scale(length, -0.06) : kind === "pickup" ? scale(length, 0.1) : scale(length, -0.12);
  const wheelZ: E = halfBase;
  const wheelX: E = minus(halfWidth, half(wheelWidth));
  const seatX: E = scale(width, driveSign > 0 ? -0.24 : 0.24);

  const mounts: Record<string, IAutoMoviePartPort> = {
    base: port(place([0, 0, 0]), "both"),
    bodyMount: port(place([0, bodyY, 0]), "support"),
    cabinMount: port(place([0, cabinY, cabinZ]), "support"),
    glassMount: port(place([0, cabinY, plus(cabinZ, half(cabinDepth))]), "support"),
    lampsMount: port(place([0, plus(bodyBottom, scale(bodyHeight, 0.72)), half(length)]), "support"),
    leftDoorHinge: port(place([halfWidth, plus(bodyBottom, half(bodyHeight)), scale(frontDoor, 0.1)]), "support"),
    rightDoorHinge: port(place([AutoMovieArchetypeMeasure.product([-1, halfWidth]), plus(bodyBottom, half(bodyHeight)), scale(frontDoor, 0.1)]), "support"),
    frontLeftPivot: port(place([AutoMovieArchetypeMeasure.product([-1, wheelX]), wheelRadius, wheelZ], [{ axis: "z", degrees: -90 }]), "support"),
    frontRightPivot: port(place([wheelX, wheelRadius, wheelZ], [{ axis: "z", degrees: -90 }]), "support"),
    rearLeftPivot: port(place([AutoMovieArchetypeMeasure.product([-1, wheelX]), wheelRadius, AutoMovieArchetypeMeasure.product([-1, wheelZ])], [{ axis: "z", degrees: -90 }]), "support"),
    rearRightPivot: port(place([wheelX, wheelRadius, AutoMovieArchetypeMeasure.product([-1, wheelZ])], [{ axis: "z", degrees: -90 }]), "support"),
    seatPort: port(place([seatX, floorHeight, 0]), "both"),
    leftAperturePort: port(place([halfWidth, beltHeight, 0]), "both"),
    rightAperturePort: port(place([AutoMovieArchetypeMeasure.product([-1, halfWidth]), beltHeight, 0]), "both"),
  };
  const sites: Record<string, Site> = {
    driverSeat: AutoMovieArchetypeContact.seat({ frame: place([seatX, floorHeight, 0]), width: scale(width, 0.28), depth: scale(wheelbase, 0.22) }),
    leftAperture: AutoMovieArchetypeContact.pad({ frame: place([halfWidth, beltHeight, 0]), width: scale(wheelbase, 0.25), depth: frontDoor }),
    rightAperture: AutoMovieArchetypeContact.pad({ frame: place([AutoMovieArchetypeMeasure.product([-1, halfWidth]), beltHeight, 0]), width: scale(wheelbase, 0.25), depth: frontDoor }),
  };
  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, Join> = {};
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};
  const bands: BandMap = {};
  const attach = (name: string, mount: string, leaf: IAutoMoviePartLeaf): void => {
    uses[name] = AutoMovieArchetypePart.use(leaf);
    joins[name] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", mount), AutoMovieArchetypePart.ref(name, "base"));
  };
  const boxLeaf = (w: E, h: E, d: E, color: string, kindOf: AutoMovieArchetypeMatter.Kind, drawing?: IAutoMoviePartLeaf["drawing"]): IAutoMoviePartLeaf =>
    AutoMovieArchetypePart.leaf({
      element: { ...matter(kindOf, color), shape: { type: "box", width: w, height: h, depth: d } },
      ports: { base: port(place([0, 0, 0])) },
      ...(drawing === undefined ? {} : { drawing }),
    });
  attach("body", "bodyMount", boxLeaf(width, bodyHeight, length, colors.body, "steel", params.drawings?.["body-body"]));
  attach("cabin", "cabinMount", boxLeaf(scale(width, 0.88), cabinHeight, cabinDepth, colors.body, "steel"));
  attach("windshield", "glassMount", boxLeaf(scale(width, 0.7), scale(cabinHeight, 0.7), scale(length, 0.02), colors.glass, "glass"));
  attach("lamps", "lampsMount", boxLeaf(scale(width, 0.72), scale(bodyHeight, 0.18), scale(length, 0.015), colors.lamps, "glass"));
  const door = (name: string, hinge: string, control: string, sign: 1 | -1): void => {
    const frameName = `${name}Frame`;
    uses[frameName] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
      base: port(place([0, 0, 0]), "both"),
      panelMount: port(place([AutoMovieArchetypeMeasure.product([sign, 0.008, width]), 0, scale(frontDoor, 0.3)]), "support"),
    }));
    joins[control] = AutoMovieArchetypePart.hinge(
      AutoMovieArchetypePart.ref("body", hinge),
      AutoMovieArchetypePart.ref(frameName, "base"),
      [-70, 0],
    );
    controls[control] = { joint: control };
    uses[name] = AutoMovieArchetypePart.use(boxLeaf(scale(width, 0.012), bodyHeight, frontDoor, colors.body, "steel"));
    joins[`${name}Panel`] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref(frameName, "panelMount"),
      AutoMovieArchetypePart.ref(name, "base"),
    );
  };
  door("leftDoor", "leftDoorHinge", "leftDoor", -1);
  door("rightDoor", "rightDoorHinge", "rightDoor", 1);
  const wheel = (name: string, pivot: string, spin: string): void => {
    uses[name] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: { ...matter("rubber", colors.tyres), shape: { type: "cylinder", radius: wheelRadius, height: wheelWidth } },
      ports: { base: port(place([0, 0, 0])) },
    }));
    joins[spin] = AutoMovieArchetypePart.hinge(
      AutoMovieArchetypePart.ref("body", pivot),
      AutoMovieArchetypePart.ref(name, "base"),
      "endless",
    );
    controls[spin] = { joint: spin };
    bands[spin + "Road"] = AutoMovieArchetypeBandRoll.of({
      at: AutoMovieArchetypePart.ref(name, "base"),
      axis: { joint: spin },
      coaxialGap: 0,
      coaxialAngle: 0,
      radius: wheelRadius,
      interval: [AutoMovieArchetypeMeasure.product([-1, half(wheelWidth)]), half(wheelWidth)],
      material: "rubber",
    });
  };
  wheel("frontLeftWheel", "frontLeftPivot", "frontLeftSpin");
  wheel("frontRightWheel", "frontRightPivot", "frontRightSpin");
  wheel("rearLeftWheel", "rearLeftPivot", "rearLeftSpin");
  wheel("rearRightWheel", "rearRightPivot", "rearRightSpin");
  uses.body = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(mounts, sites));
  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses,
    joins,
    ports: {
      base: AutoMovieArchetypePart.ref("body", "base"),
      seat: AutoMovieArchetypePart.ref("body", "seatPort"),
      leftAperture: AutoMovieArchetypePart.ref("body", "leftAperturePort"),
      rightAperture: AutoMovieArchetypePart.ref("body", "rightAperturePort"),
    },
    sites: {
      driverSeat: AutoMovieArchetypePart.ref("body", "driverSeat"),
      leftAperture: AutoMovieArchetypePart.ref("body", "leftAperture"),
      rightAperture: AutoMovieArchetypePart.ref("body", "rightAperture"),
    },
    controls,
    bands,
    totalKg: mass,
  });
}