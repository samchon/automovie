import type {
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
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";

type E = IAutoMovieModelDeclaration.IExpression<string>;
type Pt = readonly [E, E, E];

export type ScenicShipKind = "oared" | "squareSail" | "wheelhouse";
export type ScenicShipSide = "port" | "starboard";
export type ScenicShipAffordance =
  | "top" | "boarding" | "aftTop" | "helm" | "helmWheel" | "rudder" | "tiller"
  | `${"rower" | "oar" | "oarTip" | "oarSweep" | "oarDip" | "oarFeather"}-${ScenicShipSide}-${number}`
  | `${"head" | "clewPort" | "clewStarboard"}-${number}-${number}`;

export type ScenicShipDimension =
  | "length" | "beam" | "draft" | "freeboard" | "mass" | "water" | "straight"
  | "sternWidth" | "stemWidth" | "waterline" | "quarterBeam" | "runWidth" | "keelWidth"
  | "walkway" | "gate" | "railHeight" | "railRadius" | "postSpacing"
  | "helmAt" | "helmAhead" | "helmHeight" | "helmWheel" | "wheelTurn" | "pedestalWidth" | "pedestalDepth"
  | "rudderLength" | "rudderThickness" | "rudderStock" | "rudderTurn" | "tiller" | "tillerDiameter"
  | "benchFirst" | "benchPitch" | "benchHeight" | "benchWidth" | "benchDepth" | "benchBoard"
  | "lock" | "lockAft" | "oarLength" | "oarInboard" | "loom" | "lockBar" | "lockShank"
  | "gripLength" | "gripDiameter" | "bladeLength" | "bladeWidth" | "bladeThickness" | "bladeClear" | "oarSweep"
  | "mastRadius" | "yardRadius" | "yardLength" | "sailFoot" | "canvas" | "sailBelly"
  | "houseWidth" | "houseLength" | "houseHeight" | "houseSill" | "houseWall" | "housePane" | "houseRoof";

export type ScenicShipColored =
  | "hull" | "bottom" | "rail" | "helm" | "metal" | "spars" | "sails"
  | "house" | "window" | "benches" | "supports" | "oar" | "blade" | "oarlock";

export interface IShipForm {
  readonly lines: "fine" | "round" | "square";
  readonly built: "wood" | "steel";
  readonly helm: "oar" | "wheel" | "house";
  readonly oars: boolean;
  readonly sails: boolean;
}
export interface IShipMast {
  readonly at: number;
  readonly height: number;
  readonly yards: number;
}
export interface IShipSailBuild {
  readonly top: number;
  readonly taper: number;
  readonly span: number;
  readonly over: number;
  readonly strap: number;
}
export interface IShipBuild {
  readonly stand: { readonly width: number; readonly depth: number };
  readonly aftDeck: { readonly behind: number; readonly width: number; readonly depth: number };
  readonly helm: {
    readonly width: number; readonly tyre: number; readonly rim: number;
    readonly hub: number; readonly hubLength: number; readonly axle: number;
    readonly spoke: number; readonly spokes: number;
  };
  readonly pedestalRise: number;
  readonly rudder: { readonly gap: number; readonly arm: number; readonly arms: readonly number[] };
  readonly steeringOar: { readonly gap: number; readonly blade: number; readonly lowerArm: number; readonly upperArm: number };
  readonly masts: readonly IShipMast[];
  readonly sails: IShipSailBuild;
  readonly benchSupport: { readonly width: number; readonly depth: number };
}

export interface IScenicShipPartInput
  extends Readonly<Partial<Record<Exclude<ScenicShipDimension, "keelWidth">, E>>> {
  readonly kind?: ScenicShipKind | "own";
  readonly form?: IShipForm;
  readonly benches?: number;
  readonly masts?: readonly IShipMast[];
  readonly build?: Readonly<Partial<IShipBuild>>;
  readonly colors?: Readonly<Partial<Record<ScenicShipColored, string>>>;
  readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
}

export const SCENIC_SHIP_KINDS: readonly ScenicShipKind[] = ["oared", "squareSail", "wheelhouse"];

export const SCENIC_SHIP_FORMS: Readonly<Record<ScenicShipKind, Readonly<IShipForm>>> = {
  oared: { lines: "fine", built: "wood", helm: "oar", oars: true, sails: false },
  squareSail: { lines: "round", built: "wood", helm: "wheel", oars: false, sails: true },
  wheelhouse: { lines: "square", built: "steel", helm: "house", oars: false, sails: false },
};

export const SCENIC_SHIP_BUILD: Readonly<IShipBuild> = {
  stand: { width: 0.85, depth: 0.75 },
  aftDeck: { behind: 0.24, width: 0.38, depth: 0.07 },
  helm: { width: 0.03, tyre: 0.02, rim: 0.02, hub: 0.05, hubLength: 0.08, axle: 0.012, spoke: 0.012, spokes: 8 },
  pedestalRise: 0.1,
  rudder: { gap: 0.04, arm: 0.02, arms: [0.8, 0.2] },
  steeringOar: { gap: 0.01, blade: 0.85, lowerArm: 0.25, upperArm: 0.05 },
  masts: [
    { at: -0.17, height: 1.25, yards: 2 },
    { at: 0.035, height: 1.65, yards: 2 },
    { at: 0.25, height: 1.45, yards: 2 },
  ],
  sails: { top: 0.93, taper: 0.27, span: 0.95, over: 0.1, strap: 0.1 },
  benchSupport: { width: 0.55, depth: 0.5 },
};

export const SCENIC_SHIP_HULL_COLORS: Readonly<Record<IShipForm["built"], string>> = {
  wood: "#6e4b30",
  steel: "#4e565e",
};

export const SCENIC_SHIP_COLORS: Readonly<Record<Exclude<ScenicShipColored, "hull">, string>> = {
  bottom: "#8b4e35",
  rail: "#beac8d",
  helm: "#695442",
  metal: "#3b3f45",
  spars: "#604331",
  sails: "#e5d5b7",
  house: "#d8dadd",
  window: "#557485",
  benches: "#ad7d4e",
  supports: "#715338",
  oar: "#b48a5a",
  blade: "#b48a5a",
  oarlock: "#4c5055",
};

const LINES = {
  fine: { sternWidth: 0.14, quarterBeam: 0.45, runWidth: 0.05, keelWidth: 0.07 },
  round: { sternWidth: 0.58, quarterBeam: 0.6, runWidth: 0.2, keelWidth: 0.35 },
  square: { sternWidth: 0.9, quarterBeam: 0.8, runWidth: 0.75, keelWidth: 0.15 },
} as const;

const SHIP_SIZE_DEFAULTS: Readonly<Record<ScenicShipKind, Readonly<{ length: number; beam: number; draft: number; freeboard: number }>>> = {
  oared: { length: 20, beam: 4.4, draft: 0.8, freeboard: 0.65 },
  squareSail: { length: 44, beam: 9, draft: 2.4, freeboard: 2.5 },
  wheelhouse: { length: 19, beam: 5.4, draft: 1.1, freeboard: 1 },
};

const BASE_REF = {
  water: 1025, walkway: 1, gate: 1.4, railHeight: 0.86, railRadius: 0.035, postSpacing: 1.5,
  rudderThickness: 0.05, rudderStock: 0.04,
  helmAhead: 0.6, helmHeight: 0.95, helmWheel: 0.7, wheelTurn: 540, pedestalWidth: 0.36, pedestalDepth: 0.24, rudderTurn: 35,
  tiller: 1.3, tillerDiameter: 0.04, gripLength: 0.3,
  houseHeight: 2.15, houseSill: 1.05, houseWall: 0.12, housePane: 0.012, houseRoof: 0.14,
  benchHeight: 0.43, benchWidth: 0.7, benchDepth: 0.34, benchBoard: 0.07, lock: 0.45, lockAft: 0.3,
  oarLength: 4.4, oarInboard: 1.1, loom: 0.06, lockBar: 0.008, lockShank: 0.012, gripDiameter: 0.036,
  bladeLength: 0.6, bladeWidth: 0.15, bladeThickness: 0.025, bladeClear: 0.15, oarSweep: 50,
  mastRadius: 0.12, yardRadius: 0.055, sailFoot: 2.6, canvas: 0.002, sailBelly: 0.38,
} as const;

const SAIL_CUTS = [[0, 0], [0.25, 0.75], [0.5, 1], [0.75, 0.75], [1, 0]] as const;

const half = (v: E): E => AutoMovieArchetypeMeasure.product([0.5, v]);
const prod = (...vs: [E, E, ...E[]]): E => AutoMovieArchetypeMeasure.product(vs);
const sum = (...vs: [E, E, ...E[]]): E => AutoMovieArchetypeMeasure.sum(vs);
const diff = (a: E, b: E): E => AutoMovieArchetypeMeasure.difference(a, b);
const neg = (v: E): E => AutoMovieArchetypeMeasure.product([-1, v]);
const idFrame = (xyz: Pt = [0, 0, 0]): IAutoMoviePartPort["frame"] => AutoMovieArchetypeLocalFrame.turns(xyz, []);
const anchor = (xyz: Pt) => ({ part: null, offset: { x: xyz[0], y: xyz[1], z: xyz[2] } });

/** Declare a fictional scenic ship on its waterline with bow toward `+Z`, port toward `+X`, rowed, sailed or powered. */
export function declareScenicShipPart(params: IScenicShipPartInput = { kind: "squareSail" }): IAutoMoviePartAssembly {
  const kind = params.kind ?? "squareSail";
  const form: IShipForm = kind === "own" ? (params.form ?? SCENIC_SHIP_FORMS.squareSail) : SCENIC_SHIP_FORMS[kind];
  const build: IShipBuild = { ...SCENIC_SHIP_BUILD, ...params.build };
  const benches = params.benches ?? 4;
  const drawings = params.drawings;
  const hullColor = params.colors?.hull ?? SCENIC_SHIP_HULL_COLORS[form.built];
  const colors = { ...SCENIC_SHIP_COLORS, ...params.colors, hull: hullColor };
  const kindDefaults = kind === "own" ? SHIP_SIZE_DEFAULTS.squareSail : SHIP_SIZE_DEFAULTS[kind];
  const line = LINES[form.lines];

  const s = (name: keyof typeof BASE_REF): E =>
    params[name] ?? (form.helm === "oar" && name === "helmAhead" ? 0.5 : form.helm === "oar" && name === "helmHeight" ? 1 : form.helm === "oar" && name === "rudderTurn" ? 20 : BASE_REF[name]);
  const length: E = params.length ?? kindDefaults.length;
  const beam: E = params.beam ?? kindDefaults.beam;
  const draft: E = params.draft ?? kindDefaults.draft;
  const freeboard: E = params.freeboard ?? kindDefaults.freeboard;
  const water = s("water");
  const straight: E = params.straight ?? prod(2 / 3, length);
  const sternWidth: E = params.sternWidth ?? prod(line.sternWidth, beam);
  const stemWidth: E = params.stemWidth ?? prod(0.035, beam);
  const waterline: E = params.waterline ?? prod(0.87, beam);
  const quarterBeam: E = params.quarterBeam ?? prod(line.quarterBeam, beam);
  const runWidth: E = params.runWidth ?? prod(line.runWidth, beam);
  const helmAt: E = params.helmAt ?? prod(form.helm === "house" ? 0.16 : -0.322, length);
  const rudderLength: E = params.rudderLength ?? prod(0.035, length);
  const walkway = s("walkway");
  const gate = s("gate");
  const railHeight = s("railHeight");
  const railRadius = s("railRadius");
  const helmAhead = s("helmAhead");
  const helmHeight = s("helmHeight");
  const helmWheel = s("helmWheel");
  const wheelTurn = params.wheelTurn ?? BASE_REF.wheelTurn;
  const rudderTurn = params.rudderTurn ?? (form.helm === "oar" ? 20 : BASE_REF.rudderTurn);
  const pedestalWidth = s("pedestalWidth");
  const pedestalDepth = s("pedestalDepth");
  const rudderThickness = s("rudderThickness");
  const rudderStock = s("rudderStock");
  const tiller = s("tiller");
  const tillerDiameter = s("tillerDiameter");
  const gripLength = s("gripLength");
  const mastRadius = s("mastRadius");
  const yardRadius = s("yardRadius");
  const yardLength: E = params.yardLength ?? prod(0.95, beam);
  const sailFoot = s("sailFoot");
  const canvas = s("canvas");
  const sailBelly = s("sailBelly");
  const houseWidth: E = params.houseWidth ?? prod(0.49, beam);
  const houseLength: E = params.houseLength ?? prod(0.23, length);
  const houseHeight = s("houseHeight");
  const houseSill = s("houseSill");
  const houseWall = s("houseWall");
  const housePane = s("housePane");
  const houseRoof = s("houseRoof");

  // Hydrostatic keel width / mass.
  const meanW = (b: E, w: E): E => prod(0.5, sum(b, w));
  const endsVol = prod(0.25, diff(length, straight), sum(meanW(stemWidth, runWidth), stemWidth, prod(2, meanW(stemWidth, quarterBeam))));
  const quarterMean = meanW(stemWidth, quarterBeam);
  const keelWidth: E = params.mass !== undefined
    ? diff(prod(2, diff(AutoMovieArchetypeMeasure.ratio(diff(AutoMovieArchetypeMeasure.ratio(params.mass, prod(water, draft)), endsVol), prod(0.5, straight)), quarterMean)), waterline)
    : prod(line.keelWidth, beam);
  const totalKg: E = params.mass ?? prod(water, draft, sum(endsVol, prod(0.5, straight, sum(quarterMean, meanW(keelWidth, waterline)))));

  const hullMat = (color: string): AutoMovieArchetypeMatter.Matter => ({
    ...AutoMovieArchetypeMatter.shared(form.built === "steel" ? "steel" : "oak"),
    color,
    weight: { type: "allocated" },
  });
  const oakM = (color: string): AutoMovieArchetypeMatter.Matter => ({ ...AutoMovieArchetypeMatter.shared("oak"), color, weight: { type: "allocated" } });
  const spruceM = (color: string): AutoMovieArchetypeMatter.Matter => ({ ...AutoMovieArchetypeMatter.shared("spruce"), color, weight: { type: "allocated" } });
  const steelM = (color = colors.metal): AutoMovieArchetypeMatter.Matter => ({ ...AutoMovieArchetypeMatter.shared("steel"), color, weight: { type: "allocated" } });
  const glassM: AutoMovieArchetypeMatter.Matter = { ...AutoMovieArchetypeMatter.shared("glass"), color: colors.window, opacity: 0.35, weight: { type: "allocated" } };
  const sailM: AutoMovieArchetypeMatter.Matter = { ...AutoMovieArchetypeMatter.shared("polyester"), color: colors.sails, weight: { type: "allocated" } };

  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
  const frames: Record<string, Record<string, IAutoMoviePartPort>> = {
    body: { base: AutoMovieArchetypeLocalFrame.port(idFrame(), "base") },
  };
  const frameSites: Record<string, Record<string, IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>>> = { body: {} };
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};
  const pubPorts: Record<string, IAutoMoviePartAssembly.IRef> = { base: AutoMovieArchetypePart.ref("body", "base") };
  const pubSites: Record<string, IAutoMoviePartAssembly.IRef> = {};
  const pairs: (readonly [string, string])[] = [];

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

  // Lofted 5-station hull bottom & topsides + edge rails.
  const sternZ = prod(-0.5, length);
  const stemZ = half(length);
  const stations: readonly (readonly [E, E, E, E])[] = [
    [sternZ, half(stemWidth), half(runWidth), half(sternWidth)],
    [prod(-0.5, straight), half(stemWidth), half(quarterBeam), half(beam)],
    [0, half(keelWidth), half(waterline), half(beam)],
    [half(straight), half(stemWidth), half(quarterBeam), half(beam)],
    [stemZ, half(stemWidth), half(stemWidth), half(stemWidth)],
  ];
  const ring = (z: E, low: E, lower: E, high: E, upper: E) => [
    { x: neg(lower), y: low, z },
    { x: neg(upper), y: high, z },
    { x: upper, y: high, z },
    { x: lower, y: low, z },
  ];
  addLeaf("body", "bottom", { type: "loft", outer: stations.map(([z, b, w]) => ring(z, neg(draft), b, 0, w)) }, hullMat(colors.bottom));
  addLeaf("body", "topsides", { type: "loft", outer: stations.map(([z, , w, d]) => ring(z, 0, w, freeboard, d)) }, hullMat(colors.hull));

  const edge = (w: E): E => diff(half(w), railRadius);
  const railY = sum(freeboard, railHeight);
  const railPath = (key: string, sign: 1 | -1, pts: readonly (readonly [E, E])[]) =>
    addLeaf("body", key, { type: "path", radius: railRadius, points: pts.map(([x, z]) => ({ x: prod(sign, x), y: railY, z })) }, hullMat(colors.rail));
  const ends = {
    stern: [edge(sternWidth), sternZ] as const,
    aft: [edge(beam), prod(-0.5, straight)] as const,
    gateAft: [edge(beam), prod(-0.5, gate)] as const,
    gateFore: [edge(beam), half(gate)] as const,
    fore: [edge(beam), half(straight)] as const,
    stem: [edge(stemWidth), stemZ] as const,
  };
  railPath("starboardRail", -1, [ends.stern, ends.aft, ends.fore, ends.stem]);
  railPath("portAftRail", 1, [ends.stern, ends.aft, ends.gateAft]);
  railPath("portForeRail", 1, [ends.gateFore, ends.fore, ends.stem]);
  addLeaf("body", "sternRail", { type: "strut", from: anchor([neg(edge(sternWidth)), railY, sternZ]), to: anchor([edge(sternWidth), railY, sternZ]), radius: railRadius }, hullMat(colors.rail));

  // Deck contact sites (`top`, `boarding`, `aftTop`).
  const beside = diff(half(diff(beam, walkway)), prod(2, railRadius));
  frameSites.body!.top = AutoMovieArchetypeContact.pad({ frame: idFrame([form.oars ? 0 : beside, freeboard, 0]), width: walkway, depth: straight });
  frameSites.body!.boarding = AutoMovieArchetypeContact.pad({ frame: AutoMovieArchetypeLocalFrame.facing([beside, freeboard, 0], [0, 1, 0], [0, 0, 1]), width: diff(gate, prod(2, railRadius)), depth: walkway });
  frameSites.body!.aftTop = AutoMovieArchetypeContact.pad({ frame: idFrame([0, freeboard, prod(-build.aftDeck.behind, length)]), width: prod(build.aftDeck.width, beam), depth: prod(build.aftDeck.depth, length) });
  pubSites.top = AutoMovieArchetypePart.ref("body", "top");
  pubSites.boarding = AutoMovieArchetypePart.ref("body", "boarding");
  pubSites.aftTop = AutoMovieArchetypePart.ref("body", "aftTop");

  // Optional wheelhouse.
  if (form.helm === "house") {
    const hw = half(houseWidth);
    const aft = diff(helmAt, half(houseLength));
    const fore = sum(helmAt, half(houseLength));
    const front = diff(fore, houseWall);
    const sill = sum(freeboard, houseSill);
    const roof = sum(freeboard, houseHeight);
    const opening = diff(houseHeight, houseSill);
    addLeaf("body", "houseRoof", { type: "box", width: houseWidth, height: houseRoof, depth: houseLength }, hullMat(colors.house), idFrame([0, sum(roof, half(houseRoof)), helmAt]));
    addLeaf("body", "houseFront", { type: "box", width: houseWidth, height: houseSill, depth: houseWall }, hullMat(colors.house), idFrame([0, sum(freeboard, half(houseSill)), sum(front, half(houseWall))]));
    addLeaf("body", "houseWindow", { type: "box", width: diff(houseWidth, prod(2, houseWall)), height: opening, depth: housePane }, glassM, idFrame([0, sum(sill, half(opening)), diff(fore, half(houseWall))]));
    for (const [side, sign] of [["port", 1], ["starboard", -1]] as const) {
      const x = prod(sign, diff(hw, half(houseWall)));
      addLeaf("body", `${side}HouseSide`, { type: "box", width: houseWall, height: houseSill, depth: diff(houseLength, houseWall) }, hullMat(colors.house), idFrame([x, sum(freeboard, half(houseSill)), diff(helmAt, half(houseWall))]));
      addLeaf("body", `${side}HousePillarAft`, { type: "box", width: houseWall, height: opening, depth: houseWall }, hullMat(colors.house), idFrame([x, sum(sill, half(opening)), sum(aft, half(houseWall))]));
      addLeaf("body", `${side}HousePillarFore`, { type: "box", width: houseWall, height: opening, depth: houseWall }, hullMat(colors.house), idFrame([x, sum(sill, half(opening)), diff(fore, half(houseWall))]));
    }
  }

  // Optional square sails on masts.
  if (form.sails) {
    const rig = params.masts ?? build.masts.map(({ at, height, yards }) => ({ at: prod(at, length), height: prod(height, beam), yards }));
    const { top: topShare, taper: taperShare, span: spanShare, over, strap } = build.sails;
    rig.forEach((m, mi) => {
      addLeaf("body", `mast${mi}`, { type: "strut", from: anchor([0, freeboard, m.at]), to: anchor([0, sum(freeboard, m.height), m.at]), radius: mastRadius }, spruceM(colors.spars));
      if (m.yards <= 0) return;
      const step = AutoMovieArchetypeMeasure.ratio(diff(prod(topShare, m.height), sailFoot), m.yards);
      const mz = sum(m.at, mastRadius, yardRadius);
      for (let yi = 0; yi < m.yards; yi++) {
        const share = Math.pow(1 - taperShare, yi);
        const wide = prod(share, yardLength);
        const yardY = sum(freeboard, sailFoot, prod(yi + 1, step));
        const headY = diff(yardY, yardRadius);
        const width = prod(spanShare, wide);
        const drop = diff(step, yi === 0 ? yardRadius : sum(prod(2, yardRadius), over));
        const hW = half(width);
        const id = `${mi}-${yi}`;
        addLeaf("body", `yard${id}`, { type: "strut", from: anchor([neg(half(wide)), yardY, mz]), to: anchor([half(wide), yardY, mz]), radius: yardRadius }, spruceM(colors.spars));
        addLeaf("body", `sail${id}`, {
          type: "loft",
          outer: SAIL_CUTS.map(([down, filled]) => {
            const y = diff(headY, prod(down, drop));
            const midZ = sum(mz, prod(filled, sailBelly));
            const back = diff(midZ, half(canvas));
            const front = sum(midZ, half(canvas));
            return [{ x: neg(hW), y, z: back }, { x: neg(hW), y, z: front }, { x: hW, y, z: front }, { x: hW, y, z: back }];
          }),
        }, sailM);
        const backZ = diff(mz, half(canvas));
        const footY = sum(diff(headY, drop), 0.5 * strap);
        const cornerX = diff(hW, 0.5 * strap);
        frameSites.body![`head-${id}`] = AutoMovieArchetypeContact.pad({ frame: AutoMovieArchetypeLocalFrame.facing([0, diff(headY, 0.5 * strap), backZ], [0, 0, -1]), width, depth: strap });
        frameSites.body![`clewPort-${id}`] = AutoMovieArchetypeContact.pad({ frame: AutoMovieArchetypeLocalFrame.facing([cornerX, footY, backZ], [0, 0, -1]), width: strap, depth: strap });
        frameSites.body![`clewStarboard-${id}`] = AutoMovieArchetypeContact.pad({ frame: AutoMovieArchetypeLocalFrame.facing([neg(cornerX), footY, backZ], [0, 0, -1]), width: strap, depth: strap });
        pubSites[`head-${id}`] = AutoMovieArchetypePart.ref("body", `head-${id}`);
        pubSites[`clewPort-${id}`] = AutoMovieArchetypePart.ref("body", `clewPort-${id}`);
        pubSites[`clewStarboard-${id}`] = AutoMovieArchetypePart.ref("body", `clewStarboard-${id}`);
        pairs.push([`clewPort-${id}`, `clewStarboard-${id}`]);
      }
    });
  }

  // Optional rowing benches and articulated oars.
  if (form.oars) {
    const benchFirst: E = params.benchFirst ?? prod(0.11, length);
    const benchPitch: E = params.benchPitch ?? prod(0.1, length);
    const benchHeight = s("benchHeight");
    const benchWidth = s("benchWidth");
    const benchDepth = s("benchDepth");
    const benchBoard = s("benchBoard");
    const lock = s("lock");
    const lockAft = s("lockAft");
    const oarLength = s("oarLength");
    const oarInboard = s("oarInboard");
    const loom = s("loom");
    const oarGripLen = s("gripLength");
    const oarGripD = s("gripDiameter");
    const bladeLength = s("bladeLength");
    const bladeWidth = s("bladeWidth");
    const bladeThickness = s("bladeThickness");
    const oarSweep = s("oarSweep");
    const edgeX = diff(half(beam), railRadius);
    const seatX = diff(edgeX, diff(oarInboard, half(oarGripLen)));
    const topY = sum(freeboard, benchHeight);
    const pedestalH = diff(benchHeight, benchBoard);
    const outboard = diff(oarLength, oarInboard);
    for (let bi = 0; bi < benches; bi++) {
      const bz = sum(benchFirst, prod(bi, benchPitch));
      const frontZ = diff(bz, half(benchDepth));
      const lockZ = diff(frontZ, lockAft);
      for (const [side, sign] of [["port", 1], ["starboard", -1]] as const) {
        const sx = prod(sign, seatX);
        addLeaf("body", `${side}Bench${bi}`, { type: "box", width: benchWidth, height: benchBoard, depth: benchDepth }, oakM(colors.benches), idFrame([sx, diff(topY, half(benchBoard)), bz]));
        addLeaf("body", `${side}BenchSupport${bi}`, { type: "box", width: prod(build.benchSupport.width, benchWidth), height: pedestalH, depth: prod(build.benchSupport.depth, benchDepth) }, oakM(colors.supports), idFrame([sx, sum(freeboard, half(pedestalH)), bz]));
        frameSites.body![`rower-${side}-${bi}`] = AutoMovieArchetypeContact.seat({ frame: AutoMovieArchetypeLocalFrame.facing([sx, topY, frontZ], [0, 1, 0], [-1, 0, 0]), width: benchWidth, depth: benchDepth });
        pubSites[`rower-${side}-${bi}`] = AutoMovieArchetypePart.ref("body", `rower-${side}-${bi}`);
        const pivot: Pt = [prod(sign, edgeX), sum(freeboard, lock), lockZ];
        const sw = `oarSweep-${side}-${bi}`;
        const swFrame = AutoMovieArchetypeLocalFrame.facing(pivot, [0, -sign, 0], [0, 0, 1]);
        frames.body![`${sw}Pivot`] = AutoMovieArchetypeLocalFrame.port(swFrame, "support");
        frames[sw] = { root: AutoMovieArchetypeLocalFrame.port(swFrame, "base") };
        addLeaf(sw, "shank", { type: "strut", from: anchor([pivot[0], freeboard, lockZ]), to: anchor(pivot), radius: 0.5 * BASE_REF.lockShank }, steelM(colors.oarlock));
        addLeaf(sw, "loom", { type: "strut", from: anchor([diff(pivot[0], prod(sign, oarInboard)), pivot[1], lockZ]), to: anchor([sum(pivot[0], prod(sign, outboard)), pivot[1], lockZ]), radius: half(loom) }, spruceM(colors.oar));
        addLeaf(sw, "blade", { type: "box", width: bladeLength, height: bladeWidth, depth: bladeThickness }, spruceM(colors.blade), idFrame([sum(pivot[0], prod(sign, diff(outboard, half(bladeLength)))), pivot[1], lockZ]));
        frameSites[sw] = {
          [`oar-${side}-${bi}`]: AutoMovieArchetypeContact.grip({ frame: idFrame([diff(pivot[0], prod(sign, diff(oarInboard, half(oarGripLen)))), pivot[1], lockZ]), length: oarGripLen, radius: half(oarGripD) }),
          [`oarTip-${side}-${bi}`]: AutoMovieArchetypeContact.pad({ frame: idFrame([sum(pivot[0], prod(sign, outboard)), pivot[1], lockZ]), width: bladeThickness, depth: bladeWidth }),
        };
        pubSites[`oar-${side}-${bi}`] = AutoMovieArchetypePart.ref(sw, `oar-${side}-${bi}`);
        pubSites[`oarTip-${side}-${bi}`] = AutoMovieArchetypePart.ref(sw, `oarTip-${side}-${bi}`);
        joins[sw] = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", `${sw}Pivot`), AutoMovieArchetypePart.ref(sw, "root"), [neg(oarSweep), oarSweep], { home: 0 });
        controls[sw] = { joint: sw };
      }
      pairs.push([`rower-port-${bi}`, `rower-starboard-${bi}`], [`oarSweep-port-${bi}`, `oarSweep-starboard-${bi}`], [`oar-port-${bi}`, `oar-starboard-${bi}`], [`oarTip-port-${bi}`, `oarTip-starboard-${bi}`]);
    }
  }

  // Helm: steering oar OR wheel pedestal + spoked helmWheel + rudder.
  const opposed: string[] = [];
  if (form.helm === "oar") {
    const oar = build.steeringOar;
    const z = sum(helmAt, helmAhead);
    const stockX = neg(sum(half(beam), rudderStock, oar.gap));
    const handX = diff(sum(stockX, tiller), half(gripLength));
    const topY = sum(freeboard, helmHeight);
    const bladeH = prod(oar.blade, draft);
    const tillerY = diff(topY, rudderStock);
    const bladeY = diff(half(bladeH), draft);
    const trailZ = diff(z, rudderLength);
    frameSites.body!.helm = AutoMovieArchetypeContact.pad({ frame: idFrame([handX, freeboard, helmAt]), width: build.stand.width, depth: build.stand.depth });
    pubSites.helm = AutoMovieArchetypePart.ref("body", "helm");
    const rudFrame = AutoMovieArchetypeLocalFrame.facing([stockX, 0, z], [0, -1, 0], [0, 0, -1]);
    frames.body!.rudderPivot = AutoMovieArchetypeLocalFrame.port(rudFrame, "support");
    frames.rudder = { root: AutoMovieArchetypeLocalFrame.port(rudFrame, "base"), rudderEdge: AutoMovieArchetypeLocalFrame.port(idFrame([stockX, bladeY, trailZ]), "both") };
    addLeaf("rudder", "blade", { type: "box", width: rudderThickness, height: bladeH, depth: rudderLength }, oakM(colors.helm), idFrame([stockX, bladeY, diff(z, half(rudderLength))]));
    addLeaf("rudder", "stock", { type: "strut", from: anchor([stockX, neg(draft), z]), to: anchor([stockX, topY, z]), radius: rudderStock }, oakM(colors.helm));
    addLeaf("rudder", "tiller", { type: "strut", from: anchor([stockX, tillerY, z]), to: anchor([sum(stockX, tiller), tillerY, z]), radius: half(tillerDiameter) }, oakM(colors.helm));
    frameSites.rudder = { tiller: AutoMovieArchetypeContact.grip({ frame: AutoMovieArchetypeLocalFrame.facing([handX, tillerY, z], [0, 1, 0], [1, 0, 0]), length: gripLength, radius: half(tillerDiameter) }) };
    joins.rudder = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", "rudderPivot"), AutoMovieArchetypePart.ref("rudder", "root"), [neg(rudderTurn), rudderTurn], { home: 0 });
    controls.rudder = { joint: "rudder" };
    pubSites.tiller = AutoMovieArchetypePart.ref("rudder", "tiller");
    pubPorts.rudderEdge = AutoMovieArchetypePart.ref("rudder", "rudderEdge");
    opposed.push("rudder");
  } else {
    const h = build.helm;
    const pedZ = sum(helmAt, helmAhead);
    const tall = sum(helmHeight, build.pedestalRise);
    const axisY = sum(freeboard, helmHeight);
    const faceZ = diff(pedZ, half(pedestalDepth));
    const wheelMid: Pt = [0, axisY, diff(faceZ, 0.5 * h.hubLength)];
    const wR = half(helmWheel);
    const rimO = diff(wR, h.tyre);
    const rimI = diff(rimO, h.rim);
    const stockZ = diff(diff(sternZ, rudderStock), build.rudder.gap);
    addLeaf("body", "helmPedestal", { type: "box", width: pedestalWidth, height: tall, depth: pedestalDepth }, oakM(colors.helm), idFrame([0, sum(freeboard, half(tall)), pedZ]));
    addLeaf("body", "helmAxle", { type: "tube", stations: [{ y: 0, outer: h.axle, inner: 0 }, { y: h.hubLength, outer: h.axle, inner: 0 }] }, steelM(), AutoMovieArchetypeLocalFrame.facing([0, axisY, faceZ], [0, 0, -1]));
    build.rudder.arms.forEach((depthShare, ai) => {
      addLeaf("body", `rudderArm${ai}`, { type: "tube", stations: [{ y: 0, outer: build.rudder.arm, inner: 0 }, { y: build.rudder.gap, outer: build.rudder.arm, inner: 0 }] }, steelM(), AutoMovieArchetypeLocalFrame.facing([0, prod(-depthShare, draft), sternZ], [0, 0, -1]));
    });
    frameSites.body!.helm = AutoMovieArchetypeContact.pad({ frame: idFrame([0, freeboard, helmAt]), width: build.stand.width, depth: build.stand.depth });
    pubSites.helm = AutoMovieArchetypePart.ref("body", "helm");

    const wFrame = AutoMovieArchetypeLocalFrame.facing(wheelMid, [0, 0, -1], [1, 0, 0]);
    const nearW = AutoMovieArchetypeLocalFrame.facing([0, axisY, diff(wheelMid[2], 0.5 * h.width)], [0, 0, -1], [1, 0, 0]);
    frames.body!.helmWheelPivot = AutoMovieArchetypeLocalFrame.port(wFrame, "support");
    frames.helmWheel = { root: AutoMovieArchetypeLocalFrame.port(wFrame, "base") };
    addLeaf("helmWheel", "tyre", { type: "tube", stations: [{ y: 0, outer: wR, inner: rimO }, { y: h.width, outer: wR, inner: rimO }] }, oakM(colors.helm), nearW);
    addLeaf("helmWheel", "rim", { type: "tube", stations: [{ y: 0, outer: rimO, inner: rimI }, { y: h.width, outer: rimO, inner: rimI }] }, oakM(colors.helm), nearW);
    addLeaf("helmWheel", "hub", { type: "tube", stations: [{ y: 0, outer: h.hub, inner: h.axle }, { y: h.hubLength, outer: h.hub, inner: h.axle }] }, oakM(colors.helm), wFrame);
    const spokeId = "helmWheel-spoke";
    frames.helmWheel![`m-${spokeId}`] = AutoMovieArchetypeLocalFrame.port(wFrame, "support");
    uses[spokeId] = AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.leaf({
        element: { ...oakM(colors.helm), shape: { type: "strut", from: anchor([0, 0, 0]), to: anchor([0, rimI, 0]), radius: h.spoke } },
        ports: { origin: AutoMovieArchetypeLocalFrame.port(idFrame(), "base") },
      }),
      { course: { shape: { type: "circle" }, count: h.spokes, least: 3 } },
    );
    joins[spokeId] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("helmWheel", `m-${spokeId}`), AutoMovieArchetypePart.ref(spokeId, "origin"));
    frameSites.helmWheel = { helmRim: AutoMovieArchetypeContact.round({ frame: wFrame, radius: diff(wR, 0.5 * (h.tyre + h.rim)) }) };
    joins.helmWheel = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", "helmWheelPivot"), AutoMovieArchetypePart.ref("helmWheel", "root"), [-wheelTurn, wheelTurn], { home: 0 });
    controls.helmWheel = { joint: "helmWheel" };
    pubSites.helmRim = AutoMovieArchetypePart.ref("helmWheel", "helmRim");

    const rudFrame = AutoMovieArchetypeLocalFrame.facing([0, 0, stockZ], [0, -1, 0], [0, 0, -1]);
    frames.body!.rudderPivot = AutoMovieArchetypeLocalFrame.port(rudFrame, "support");
    frames.rudder = { root: AutoMovieArchetypeLocalFrame.port(rudFrame, "base"), rudderEdge: AutoMovieArchetypeLocalFrame.port(idFrame([0, prod(-0.5, draft), diff(stockZ, rudderLength)]), "both") };
    addLeaf("rudder", "blade", { type: "box", width: rudderThickness, height: draft, depth: rudderLength }, oakM(colors.helm), idFrame([0, prod(-0.5, draft), diff(stockZ, half(rudderLength))]));
    addLeaf("rudder", "stock", { type: "strut", from: anchor([0, neg(draft), stockZ]), to: anchor([0, half(freeboard), stockZ]), radius: rudderStock }, steelM());
    joins.rudder = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", "rudderPivot"), AutoMovieArchetypePart.ref("rudder", "root"), [-rudderTurn, rudderTurn], { home: 0, drive: "follower" });
    controls.rudder = { joint: "rudder" };
    pubPorts.rudderEdge = AutoMovieArchetypePart.ref("rudder", "rudderEdge");
    opposed.push("helmWheel", "rudder");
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
    ...(form.helm === "oar" ? {} : { counts: { spokes: { count: build.helm.spokes, least: 3, reason: "Three spokes hold a rim round its hub." } } }),
    rig: {
      ...(form.helm === "oar" ? {} : {
        couplings: [{
          type: "table",
          id: "rudderStroke",
          leader: { of: "helmWheel" },
          follower: { of: "rudder" },
          rows: [
            { leader: -wheelTurn, follower: -rudderTurn },
            { leader: wheelTurn, follower: rudderTurn },
          ],
        }],
      }),
      symmetries: [
        AutoMovieArchetypeLocalFrame.mirrorSides({
          id: "sides",
          across: "x",
          pairs,
          opposed,
        }),
      ],
    },
    totalKg,
  });
}
