import type {
  AutoMovieModelUnit,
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
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";

type E = IAutoMovieModelDeclaration.IExpression<string>;
type Pt = readonly [E, E, E];

const SAILS = { lower: 0.007, upper: 0.007, jib: 0.004 } as const;

export type DinghyAffordance =
  | "helmTop" | "crewTop" | "boom" | "jib" | "daggerboard" | "rudder" | "tillerEnd"
  | "extensionSwing" | "extensionLift" | "tiller" | "mainSheet" | "clew"
  | "sheetBlock" | "sheetSwing" | "sheetLift";

export type DinghyDimension =
  | "length" | "beam" | "mainArea" | "mass" | "boom" | "luff" | "rim" | "draft" | "bilge"
  | "plank" | "floorHeight" | "floorBoard" | "floorWidth" | "mastAhead" | "gooseneck"
  | "mastDiameter" | "boomDiameter" | "boomSwing" | "jibClewAhead" | "jibClewHeight" | "jibSwing"
  | "boardChord" | "boardThickness" | "boardDepth" | "boardAhead" | "trunkTop"
  | "rudderChord" | "rudderThickness" | "rudderDepth" | "rudderGap" | "rudderTurn"
  | "tillerLength" | "extension" | "gripDiameter" | "sheetDiameter" | "sheetTail"
  | "helmDeckAstern" | "crewDeckAhead" | "deckDepth";

export type DinghyColored = "hull" | "deck" | "spars" | "sail" | "head" | "grip" | "rope";

export interface IDinghyBuild {
  readonly stern: { readonly half: number; readonly keel: number };
  readonly flat: { readonly aft: number; readonly fore: number };
  readonly entry: { readonly along: number; readonly half: number; readonly keel: number };
  readonly bow: { readonly half: number; readonly keel: number };
  readonly section: { readonly chine: number; readonly flat: number; readonly inner: number; readonly strip: number };
  readonly floor: { readonly aft: { readonly along: number; readonly half: number }; readonly fore: { readonly along: number; readonly half: number } };
  readonly slide: number;
  readonly fit: number;
  readonly boardHead: number;
  readonly rudder: { readonly over: number; readonly low: number; readonly deep: number; readonly pins: readonly [number, number]; readonly pin: number; readonly lap: number };
  readonly tiller: { readonly thick: number; readonly root: number; readonly tip: number; readonly lap: number };
  readonly extension: { readonly swing: number; readonly raise: number; readonly lower: number; readonly grip: number; readonly hold: number };
  readonly rig: { readonly over: number; readonly hounds: number; readonly seam: number; readonly cloth: number; readonly stay: number; readonly under: number; readonly abaft: number; readonly jib: readonly [number, number] };
  readonly sheet: { readonly block: number; readonly post: number; readonly up: number; readonly ahead: number; readonly handUp: number; readonly handAhead: number; readonly spare: number; readonly swing: number; readonly raise: number; readonly lower: number };
}

export interface IDinghyPartInput
  extends Readonly<Partial<Record<Exclude<DinghyDimension, "luff">, E>>> {
  readonly jib?: "fitted" | "none";
  readonly build?: Readonly<Partial<IDinghyBuild>>;
  readonly colors?: Readonly<Partial<Record<DinghyColored, string>>>;
  readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
}

export const DINGHY_COLORS: Readonly<Record<DinghyColored, string>> = {
  hull: "#1c668e",
  deck: "#dfebee",
  spars: "#989c9e",
  sail: "#f8f5ec",
  head: "#cc3d44",
  grip: "#30353b",
  rope: "#d7be77",
};

export const DINGHY_BUILD: Readonly<IDinghyBuild> = {
  stern: { half: 0.39, keel: -0.5 },
  flat: { aft: 0.3, fore: 0.17 },
  entry: { along: 0.38, half: 0.32, keel: -0.625 },
  bow: { half: 0.014, keel: 0.39 },
  section: { chine: 0.76, flat: 0.44, inner: 0.94, strip: 0.06 },
  floor: { aft: { along: 0.42, half: 0.42 }, fore: { along: 0.2, half: 0.47 } },
  slide: 0.004,
  fit: 0.001,
  boardHead: 0.05,
  rudder: { over: 0.1, low: 0.07, deep: 0.1, pins: [0.08, 0.24], pin: 0.016, lap: 0.01 },
  tiller: { thick: 0.042, root: 0.045, tip: 0.11, lap: 0.05 },
  extension: { swing: 120, raise: 90, lower: 20, grip: 0.6, hold: 2 / 3 },
  rig: { over: 0.08, hounds: 0.6, seam: 0.29, cloth: 0.012, stay: 0.006, under: 0.03, abaft: 0.15, jib: [0.06, 0.9] },
  sheet: { block: 0.098, post: 0.024, up: 0.11, ahead: -0.05, handUp: 0.68, handAhead: 0.45, spare: 0.08, swing: 180, raise: 40, lower: 60 },
};

const DINGHY_SOURCE: IAutoMovieModelSource = {
  type: "web",
  title: "RS Sailing Feva Mk2 specifications",
  address: "https://www.rssailing.com/project/rs-feva/",
};

export const DINGHY_BANDS: Readonly<Partial<Record<DinghyDimension, IAutoMovieModelValue>>> = {
  length: AutoMovieArchetypeDraw.value("m", 3.64, DINGHY_SOURCE),
  beam: AutoMovieArchetypeDraw.value("m", 1.42, DINGHY_SOURCE),
  mainArea: AutoMovieArchetypeDraw.value("m2", 5.5, DINGHY_SOURCE),
};

export const DINGHY_REFERENCE: Readonly<Partial<Record<DinghyDimension, number>>> = {
  mass: 82, rim: 0.31, draft: 0.2, bilge: 0.06, plank: 0.017, floorHeight: 0.02, floorBoard: 0.055,
  floorWidth: 0.7, gooseneck: 1.18, mastDiameter: 0.09, boomDiameter: 0.072, boomSwing: 65,
  jibClewAhead: 0.12, jibClewHeight: 0.75, jibSwing: 20, boardChord: 0.29, boardThickness: 0.046,
  boardDepth: 0.45, boardAhead: 0.44, trunkTop: 0.25, rudderChord: 0.29, rudderThickness: 0.049,
  rudderDepth: 0.55, rudderGap: 0.03, rudderTurn: 40, tillerLength: 0.87, extension: 0.75,
  gripDiameter: 0.034, sheetDiameter: 0.016, sheetTail: 0.6, helmDeckAstern: 0.3, crewDeckAhead: 0.34, deckDepth: 0.76,
};

export const DINGHY_UNITS: Readonly<Record<DinghyDimension, AutoMovieModelUnit>> = {
  length: "m", beam: "m", mainArea: "m2", mass: "kg", boom: "m", luff: "m", rim: "m", draft: "m",
  bilge: "m", plank: "m", floorHeight: "m", floorBoard: "m", floorWidth: "", mastAhead: "m",
  gooseneck: "m", mastDiameter: "m", boomDiameter: "m", boomSwing: "degrees", jibClewAhead: "m",
  jibClewHeight: "m", jibSwing: "degrees", boardChord: "m", boardThickness: "m", boardDepth: "m",
  boardAhead: "m", trunkTop: "m", rudderChord: "m", rudderThickness: "m", rudderDepth: "m",
  rudderGap: "m", rudderTurn: "degrees", tillerLength: "m", extension: "m", gripDiameter: "m",
  sheetDiameter: "m", sheetTail: "m", helmDeckAstern: "m", crewDeckAhead: "m", deckDepth: "m",
};

const half = (v: E): E => AutoMovieArchetypeMeasure.product([0.5, v]);
const prod = (...vs: [E, E, ...E[]]): E => AutoMovieArchetypeMeasure.product(vs);
const sum = (...vs: [E, E, ...E[]]): E => AutoMovieArchetypeMeasure.sum(vs);
const diff = (a: E, b: E): E => AutoMovieArchetypeMeasure.difference(a, b);
const neg = (v: E): E => AutoMovieArchetypeMeasure.product([-1, v]);
const least = (a: E, b: E): E => AutoMovieArchetypeMeasure.least([a, b]);
const idFrame = (xyz: Pt = [0, 0, 0]): IAutoMoviePartPort["frame"] => AutoMovieArchetypeLocalFrame.turns(xyz, []);
const anchor = (xyz: Pt) => ({ part: null, offset: { x: xyz[0], y: xyz[1], z: xyz[2] } });
const taper = (at: E, [y0, x0]: readonly [E, E], [y1, x1]: readonly [E, E]): E =>
  sum(x0, prod(AutoMovieArchetypeMeasure.ratio(diff(at, y0), diff(y1, y0)), diff(x1, x0)));

interface ISection {
  readonly z: E;
  readonly half: E;
  readonly depth: E;
  readonly strip: E;
}

/** Declare a sailing dinghy for two on its waterline with bow toward `+Z`. */
export function declareDinghyPart(params: IDinghyPartInput = {}): IAutoMoviePartAssembly {
  const { build, colors: colorPatch, jib = "fitted", drawings } = params;
  const colors: Readonly<Record<DinghyColored, string>> = { ...DINGHY_COLORS, ...colorPatch };
  const form: IDinghyBuild = { ...DINGHY_BUILD, ...build };
  const { stern: hind, flat, entry: closes, bow: frontEnd, section, floor, slide, fit, rig, rudder, sheet, tiller: helm, extension } = form;
  const s = (name: Exclude<DinghyDimension, "luff" | "boom" | "mastAhead">): E =>
    params[name] ?? (name === "length" ? 3.64 : name === "beam" ? 1.42 : name === "mainArea" ? 5.5 : DINGHY_REFERENCE[name]!);

  const length = s("length");
  const beam = s("beam");
  const mainArea = s("mainArea");
  const mass = s("mass");
  const boom: E = params.boom ?? prod(0.64, length);
  const mastAhead: E = params.mastAhead ?? prod(0.25, length);
  const luff: E = AutoMovieArchetypeMeasure.quantity("sailLuff");
  const rim = s("rim");
  const draft = s("draft");
  const bilge = s("bilge");
  const plank = s("plank");
  const floorHeight = s("floorHeight");
  const floorBoard = s("floorBoard");
  const floorWidth = s("floorWidth");
  const gooseneck = s("gooseneck");
  const mastDiameter = s("mastDiameter");
  const boomDiameter = s("boomDiameter");
  const boomSwing = s("boomSwing");
  const jibClewAhead = s("jibClewAhead");
  const jibClewHeight = s("jibClewHeight");
  const jibSwing = s("jibSwing");
  const boardChord = s("boardChord");
  const boardThickness = s("boardThickness");
  const boardDepth = s("boardDepth");
  const boardAhead = s("boardAhead");
  const trunkTop = s("trunkTop");
  const rudderChord = s("rudderChord");
  const rudderThickness = s("rudderThickness");
  const rudderDepth = s("rudderDepth");
  const rudderGap = s("rudderGap");
  const rudderTurn = s("rudderTurn");
  const tillerLength = s("tillerLength");
  const extLen = s("extension");
  const gripDiameter = s("gripDiameter");
  const sheetDiameter = s("sheetDiameter");
  const sheetTail = s("sheetTail");
  const helmDeckAstern = s("helmDeckAstern");
  const crewDeckAhead = s("crewDeckAhead");
  const deckDepth = s("deckDepth");

  const hullM = { ...AutoMovieArchetypeMatter.shared("polyethylene"), color: colors.hull, weight: { type: "allocated" as const } };
  const deckM = { ...AutoMovieArchetypeMatter.shared("polyethylene"), color: colors.deck, weight: { type: "allocated" as const } };
  const aluM = { ...AutoMovieArchetypeMatter.shared("aluminium"), color: colors.spars, weight: { type: "allocated" as const } };
  const ssM = { ...AutoMovieArchetypeMatter.shared("stainlessSteel"), color: colors.spars, weight: { type: "allocated" as const } };
  const nylonM = { ...AutoMovieArchetypeMatter.shared("nylon"), color: colors.spars, weight: { type: "allocated" as const } };
  const fgM = { ...AutoMovieArchetypeMatter.shared("epoxyGlassFibre"), color: colors.spars, weight: { type: "allocated" as const } };
  const gripM = { ...AutoMovieArchetypeMatter.shared("aluminium"), color: colors.grip, weight: { type: "allocated" as const } };
  const ropeM = { ...AutoMovieArchetypeMatter.shared("polyester"), color: colors.rope, weight: { type: "allocated" as const } };
  const sailM = (share: number, color = colors.sail): AutoMovieArchetypeMatter.Matter => ({
    ...AutoMovieArchetypeMatter.shared("polyester"),
    color,
    weight: { type: "allocated", share },
  });

  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
  const frames: Record<string, Record<string, IAutoMoviePartPort>> = {
    body: { base: AutoMovieArchetypeLocalFrame.port(idFrame(), "base") },
  };
  const frameSites: Record<string, Record<string, IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>>> = { body: {} };
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};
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
    extraPorts?: Record<string, IAutoMoviePartPort>,
  ): void => {
    ensureFrame(owner);
    const id = `${owner}-${key}`;
    frames[owner]![`m-${id}`] = AutoMovieArchetypeLocalFrame.port(frame, "support");
    uses[id] = AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.leaf({
        element: { ...matter, shape },
        ports: { origin: AutoMovieArchetypeLocalFrame.port(idFrame(), "base"), ...extraPorts },
        ...(drawings?.[id] === undefined ? {} : { drawing: drawings[id] }),
      }),
    );
    joins[id] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref(owner, `m-${id}`),
      AutoMovieArchetypePart.ref(id, "origin"),
    );
  };

  // Hull geometry (two shell halves, keel strips, transom, stem, daggerboard case, extruded cockpit floor).
  const under = (share: number): E => {
    const below = Math.min(0, share);
    const above = share - below;
    return diff(neg(prod(below, draft)), prod(above, rim));
  };
  const room = sum(half(boardThickness), slide);
  const slot = sum(room, plank);
  const midSection = (z: E): ISection => ({ z, half: half(beam), depth: draft, strip: slot });
  const closing = (along: number, hw: number, keel: number): ISection => ({
    z: prod(along, length),
    half: prod(hw, beam),
    depth: under(keel),
    strip: prod(section.strip * hw, beam),
  });
  const sternSec = closing(-0.5, hind.half, hind.keel);
  const quarterSec = midSection(prod(-flat.aft, length));
  const shoulderSec = midSection(prod(flat.fore, length));
  const entrySec = closing(closes.along, closes.half, closes.keel);
  const bowSec = closing(0.5, frontEnd.half, frontEnd.keel);
  const run: readonly ISection[] = [sternSec, quarterSec, shoulderSec, entrySec, bowSec];
  const outline = (sign: 1 | -1, sec: ISection, share: number, lift: E) => {
    const inside = diff(lift, sec.depth);
    const side = prod(sign * share, sec.half);
    const pts = [
      { x: side, y: rim, z: sec.z },
      { x: prod(section.chine, side), y: sum(inside, bilge), z: sec.z },
      { x: prod(section.flat, side), y: inside, z: sec.z },
      { x: prod(sign, sec.strip), y: inside, z: sec.z },
    ];
    return sign < 0 ? pts : [...pts].reverse();
  };
  for (const [key, sign] of [["leftShell", 1], ["rightShell", -1]] as const) {
    addLeaf(
      "body",
      key,
      { type: "loft", outer: run.map((st) => outline(sign, st, 1, 0)), inner: run.map((st) => outline(sign, st, section.inner, plank)) },
      hullM,
      idFrame(),
      {
        chainplate: AutoMovieArchetypeLocalFrame.port(
          idFrame([0, diff(rim, rig.under), diff(mastAhead, rig.abaft)]),
          "support",
        ),
      },
    );
  }
  const reach = sum(half(boardChord), slide);
  const slotAft = diff(boardAhead, reach);
  const slotFore = sum(boardAhead, reach);
  const keelSlab = (key: string, secs: readonly ISection[]) =>
    addLeaf("body", key, {
      type: "loft",
      outer: secs.map(({ z, strip, depth }) => [
        { x: neg(strip), y: neg(depth), z },
        { x: strip, y: neg(depth), z },
        { x: strip, y: diff(plank, depth), z },
        { x: neg(strip), y: diff(plank, depth), z },
      ]),
    }, hullM);
  keelSlab("aftKeel", [sternSec, quarterSec, midSection(slotAft)]);
  keelSlab("foreKeel", [midSection(slotFore), shoulderSec, entrySec, bowSec]);
  const endCap = (key: string, endSec: ISection, inward: 1 | -1) =>
    addLeaf("body", key, {
      type: "loft",
      outer: [endSec.z, sum(endSec.z, prod(inward, plank))].map((z) => [
        ...outline(-1, { ...endSec, z }, 1, 0).slice(0, 3),
        ...outline(1, { ...endSec, z }, 1, 0).slice(1),
      ]),
    }, hullM);
  endCap("transom", sternSec, 1);
  endCap("stem", bowSec, -1);

  const caseHeight = sum(draft, trunkTop);
  const caseMiddle = prod(0.5, diff(trunkTop, draft));
  const gapWidth = sum(slide, plank);
  for (const [key, sign] of [["leftCase", 1], ["rightCase", -1]] as const) {
    addLeaf("body", key, { type: "box", width: plank, height: caseHeight, depth: sum(boardChord, prod(2, gapWidth)) }, hullM, idFrame([prod(sign, sum(room, half(plank))), caseMiddle, boardAhead]));
  }
  addLeaf("body", "foreCase", { type: "box", width: prod(2, room), height: caseHeight, depth: plank }, hullM, idFrame([0, caseMiddle, sum(slotFore, half(plank))]));
  addLeaf("body", "aftCase", { type: "box", width: prod(2, room), height: caseHeight, depth: plank }, hullM, idFrame([0, caseMiddle, diff(slotAft, half(plank))]));

  const breadth = prod(floorWidth, beam);
  const edgePts: readonly (readonly [E, E])[] = [
    [prod(-floor.aft.along, length), prod(floor.aft.half, breadth)],
    [quarterSec.z, half(breadth)],
    [shoulderSec.z, half(breadth)],
    [prod(floor.fore.along, length), prod(floor.fore.half, breadth)],
  ];
  const holeX = sum(slot, fit);
  const holeGap = sum(plank, fit);
  addLeaf("body", "cockpit", {
    type: "extrusion",
    outer: [
      ...edgePts.map(([z, hw]) => ({ x: hw, y: z })),
      ...[...edgePts].reverse().map(([z, hw]) => ({ x: neg(hw), y: z })),
    ],
    holes: [[
      { x: holeX, y: diff(slotAft, holeGap) },
      { x: holeX, y: sum(slotFore, holeGap) },
      { x: neg(holeX), y: sum(slotFore, holeGap) },
      { x: neg(holeX), y: diff(slotAft, holeGap) },
    ]],
    depth: floorBoard,
  }, deckM, AutoMovieArchetypeLocalFrame.turns([0, diff(floorHeight, half(floorBoard)), 0], [{ axis: "x", degrees: 90 }]));

  // Mast, forestay, sheet post & block, rudder pintles, deck sites.
  const sternZ = prod(-0.5, length);
  const depthAtMast = least(draft, taper(mastAhead, [shoulderSec.z, draft], [entrySec.z, entrySec.depth]));
  const bilgeY = diff(plank, depthAtMast);
  const tack: Pt = [0, gooseneck, mastAhead];
  const hounds: Pt = [0, sum(gooseneck, prod(rig.hounds, luff)), mastAhead];
  const foot: Pt = [0, rim, diff(half(length), half(plank))];
  const block: Pt = [0, sum(floorHeight, sheet.up), sheet.ahead];
  const hingeZ = diff(sternZ, rudderGap);
  const tillerEnd: Pt = [0, sum(rim, helm.tip), sum(sternZ, tillerLength)];

  addLeaf("body", "mast", { type: "strut", from: anchor([0, bilgeY, mastAhead]), to: anchor([0, sum(gooseneck, luff, rig.over), mastAhead]), radius: half(mastDiameter) }, aluM);
  addLeaf("body", "forestay", { type: "strut", from: anchor(foot), to: anchor(hounds), radius: 0.5 * rig.stay }, ssM);
  addLeaf("body", "sheetPost", { type: "strut", from: anchor([0, floorHeight, sheet.ahead]), to: anchor(block), radius: 0.5 * sheet.post }, ssM);
  addLeaf("body", "sheetBlock", { type: "sphere", radius: 0.5 * sheet.block }, nylonM, idFrame(block));
  rudder.pins.forEach((up, idx) => {
    addLeaf("body", `rudderPin${idx}`, { type: "strut", from: anchor([0, up, sternZ]), to: anchor([0, up, diff(hingeZ, rudder.lap)]), radius: 0.5 * rudder.pin }, ssM);
  });
  frameSites.body!.helmTop = AutoMovieArchetypeContact.pad({ frame: idFrame([0, floorHeight, neg(helmDeckAstern)]), width: prod(floorWidth, beam), depth: deckDepth });
  frameSites.body!.crewTop = AutoMovieArchetypeContact.pad({ frame: idFrame([0, floorHeight, crewDeckAhead]), width: prod(floorWidth, beam), depth: deckDepth });
  frameSites.body!.sheetBlock = AutoMovieArchetypeContact.point({ frame: idFrame(block) });
  pubSites.helmTop = AutoMovieArchetypePart.ref("body", "helmTop");
  pubSites.crewTop = AutoMovieArchetypePart.ref("body", "crewTop");
  pubSites.sheetBlock = AutoMovieArchetypePart.ref("body", "sheetBlock");

  const sailShape = (corners: readonly (readonly [E, E])[]): IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.Shape, string> => ({
    type: "loft",
    outer: [-0.5 * rig.cloth, 0.5 * rig.cloth].map((x) => corners.map(([y, z]) => ({ x, y, z }))),
  });
  const rigged = (aft: E, up: E): readonly [E, E] => [sum(gooseneck, up), diff(mastAhead, aft)];
  const seam = rigged(0, prod(rig.seam, luff));
  const seamed = rigged(prod(1 - rig.seam, boom), prod(rig.seam, luff));

  // Boom & mainsail.
  const boomFrame = AutoMovieArchetypeLocalFrame.facing(tack, [0, 1, 0], [0, 0, -1]);
  frames.body!.boomPivot = AutoMovieArchetypeLocalFrame.port(boomFrame, "support");
  frames.boom = { root: AutoMovieArchetypeLocalFrame.port(boomFrame, "base"), clewAt: AutoMovieArchetypeLocalFrame.port(idFrame([0, gooseneck, diff(mastAhead, boom)]), "support") };
  frameSites.boom = { clew: AutoMovieArchetypeContact.point({ frame: idFrame([0, gooseneck, diff(mastAhead, boom)]) }) };
  addLeaf("boom", "beam", { type: "strut", from: anchor(tack), to: anchor([0, gooseneck, diff(mastAhead, boom)]), radius: half(boomDiameter) }, aluM);
  addLeaf("boom", "lowerSail", sailShape([rigged(0, 0), rigged(boom, 0), seamed, seam]), sailM(SAILS.lower, colors.sail));
  addLeaf("boom", "upperSail", sailShape([seam, seamed, rigged(0, luff)]), sailM(SAILS.upper, colors.head));
  joins.boom = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", "boomPivot"), AutoMovieArchetypePart.ref("boom", "root"), [neg(boomSwing), boomSwing], { home: 0 });
  controls.boom = { joint: "boom" };
  pubSites.clew = AutoMovieArchetypePart.ref("boom", "clew");

  // Daggerboard slide.
  const boardFoot = diff(neg(draft), boardDepth);
  const boardHeight = sum(boardDepth, caseHeight, form.boardHead);
  const dbFrame = idFrame([0, sum(boardFoot, boardHeight), boardAhead]);
  frames.body!.daggerboardPivot = AutoMovieArchetypeLocalFrame.port(dbFrame, "support");
  frames.daggerboard = { root: AutoMovieArchetypeLocalFrame.port(dbFrame, "base"), boardHead: AutoMovieArchetypeLocalFrame.port(dbFrame, "both") };
  addLeaf("daggerboard", "board", { type: "box", width: boardThickness, height: boardHeight, depth: boardChord }, fgM, idFrame([0, sum(boardFoot, half(boardHeight)), boardAhead]));
  joins.daggerboard = AutoMovieArchetypePart.slide(AutoMovieArchetypePart.ref("body", "daggerboardPivot"), AutoMovieArchetypePart.ref("daggerboard", "root"), [0, boardDepth], { home: 0 });
  controls.daggerboard = { joint: "daggerboard" };
  pubPorts.boardHead = AutoMovieArchetypePart.ref("daggerboard", "boardHead");

  // Rudder, tiller & universal-jointed extension.
  const rudFrame = AutoMovieArchetypeLocalFrame.facing([0, rim, sternZ], [0, 1, 0], [0, 0, 1]);
  frames.body!.rudderPivot = AutoMovieArchetypeLocalFrame.port(rudFrame, "support");
  frames.rudder = { root: AutoMovieArchetypeLocalFrame.port(rudFrame, "base") };
  frameSites.rudder = { tillerEnd: AutoMovieArchetypeContact.point({ frame: idFrame(tillerEnd) }) };
  addLeaf("rudder", "blade", { type: "box", width: rudderThickness, height: sum(rudderDepth, rudder.over), depth: rudderChord }, fgM, idFrame([0, prod(0.5, diff(rudder.over, rudderDepth)), diff(hingeZ, half(rudderChord))]));
  addLeaf("rudder", "head", { type: "box", width: rudderThickness, height: rim, depth: rudder.deep }, fgM, idFrame([0, sum(rudder.low, half(rim)), diff(hingeZ, 0.5 * rudder.deep)]));
  addLeaf("rudder", "tiller", { type: "strut", from: anchor([0, sum(rim, helm.root), diff(hingeZ, helm.lap)]), to: anchor(tillerEnd), radius: 0.5 * helm.thick }, aluM);
  joins.rudder = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", "rudderPivot"), AutoMovieArchetypePart.ref("rudder", "root"), [neg(rudderTurn), rudderTurn], { home: 0 });
  controls.rudder = { joint: "rudder" };
  pubSites.tillerEnd = AutoMovieArchetypePart.ref("rudder", "tillerEnd");

  const extSwFrame = AutoMovieArchetypeLocalFrame.facing(tillerEnd, [0, 1, 0], [0, 0, 1]);
  frames.rudder!.extensionSwingPivot = AutoMovieArchetypeLocalFrame.port(extSwFrame, "support");
  frames.extensionSwing = { root: AutoMovieArchetypeLocalFrame.port(extSwFrame, "base") };
  joins.extensionSwing = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("rudder", "extensionSwingPivot"), AutoMovieArchetypePart.ref("extensionSwing", "root"), [-extension.swing, extension.swing], { home: 0 });
  controls.extensionSwing = { joint: "extensionSwing" };

  const extLfFrame = AutoMovieArchetypeLocalFrame.facing(tillerEnd, [-1, 0, 0], [0, 0, 1]);
  frames.extensionSwing!.extensionLiftPivot = AutoMovieArchetypeLocalFrame.port(extLfFrame, "support");
  frames.extensionLift = { root: AutoMovieArchetypeLocalFrame.port(extLfFrame, "base") };
  addLeaf("extensionLift", "rod", { type: "strut", from: anchor(tillerEnd), to: anchor([0, tillerEnd[1], sum(tillerEnd[2], extLen)]), radius: half(gripDiameter) }, gripM);
  frameSites.extensionLift = {
    tiller: AutoMovieArchetypeContact.grip({
      frame: AutoMovieArchetypeLocalFrame.facing([0, tillerEnd[1], sum(tillerEnd[2], prod(extension.grip, extLen))], [0, 1, 0], [0, 0, 1]),
      length: prod(extension.hold, extLen),
      radius: half(gripDiameter),
    }),
  };
  joins.extensionLift = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("extensionSwing", "extensionLiftPivot"), AutoMovieArchetypePart.ref("extensionLift", "root"), [-extension.lower, extension.raise], { home: 0 });
  controls.extensionLift = { joint: "extensionLift" };
  pubSites.tiller = AutoMovieArchetypePart.ref("extensionLift", "tiller");

  // Mainsheet swing -> lift -> tail.
  const freeReach: E = AutoMovieArchetypeMeasure.quantity("sheetReach");
  const shRise = diff(sheet.handUp, sheet.up);
  const shRun = sheet.handAhead - sheet.ahead;
  const shSwFrame = AutoMovieArchetypeLocalFrame.facing(block, [0, 1, 0], [0, 0, 1]);
  frames.body!.sheetSwingPivot = AutoMovieArchetypeLocalFrame.port(shSwFrame, "support");
  frames.sheetSwing = { root: AutoMovieArchetypeLocalFrame.port(shSwFrame, "base") };
  joins.sheetSwing = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", "sheetSwingPivot"), AutoMovieArchetypePart.ref("sheetSwing", "root"), [-sheet.swing, sheet.swing], { home: 0 });
  controls.sheetSwing = { joint: "sheetSwing" };

  const shLfFrame = AutoMovieArchetypeLocalFrame.facing(block, [-1, 0, 0], [0, 0, 1]);
  frames.sheetSwing!.sheetLiftPivot = AutoMovieArchetypeLocalFrame.port(shLfFrame, "support");
  frames.sheetLift = { root: AutoMovieArchetypeLocalFrame.port(shLfFrame, "base") };
  addLeaf("sheetLift", "tail", { type: "tube", stations: [{ y: 0, outer: half(sheetDiameter), inner: 0 }, { y: sum(freeReach, sheet.spare), outer: half(sheetDiameter), inner: 0 }] }, ropeM, AutoMovieArchetypeLocalFrame.facing(block, [0, shRise, shRun]));
  frameSites.sheetLift = {
    mainSheet: AutoMovieArchetypeContact.grip({
      frame: AutoMovieArchetypeLocalFrame.facing([0, freeReach, 0], [0, 0, -1], [0, 1, 0]),
      length: sheetTail,
      radius: half(sheetDiameter),
    }),
  };
  joins.sheetLift = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("sheetSwing", "sheetLiftPivot"), AutoMovieArchetypePart.ref("sheetLift", "root"), [-sheet.lower, sheet.raise], { home: 0 });
  controls.sheetLift = { joint: "sheetLift" };
  pubSites.mainSheet = AutoMovieArchetypePart.ref("sheetLift", "mainSheet");

  // Optional jib hanked on the forestay.
  if (jib === "fitted") {
    const forestayPt = (share: number): readonly [E, E] => [
      sum(prod(1 - share, foot[1]), prod(share, hounds[1])),
      sum(prod(1 - share, foot[2]), prod(share, mastAhead)),
    ];
    const jibFrame = AutoMovieArchetypeLocalFrame.turns(foot, [{ axis: "x", degrees: AutoMovieArchetypeMeasure.quantity("stayLean") }]);
    frames.body!.jibPivot = AutoMovieArchetypeLocalFrame.port(jibFrame, "support");
    frames.jib = { root: AutoMovieArchetypeLocalFrame.port(jibFrame, "base"), jibClew: AutoMovieArchetypeLocalFrame.port(idFrame([0, jibClewHeight, sum(mastAhead, jibClewAhead)]), "both") };
    addLeaf("jib", "sail", sailShape([forestayPt(rig.jib[0]), forestayPt(rig.jib[1]), [jibClewHeight, sum(mastAhead, jibClewAhead)]]), sailM(SAILS.jib, colors.sail));
    joins.jib = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", "jibPivot"), AutoMovieArchetypePart.ref("jib", "root"), [neg(jibSwing), jibSwing], { home: 0 });
    controls.jib = { joint: "jib" };
    pubPorts.jibClew = AutoMovieArchetypePart.ref("jib", "jibClew");
  }

  for (const [owner, ports] of Object.entries(frames)) {
    uses[owner] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(ports, frameSites[owner]));
  }

  const lines: NonNullable<IAutoMoviePartAssembly["lines"]> = {
    leftShroud: {
      from: { at: { use: "body-leftShell", name: "chainplate" } },
      to: { at: AutoMovieArchetypePart.ref("body", "base"), offset: hounds },
      radius: 0.5 * rig.stay,
      material: "stainlessSteel",
    },
    rightShroud: {
      from: { at: { use: "body-rightShell", name: "chainplate" } },
      to: { at: AutoMovieArchetypePart.ref("body", "base"), offset: hounds },
      radius: 0.5 * rig.stay,
      material: "stainlessSteel",
    },
    mainSheetReturn: {
      from: { at: { use: "boom", name: "clewAt" } },
      to: { at: AutoMovieArchetypePart.ref("body", "base"), offset: block },
      radius: half(sheetDiameter),
      material: "polyester",
    },
  };

  const boat = AutoMovieArchetypePart.assemble({
    base: "body",
    uses,
    joins,
    ports: pubPorts,
    sites: pubSites,
    controls,
    lines,
    rig: {
      symmetries: [
        AutoMovieArchetypeLocalFrame.mirrorSides({
          id: "sides",
          across: "x",
          pairs: [],
          opposed: ["boom", "rudder", "extensionSwing", "sheetSwing", ...(jib === "fitted" ? ["jib"] : [])],
        }),
      ],
    },
    totalKg: mass,
  });

  // Note: uses.drawn is retained because IAutoMoviePartAssembly has no assembly-level `bindings` field.
  return AutoMovieArchetypePart.assemble({
    base: "drawn",
    uses: {
      drawn: AutoMovieArchetypePart.use(boat, {
        draw: AutoMovieArchetypeDraw.draw({
          family: "dinghyMain",
          units: {
            sheetRise: "m", sheetRun: "m", sheetReach: "m",
            sailArea: "m2", sailFoot: "m", sailLuff: "m",
            ...(jib === "fitted" ? { stayBack: "m", stayUp: "m", stayLean: "degrees" } as const : {}),
          },
          laws: {
            sheetReach: { type: "distance", offsets: ["sheetRise", "sheetRun"] },
            sailLuff: { operator: "/", left: prod(2, AutoMovieArchetypeMeasure.quantity("sailArea")), right: AutoMovieArchetypeMeasure.quantity("sailFoot") },
            ...(jib === "fitted" ? { stayLean: { type: "inclination", rise: "stayBack", run: "stayUp" } } : {}),
          },
        }),
        bindings: {
          sheetRise: shRise,
          sheetRun: shRun,
          sailArea: mainArea,
          sailFoot: boom,
          ...(jib === "fitted" ? { stayBack: diff(mastAhead, foot[2]), stayUp: diff(hounds[1], foot[1]) } : {}),
        },
      }),
    },
    joins: {},
    ports: Object.fromEntries(Object.keys(pubPorts).map((k) => [k, AutoMovieArchetypePart.ref("drawn", k)])),
    sites: Object.fromEntries(Object.keys(pubSites).map((k) => [k, AutoMovieArchetypePart.ref("drawn", k)])),
    controls: Object.fromEntries(Object.keys(controls).map((k) => [k, AutoMovieArchetypePart.ref("drawn", k)])),
    totalKg: mass,
  });
}
