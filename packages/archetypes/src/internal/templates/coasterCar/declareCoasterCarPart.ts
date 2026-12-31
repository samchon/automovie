import type {
  IAutoMovieModelDeclaration, IAutoMoviePart, IAutoMoviePartAssembly, IAutoMoviePartDeclaredFrame,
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
type Slot = IAutoMoviePart | IAutoMoviePartUse;

type Dimension =
  | "width" | "length" | "floorHeight" | "seatWidth" | "seatDepth" | "seatHeight"
  | "backHeight" | "seatAside" | "panelHeight" | "boardingDepth" | "wheelDiameter"
  | "wheelWidth" | "lapHeight" | "mass";
type Colored = "shell" | "upholstery" | "steel" | "wheels";
interface IData { readonly colors: Readonly<Record<Colored, string>>; readonly reference: Readonly<Record<Dimension, number>>; }
interface IInput extends Readonly<Partial<Record<Dimension, E>>> {
  readonly restraint?: boolean;
  readonly seat?: Slot;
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

/** A single-seat coaster car on four rolling wheel assemblies. */
export function declareCoasterCarPart(params: IInput, data: IData): IAutoMoviePartAssembly {
  const colors: Readonly<Record<Colored, string>> = { ...data.colors, ...params.colors };
  const size = (name: Dimension): E => params[name] ?? data.reference[name];
  const width = size("width");
  const length = size("length");
  const floorHeight = size("floorHeight");
  const seatWidth = size("seatWidth");
  const seatDepth = size("seatDepth");
  const seatHeight = size("seatHeight");
  const backHeight = size("backHeight");
  const seatAside = size("seatAside");
  const panelHeight = size("panelHeight");
  const boardingDepth = size("boardingDepth");
  const wheelRadius: E = half(size("wheelDiameter"));
  const wheelWidth = size("wheelWidth");
  const lapHeight = size("lapHeight");
  const halfWidth: E = half(width);
  const halfLength: E = half(length);
  const floorY: E = floorHeight;
  const seatX: E = seatAside;
  const wheelX: E = minus(halfWidth, half(wheelWidth));
  const wheelZ: E = scale(length, 0.34);

  const mounts: Record<string, IAutoMoviePartPort> = {
    base: port(place([0, 0, 0]), "both"),
    chassisMount: port(place([0, half(floorHeight), 0]), "support"),
    frontPanelMount: port(place([0, plus(floorY, half(panelHeight)), halfLength]), "support"),
    sidePanelMount: port(place([AutoMovieArchetypeMeasure.product([-1, halfWidth]), plus(floorY, half(panelHeight)), 0]), "support"),
    thresholdMount: port(place([plus(halfWidth, half(boardingDepth)), floorY, 0]), "support"),
    seatMount: port(place([seatX, floorY, 0]), "support"),
    backMount: port(place([seatX, plus(plus(floorY, seatHeight), half(backHeight)), scale(seatDepth, -0.35)]), "support"),
    restraintPivot: port(place([seatX, plus(floorY, lapHeight), minus(0, half(seatDepth))]), "support"),
    frontLeftPivot: port(place([AutoMovieArchetypeMeasure.product([-1, wheelX]), wheelRadius, wheelZ], [{ axis: "z", degrees: -90 }]), "support"),
    frontRightPivot: port(place([wheelX, wheelRadius, wheelZ], [{ axis: "z", degrees: -90 }]), "support"),
    rearLeftPivot: port(place([AutoMovieArchetypeMeasure.product([-1, wheelX]), wheelRadius, AutoMovieArchetypeMeasure.product([-1, wheelZ])], [{ axis: "z", degrees: -90 }]), "support"),
    rearRightPivot: port(place([wheelX, wheelRadius, AutoMovieArchetypeMeasure.product([-1, wheelZ])], [{ axis: "z", degrees: -90 }]), "support"),
    seatPort: port(place([seatX, plus(floorY, seatHeight), 0]), "both"),
    boardingPort: port(place([plus(halfWidth, boardingDepth), floorY, 0]), "both"),
    runningPort: port(place([0, 0, 0]), "both"),
  };
  const sites: Record<string, Site> = {
    seat: AutoMovieArchetypeContact.seat({ frame: place([seatX, plus(floorY, seatHeight), 0]), width: seatWidth, depth: seatDepth }),
    boarding: AutoMovieArchetypeContact.pad({ frame: place([plus(halfWidth, boardingDepth), floorY, 0]), width: boardingDepth, depth: scale(length, 0.3) }),
    running: AutoMovieArchetypeContact.pad({ frame: place([0, 0, 0]), width, depth: length }),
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
  attach("chassis", "chassisMount", boxLeaf(width, floorHeight, length, colors.shell, "steel", params.drawings?.["body-chassis"]));
  attach("frontPanel", "frontPanelMount", boxLeaf(width, panelHeight, scale(length, 0.04), colors.shell, "steel"));
  attach("sidePanel", "sidePanelMount", boxLeaf(scale(width, 0.04), panelHeight, length, colors.shell, "steel"));
  attach("threshold", "thresholdMount", boxLeaf(boardingDepth, scale(floorHeight, 0.3), scale(length, 0.35), colors.shell, "steel"));
  attach("back", "backMount", boxLeaf(seatWidth, backHeight, scale(seatDepth, 0.12), colors.upholstery, "foam"));
  if (params.seat === undefined) {
    attach("seat", "seatMount", boxLeaf(seatWidth, seatHeight, seatDepth, colors.upholstery, "foam"));
  } else {
    const slot = params.seat;
    const options = "part" in slot
      ? { ...slot, slot: { ...(slot.slot ?? {}), demand: { ...(slot.slot?.demand ?? {}), mount: "base" } } }
      : { slot: { demand: { mount: "base" } } };
    uses.seat = "part" in slot
      ? AutoMovieArchetypePart.use(slot.part, options)
      : AutoMovieArchetypePart.use(slot, { slot: { demand: { mount: "base" } } });
    joins.seat = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("body", "seatMount"),
      AutoMovieArchetypePart.ref("seat", "base"),
    );
  }
  if (params.restraint === true) {
    uses.restraintFrame = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
      base: port(place([0, 0, 0]), "both"),
      barMount: port(place([0, seatHeight, seatDepth]), "support"),
    }, {
      bar: AutoMovieArchetypeContact.grip({
        frame: place([0, seatHeight, seatDepth]),
        length: seatWidth,
        radius: scale(width, 0.015),
      }),
    }));
    joins.restraint = AutoMovieArchetypePart.hinge(
      AutoMovieArchetypePart.ref("body", "restraintPivot"),
      AutoMovieArchetypePart.ref("restraintFrame", "base"),
      [-90, 0],
    );
    controls.restraint = { joint: "restraint" };
    uses.restraintBar = AutoMovieArchetypePart.use(boxLeaf(seatWidth, scale(width, 0.025), scale(width, 0.03), colors.steel, "steel"));
    joins.restraintBar = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("restraintFrame", "barMount"),
      AutoMovieArchetypePart.ref("restraintBar", "base"),
    );
  }
  const wheel = (name: string, pivot: string, spin: string): void => {
    uses[name] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: { ...matter("steel", colors.wheels), shape: { type: "cylinder", radius: wheelRadius, height: wheelWidth } },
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
      material: "steel",
    });
  };
  wheel("frontLeftWheel", "frontLeftPivot", "frontLeftSpin");
  wheel("frontRightWheel", "frontRightPivot", "frontRightSpin");
  wheel("rearLeftWheel", "rearLeftPivot", "rearLeftSpin");
  wheel("rearRightWheel", "rearRightPivot", "rearRightSpin");
  uses.body = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(mounts, sites));
  const publicSites: Record<string, IAutoMoviePartAssembly.IRef> = {
    seat: params.seat === undefined ? AutoMovieArchetypePart.ref("body", "seat") : AutoMovieArchetypePart.ref("seat", "seat"),
    boarding: AutoMovieArchetypePart.ref("body", "boarding"),
    running: AutoMovieArchetypePart.ref("body", "running"),
  };
  if (params.restraint === true) publicSites.restraintBar = AutoMovieArchetypePart.ref("restraintFrame", "bar");
  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses,
    joins,
    ports: {
      base: AutoMovieArchetypePart.ref("body", "base"),
      seat: AutoMovieArchetypePart.ref("body", "seatPort"),
      boarding: AutoMovieArchetypePart.ref("body", "boardingPort"),
      running: AutoMovieArchetypePart.ref("body", "runningPort"),
    },
    sites: publicSites,
    controls,
    bands,
    totalKg: size("mass"),
  });
}