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
type Dimension =
  | "length" | "width" | "handleHeight" | "frontWheelDiameter" | "rearWheelDiameter"
  | "clearance" | "depth" | "floor" | "reach" | "grip" | "mass";
type Colored = "cloth" | "hood" | "frame" | "handle" | "wheels" | "tyres";
interface IHood { readonly radius: number; readonly cover: number; }
interface IBrake { readonly travel: number; readonly pedalLength: number; readonly pedalWidth: number; }
interface IData { readonly colors: Readonly<Record<Colored, string>>; readonly reference: Readonly<Record<Dimension, number>>; }
interface IInput extends Readonly<Partial<Record<Dimension, E>>> {
  readonly frontWheels?: "swivel" | "fixed";
  readonly hood?: Readonly<IHood>;
  readonly brake?: Readonly<IBrake>;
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

/** A pram on four wheels with a bassinet, push bar and optional hood or brake. */
export function declarePramPart(params: IInput, data: IData): IAutoMoviePartAssembly {
  const colors: Readonly<Record<Colored, string>> = { ...data.colors, ...params.colors };
  const size = (name: Dimension): E => params[name] ?? data.reference[name];
  const length = size("length");
  const width = size("width");
  const handleHeight = size("handleHeight");
  const frontRadius: E = half(size("frontWheelDiameter"));
  const rearRadius: E = half(size("rearWheelDiameter"));
  const clearance = size("clearance");
  const depth = size("depth");
  const floorValue = size("floor");
  const reach = size("reach");
  const grip = size("grip");
  const tyreWidth: E = scale(grip, 1.2);
  const bassinetY: E = plus(plus(rearRadius, clearance), half(depth));
  const barZ: E = minus(minus(0, half(length)), reach);
  const wheelX: E = half(minus(width, tyreWidth));
  const frontZ: E = scale(length, 0.28);
  const rearZ: E = scale(length, -0.28);

  const mounts: Record<string, IAutoMoviePartPort> = {
    base: port(place([0, 0, 0]), "both"),
    bassinetMount: port(place([0, bassinetY, 0]), "support"),
    mattressMount: port(place([0, plus(bassinetY, half(depth)), 0]), "support"),
    barMount: port(place([0, handleHeight, barZ], [{ axis: "z", degrees: -90 }]), "support"),
    leftRodMount: port(place([scale(width, -0.45), plus(rearRadius, half(minus(handleHeight, rearRadius))), minus(barZ, scale(length, -0.2))]), "support"),
    rightRodMount: port(place([scale(width, 0.45), plus(rearRadius, half(minus(handleHeight, rearRadius))), minus(barZ, scale(length, -0.2))]), "support"),
    gripPort: port(place([0, handleHeight, barZ]), "both"),
    bassinetPort: port(place([0, plus(bassinetY, half(depth)), 0]), "both"),
  };
  const sites: Record<string, Site> = {
    grip: AutoMovieArchetypeContact.grip({ frame: place([0, handleHeight, barZ]), length: scale(width, 0.7), radius: half(grip) }),
    bassinet: AutoMovieArchetypeContact.top({ frame: place([0, plus(bassinetY, half(depth)), 0]), width: scale(width, 0.55), depth: scale(length, 0.4) }),
    axleStep: AutoMovieArchetypeContact.point({ frame: place([scale(width, -0.2), rearRadius, rearZ]) }),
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
  const wheel = (name: string, x: E, z: E, radiusE: E, spinName: string, swivelName?: string): void => {
    const pivotMount = `${name}Pivot`;
    if (swivelName === undefined) {
      mounts[pivotMount] = port(place([x, radiusE, z], [{ axis: "z", degrees: -90 }]), "support");
    } else {
      mounts[pivotMount] = port(place([x, radiusE, z]), "support");
      uses[`${name}Swivel`] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
        base: port(place([0, 0, 0]), "both"),
        wheelPivot: port(place([0, 0, 0], [{ axis: "z", degrees: -90 }]), "support"),
      }));
      joins[swivelName] = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", pivotMount), AutoMovieArchetypePart.ref(`${name}Swivel`, "base"), "endless");
      controls[swivelName] = { joint: swivelName };
    }
    uses[name] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: { ...matter("rubber", colors.tyres), shape: { type: "cylinder", radius: radiusE, height: tyreWidth } },
      ports: { base: port(place([0, 0, 0])) },
    }));
    joins[spinName] = swivelName === undefined
      ? AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", pivotMount), AutoMovieArchetypePart.ref(name, "base"), "endless")
      : AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref(`${name}Swivel`, "wheelPivot"), AutoMovieArchetypePart.ref(name, "base"), "endless");
    controls[spinName] = { joint: spinName };
    bands[`${name}Road`] = AutoMovieArchetypeBandRoll.of({
      at: AutoMovieArchetypePart.ref(name, "base"), axis: { joint: spinName }, coaxialGap: 0, coaxialAngle: 0,
      radius: radiusE, interval: [minus(0, half(tyreWidth)), half(tyreWidth)], material: "rubber",
    });
  };
  const swivel = params.frontWheels === "swivel";
  wheel("frontLeftWheel", AutoMovieArchetypeMeasure.product([-1, wheelX]), frontZ, frontRadius, "frontLeftSpin", swivel ? "frontLeftSwivel" : undefined);
  wheel("frontRightWheel", wheelX, frontZ, frontRadius, "frontRightSpin", swivel ? "frontRightSwivel" : undefined);
  wheel("backLeftWheel", AutoMovieArchetypeMeasure.product([-1, wheelX]), rearZ, rearRadius, "backLeftSpin");
  wheel("backRightWheel", wheelX, rearZ, rearRadius, "backRightSpin");
  attach("bassinet", "bassinetMount", boxLeaf(scale(width, 0.6), depth, scale(length, 0.6), colors.cloth, "fabric", params.drawings?.["body-bassinet"]));
  attach("mattress", "mattressMount", boxLeaf(scale(width, 0.55), floorValue, scale(length, 0.55), colors.hood, "foam"));
  attach("pushBar", "barMount", AutoMovieArchetypePart.leaf({
    element: { ...matter("aluminium", colors.handle), shape: { type: "cylinder", radius: half(grip), height: scale(width, 0.7) } },
    ports: { base: port(place([0, 0, 0])) },
  }));
  attach("leftRod", "leftRodMount", AutoMovieArchetypePart.leaf({
    element: { ...matter("aluminium", colors.frame), shape: { type: "cylinder", radius: half(grip), height: minus(handleHeight, rearRadius) } },
    ports: { base: port(place([0, 0, 0])) },
  }));
  attach("rightRod", "rightRodMount", AutoMovieArchetypePart.leaf({
    element: { ...matter("aluminium", colors.frame), shape: { type: "cylinder", radius: half(grip), height: minus(handleHeight, rearRadius) } },
    ports: { base: port(place([0, 0, 0])) },
  }));
  if (params.hood !== undefined) {
    const hood = params.hood;
    mounts.hoodPivot = port(place([0, plus(bassinetY, half(depth)), scale(length, 0.12)], [{ axis: "x", degrees: 90 }]), "support");
    uses.hood = AutoMovieArchetypePart.use(boxLeaf(scale(width, 0.55), scale(length, 0.14), scale(hood.radius, 0.5), colors.hood, "fabric", params.drawings?.["body-hood"]));
    joins.hood = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", "hoodPivot"), AutoMovieArchetypePart.ref("hood", "base"), [0, hood.cover]);
    controls.hood = { joint: "hood" };
  }
  if (params.brake !== undefined) {
    const brake = params.brake;
    mounts.brakePivot = port(place([0, rearRadius, rearZ]), "support");
    uses.brakePedal = AutoMovieArchetypePart.use(boxLeaf(brake.pedalWidth, brake.travel, brake.pedalLength, colors.handle, "steel"));
    joins.brake = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", "brakePivot"), AutoMovieArchetypePart.ref("brakePedal", "base"), [0, brake.travel]);
    controls.brake = { joint: "brake" };
    sites.brakePedal = AutoMovieArchetypeContact.pad({ frame: place([0, rearRadius, rearZ]), width: brake.pedalWidth, depth: brake.pedalLength });
  }
  uses.body = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(mounts, sites));
  const publicSites: Record<string, IAutoMoviePartAssembly.IRef> = {
    grip: AutoMovieArchetypePart.ref("body", "grip"),
    bassinet: AutoMovieArchetypePart.ref("body", "bassinet"),
    axleStep: AutoMovieArchetypePart.ref("body", "axleStep"),
  };
  if (sites.brakePedal !== undefined) publicSites.brakePedal = AutoMovieArchetypePart.ref("body", "brakePedal");
  return AutoMovieArchetypePart.assemble({
    base: "body", uses, joins,
    ports: {
      base: AutoMovieArchetypePart.ref("body", "base"),
      grip: AutoMovieArchetypePart.ref("body", "gripPort"),
      bassinet: AutoMovieArchetypePart.ref("body", "bassinetPort"),
    },
    sites: publicSites, controls, bands, totalKg: size("mass"),
  });
}