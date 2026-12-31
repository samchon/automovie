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

type Kind = "cart" | "carriage" | "chariot" | "limber" | "rickshaw";
type Dimension =
  | "length" | "width" | "wheelDiameter" | "frontWheelDiameter" | "wheelbase" | "track"
  | "seatHeight" | "floorHeight" | "floorWidth" | "floorDepth" | "poleLength"
  | "shaftLength" | "shaftSpacing" | "gripHeight" | "mass";
type Colored = "body" | "wheel" | "trim" | "metal";
interface IData { readonly colors: Readonly<Record<Colored, string>>; readonly reference: Readonly<Record<Dimension, number>>; }
interface IInput extends Readonly<Partial<Record<Dimension, E>>> {
  readonly kind?: Kind;
  readonly hood?: boolean;
  readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
}
const half = (v: E): E => AutoMovieArchetypeMeasure.product([0.5, v]);
const scale = (v: E, f: number): E => AutoMovieArchetypeMeasure.product([f, v]);
const plus = (a: E, b: E): E => AutoMovieArchetypeMeasure.sum([a, b]);
function place(xyz: readonly [E, E, E], turns: readonly { readonly axis: "x" | "y" | "z"; readonly degrees: number }[] = []): Frame { return { type: "turns", xyz, turns }; }
function port(frame: Frame, accepts: IAutoMoviePartPort["accepts"] = "both"): IAutoMoviePartPort { return { frame, accepts }; }
function matter(kind: AutoMovieArchetypeMatter.Kind, color: string): AutoMovieArchetypeMatter.Matter { return { ...AutoMovieArchetypeMatter.shared(kind), color }; }

/** A drawn carriage, from a two-wheeled cart to a closed four-wheeled carriage. */
export function declareCartPart(params: IInput, data: IData): IAutoMoviePartAssembly {
  const colors: Readonly<Record<Colored, string>> = { ...data.colors, ...params.colors };
  const size = (name: Dimension): E => params[name] ?? data.reference[name];
  const kind: Kind = params.kind ?? "cart";
  const length = size("length");
  const width = size("width");
  const wheelDiameter = size("wheelDiameter");
  const seatHeight = size("seatHeight");
  const floorHeight = size("floorHeight");
  const floorWidth = size("floorWidth");
  const floorDepth = size("floorDepth");
  const poleLength = size("poleLength");
  const shaftLength = size("shaftLength");
  const shaftSpacing = size("shaftSpacing");
  const gripHeight = size("gripHeight");
  const track = size("track");
  const radius: E = half(wheelDiameter);
  const tyreWidth: E = scale(width, 0.08);
  const halfTrack: E = half(track);

  const mounts: Record<string, IAutoMoviePartPort> = {
    base: port(place([0, 0, 0]), "both"),
    bedMount: port(place([0, plus(floorHeight, half(floorDepth)), 0]), "support"),
    seatMount: port(place([0, plus(seatHeight, scale(width, 0.06)), scale(floorDepth, -0.1)]), "support"),
  };
  const sites: Record<string, Site> = {};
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
  const addWheelOn = (name: string, pivot: string, spin: string, x: E, z: E, radiusE: E): void => {
    mounts[pivot] = port(place([x, radiusE, z], [{ axis: "z", degrees: -90 }]), "support");
    uses[name] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: { ...matter("wood", colors.wheel), shape: { type: "cylinder", radius: radiusE, height: tyreWidth } },
      ports: { base: port(place([0, 0, 0])) },
    }));
    joins[spin] = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", pivot), AutoMovieArchetypePart.ref(name, "base"), "endless");
    controls[spin] = { joint: spin };
    bands[`${name}Road`] = AutoMovieArchetypeBandRoll.of({
      at: AutoMovieArchetypePart.ref(name, "base"), axis: { joint: spin }, coaxialGap: 0, coaxialAngle: 0,
      radius: radiusE, interval: [AutoMovieArchetypeMeasure.product([-1, half(tyreWidth)]), half(tyreWidth)], material: "wood",
    });
  };

  if (kind === "carriage") {
    const frontRadius: E = half(size("frontWheelDiameter"));
    const wheelbase = size("wheelbase");
    const bodyHeight: E = scale(seatHeight, 1.4);
    mounts.cabinMount = port(place([0, plus(floorHeight, half(bodyHeight)), 0]), "support");
    mounts.poleMount = port(place([0, plus(floorHeight, scale(bodyHeight, 0.3)), plus(half(length), half(poleLength))], [{ axis: "x", degrees: 90 }]), "support");
    addWheelOn("frontLeftWheel", "frontLeftPivot", "frontLeftSpin", AutoMovieArchetypeMeasure.product([-1, halfTrack]), half(wheelbase), frontRadius);
    addWheelOn("frontRightWheel", "frontRightPivot", "frontRightSpin", halfTrack, half(wheelbase), frontRadius);
    addWheelOn("rearLeftWheel", "rearLeftPivot", "rearLeftSpin", AutoMovieArchetypeMeasure.product([-1, halfTrack]), AutoMovieArchetypeMeasure.product([-1, half(wheelbase)]), radius);
    addWheelOn("rearRightWheel", "rearRightPivot", "rearRightSpin", halfTrack, AutoMovieArchetypeMeasure.product([-1, half(wheelbase)]), radius);
    attach("cabin", "cabinMount", boxLeaf(width, bodyHeight, scale(length, 0.7), colors.body, "wood", params.drawings?.["body-cabin"]));
    attach("pole", "poleMount", AutoMovieArchetypePart.leaf({
      element: { ...matter("wood", colors.trim), shape: { type: "cylinder", radius: scale(width, 0.03), height: poleLength } },
      ports: { base: port(place([0, 0, 0])) },
    }));
    sites.coupling = AutoMovieArchetypeContact.point({ frame: place([0, plus(floorHeight, scale(bodyHeight, 0.3)), plus(half(length), poleLength)]) });
    sites.box = AutoMovieArchetypeContact.top({ frame: place([0, plus(floorHeight, bodyHeight), 0]), width, depth: scale(length, 0.7) });
    sites.seat = AutoMovieArchetypeContact.seat({ frame: place([0, plus(floorHeight, scale(bodyHeight, 0.5)), 0]), width: scale(width, 0.7), depth: scale(length, 0.3) });
    mounts.couplingPort = port(place([0, plus(floorHeight, scale(bodyHeight, 0.3)), plus(half(length), poleLength)]), "both");
  } else {
    addWheelOn("leftWheel", "leftPivot", "leftSpin", AutoMovieArchetypeMeasure.product([-1, halfTrack]), 0, radius);
    addWheelOn("rightWheel", "rightPivot", "rightSpin", halfTrack, 0, radius);
    attach("bed", "bedMount", boxLeaf(floorWidth, scale(floorHeight, 0.35), floorDepth, colors.body, "wood", params.drawings?.["body-bed"]));
    if (kind === "chariot") {
      const railHeight: E = scale(seatHeight, 0.3);
      mounts.railMount = port(place([0, plus(floorHeight, railHeight), scale(floorDepth, 0.45)]), "support");
      mounts.poleMount = port(place([0, plus(floorHeight, railHeight), plus(half(floorDepth), half(poleLength))], [{ axis: "x", degrees: 90 }]), "support");
      attach("rail", "railMount", boxLeaf(floorWidth, railHeight, scale(floorWidth, 0.06), colors.trim, "wood"));
      attach("pole", "poleMount", AutoMovieArchetypePart.leaf({
        element: { ...matter("wood", colors.trim), shape: { type: "cylinder", radius: scale(width, 0.03), height: poleLength } },
        ports: { base: port(place([0, 0, 0])) },
      }));
      sites.inside = AutoMovieArchetypeContact.top({ frame: place([0, plus(floorHeight, scale(floorHeight, 0.35)), 0]), width: floorWidth, depth: floorDepth });
      sites.edge = AutoMovieArchetypeContact.edge({ frame: place([0, plus(floorHeight, railHeight), scale(floorDepth, 0.45)]), length: floorWidth });
      sites.coupling = AutoMovieArchetypeContact.point({ frame: place([0, plus(floorHeight, railHeight), plus(half(floorDepth), poleLength)]) });
      mounts.couplingPort = port(place([0, plus(floorHeight, railHeight), plus(half(floorDepth), poleLength)]), "both");
    } else if (kind === "limber") {
      const chestHeight: E = scale(seatHeight, 0.6);
      mounts.chestMount = port(place([0, plus(floorHeight, half(chestHeight)), 0]), "support");
      mounts.lidPivot = port(place([0, plus(floorHeight, chestHeight), scale(floorDepth, -0.4)], [{ axis: "z", degrees: -90 }]), "support");
      mounts.poleMount = port(place([0, floorHeight, plus(half(floorDepth), half(poleLength))], [{ axis: "x", degrees: 90 }]), "support");
      attach("chest", "chestMount", boxLeaf(floorWidth, chestHeight, floorDepth, colors.body, "wood"));
      attach("pole", "poleMount", AutoMovieArchetypePart.leaf({
        element: { ...matter("wood", colors.trim), shape: { type: "cylinder", radius: scale(width, 0.03), height: poleLength } },
        ports: { base: port(place([0, 0, 0])) },
      }));
      uses.chestLid = AutoMovieArchetypePart.use(boxLeaf(floorWidth, scale(chestHeight, 0.1), floorDepth, colors.trim, "wood"));
      joins.chestLid = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", "lidPivot"), AutoMovieArchetypePart.ref("chestLid", "base"), [0, 90]);
      controls.chest = { joint: "chestLid" };
      sites.chest = AutoMovieArchetypeContact.top({ frame: place([0, plus(floorHeight, chestHeight), 0]), width: floorWidth, depth: floorDepth });
      sites.seat = AutoMovieArchetypeContact.seat({ frame: place([0, plus(floorHeight, chestHeight), 0]), width: floorWidth, depth: scale(floorDepth, 0.4) });
      sites.load = AutoMovieArchetypeContact.inside({ frame: place([0, plus(floorHeight, scale(chestHeight, 0.5)), 0]), width: floorWidth, depth: floorDepth });
      sites.pintle = AutoMovieArchetypeContact.point({ frame: place([0, floorHeight, AutoMovieArchetypeMeasure.product([-1, half(floorDepth)])]) });
      sites.coupling = AutoMovieArchetypeContact.point({ frame: place([0, floorHeight, plus(half(floorDepth), poleLength)]) });
      mounts.couplingPort = port(place([0, floorHeight, plus(half(floorDepth), poleLength)]), "both");
    } else {
      const frontZ: E = plus(half(floorDepth), shaftLength);
      const shaftMid: E = plus(half(floorDepth), half(shaftLength));
      mounts.shaftMount = port(place([0, gripHeight, shaftMid]), "support");
      attach("shaft", "shaftMount", boxLeaf(shaftSpacing, scale(width, 0.04), shaftLength, colors.trim, "wood"));
      sites.coupling = AutoMovieArchetypeContact.point({ frame: place([0, gripHeight, frontZ]) });
      sites.edge = AutoMovieArchetypeContact.edge({ frame: place([0, floorHeight, 0]), length: floorWidth });
      mounts.couplingPort = port(place([0, gripHeight, frontZ]), "both");
      if (kind === "rickshaw") {
        attach("seat", "seatMount", boxLeaf(scale(floorWidth, 0.65), scale(width, 0.08), scale(floorDepth, 0.45), colors.body, "wood"));
        mounts.footMount = port(place([0, scale(floorHeight, 0.7), plus(half(floorDepth), scale(floorDepth, 0.2))]), "support");
        attach("footboard", "footMount", boxLeaf(scale(floorWidth, 0.7), scale(floorHeight, 0.2), scale(floorDepth, 0.35), colors.body, "wood"));
        sites.seat = AutoMovieArchetypeContact.seat({ frame: place([0, plus(seatHeight, scale(width, 0.06)), scale(floorDepth, -0.1)]), width: scale(floorWidth, 0.55), depth: scale(floorDepth, 0.45) });
        sites.footboard = AutoMovieArchetypeContact.top({ frame: place([0, scale(floorHeight, 0.8), plus(half(floorDepth), scale(floorDepth, 0.2))]), width: scale(floorWidth, 0.6), depth: scale(floorDepth, 0.3) });
        sites.leftGrip = AutoMovieArchetypeContact.grip({ frame: place([scale(shaftSpacing, -0.5), gripHeight, frontZ]), length: scale(width, 0.2), radius: scale(width, 0.04) });
        sites.rightGrip = AutoMovieArchetypeContact.grip({ frame: place([scale(shaftSpacing, 0.5), gripHeight, frontZ]), length: scale(width, 0.2), radius: scale(width, 0.04) });
        if (params.hood === true) {
          mounts.hoodMount = port(place([0, plus(seatHeight, scale(width, 0.1)), scale(floorDepth, -0.2)]), "support");
          attach("hood", "hoodMount", boxLeaf(scale(floorWidth, 0.7), scale(width, 0.08), scale(floorDepth, 0.5), colors.trim, "fabric"));
        }
      } else {
        sites.seat = AutoMovieArchetypeContact.seat({ frame: place([0, plus(seatHeight, scale(width, 0.06)), scale(floorDepth, -0.1)]), width: scale(floorWidth, 0.6), depth: scale(floorDepth, 0.35) });
        sites.load = AutoMovieArchetypeContact.top({ frame: place([0, plus(floorHeight, scale(floorHeight, 0.35)), 0]), width: floorWidth, depth: floorDepth });
        sites.leftGrip = AutoMovieArchetypeContact.grip({ frame: place([scale(shaftSpacing, -0.5), gripHeight, frontZ]), length: scale(width, 0.2), radius: scale(width, 0.04) });
        sites.rightGrip = AutoMovieArchetypeContact.grip({ frame: place([scale(shaftSpacing, 0.5), gripHeight, frontZ]), length: scale(width, 0.2), radius: scale(width, 0.04) });
      }
    }
  }
  uses.body = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(mounts, sites));
  const publicSites: Record<string, IAutoMoviePartAssembly.IRef> = {};
  for (const name of Object.keys(sites)) publicSites[name] = AutoMovieArchetypePart.ref("body", name);
  const ports: Record<string, IAutoMoviePartAssembly.IRef> = { base: AutoMovieArchetypePart.ref("body", "base") };
  if (mounts.couplingPort !== undefined) ports.coupling = AutoMovieArchetypePart.ref("body", "couplingPort");
  return AutoMovieArchetypePart.assemble({
    base: "body", uses, joins, ports, sites: publicSites, controls, bands, totalKg: size("mass"),
  });
}