import type {
  AutoMovieModelUnit,
  IAutoMovieModelConstraint,
  IAutoMovieModelDeclaration,
  IAutoMovieModelLaw,
  IAutoMovieModelLimit,
  IAutoMovieModelOption,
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
import type { E } from "./E";
import type { IScenicShipPartInput } from "./IScenicShipPartInput";
import type { IShipBuild } from "./IShipBuild";
import type { IShipForm } from "./IShipForm";
import { SCENIC_SHIP_BUILD } from "./SCENIC_SHIP_BUILD";
import { SCENIC_SHIP_COLORS } from "./SCENIC_SHIP_COLORS";
import { SCENIC_SHIP_FORMS } from "./SCENIC_SHIP_FORMS";
import { SCENIC_SHIP_HULL_COLORS } from "./SCENIC_SHIP_HULL_COLORS";
import type { ScenicShipDimension } from "./ScenicShipDimension";
import type { ScenicShipKind } from "./ScenicShipKind";

type D = ScenicShipDimension;
type DE = IAutoMovieModelDeclaration.IBind<number, D>;
type Pt = readonly [E, E, E];
type Law =
  | IAutoMovieModelLaw<D>
  | IAutoMovieModelDeclaration.IArithmetic<D>
  | IAutoMovieModelDeclaration.IFunction<D>
  | IAutoMovieModelDeclaration.IOrdered<D>
  | IAutoMovieModelDeclaration.IMeasure<D>;
type Row = IAutoMovieModelConstraint<D>;

const SCENIC_SHIP_UNITS: Readonly<Record<D, AutoMovieModelUnit>> = {
  length: "m", beam: "m", draft: "m", freeboard: "m", mass: "kg", water: "kg/m3",
  straight: "m", sternWidth: "m", stemWidth: "m", waterline: "m", quarterBeam: "m", runWidth: "m", keelWidth: "m",
  walkway: "m", gate: "m", railHeight: "m", railRadius: "m", postSpacing: "m",
  helmAt: "m", helmAhead: "m", helmHeight: "m", helmWheel: "m", wheelTurn: "degrees", pedestalWidth: "m", pedestalDepth: "m",
  rudderLength: "m", rudderThickness: "m", rudderStock: "m", rudderTurn: "degrees", tiller: "m", tillerDiameter: "m",
  benchFirst: "m", benchPitch: "m", benchHeight: "m", benchWidth: "m", benchDepth: "m", benchBoard: "m",
  lock: "m", lockAft: "m", oarLength: "m", oarInboard: "m", loom: "m", lockBar: "m", lockShank: "m",
  gripLength: "m", gripDiameter: "m", bladeLength: "m", bladeWidth: "m", bladeThickness: "m", bladeClear: "m", oarSweep: "degrees",
  mastRadius: "m", yardRadius: "m", yardLength: "m", sailFoot: "m", canvas: "m", sailBelly: "m",
  houseWidth: "m", houseLength: "m", houseHeight: "m", houseSill: "m", houseWall: "m", housePane: "m", houseRoof: "m",
};

const LINES: Readonly<Record<IShipForm["lines"], Readonly<{ sternWidth: number; quarterBeam: number; runWidth: number; keelWidth: number }>>> = {
  fine: { sternWidth: 0.14, quarterBeam: 0.45, runWidth: 0.05, keelWidth: 0.07 },
  round: { sternWidth: 0.58, quarterBeam: 0.6, runWidth: 0.2, keelWidth: 0.35 },
  square: { sternWidth: 0.9, quarterBeam: 0.8, runWidth: 0.75, keelWidth: 0.15 },
};

const SHIP_SIZE_DEFAULTS: Readonly<Record<ScenicShipKind, Readonly<{ length: number; beam: number; draft: number; freeboard: number }>>> = {
  oared: { length: 20, beam: 4.4, draft: 0.8, freeboard: 0.65 },
  squareSail: { length: 44, beam: 9, draft: 2.4, freeboard: 2.5 },
  wheelhouse: { length: 19, beam: 5.4, draft: 1.1, freeboard: 1 },
};

const HULL_REF: Readonly<Partial<Record<D, number>>> = {
  water: 1025, walkway: 1, gate: 1.4, railHeight: 0.86, railRadius: 0.035, postSpacing: 1.5,
  rudderThickness: 0.05, rudderStock: 0.04,
};

const WHEEL_REF: Readonly<Partial<Record<D, number>>> = {
  helmAhead: 0.6, helmHeight: 0.95, helmWheel: 0.7, wheelTurn: 540,
  pedestalWidth: 0.36, pedestalDepth: 0.24, rudderTurn: 35,
};

const HELM_REF: Readonly<Record<IShipForm["helm"], Readonly<Partial<Record<D, number>>>>> = {
  oar: { helmAhead: 0.5, helmHeight: 1, rudderTurn: 20, tiller: 1.3, tillerDiameter: 0.04, gripLength: 0.3 },
  wheel: WHEEL_REF,
  house: { ...WHEEL_REF, houseHeight: 2.15, houseSill: 1.05, houseWall: 0.12, housePane: 0.012, houseRoof: 0.14 },
};

const OARS_REF: Readonly<Partial<Record<D, number>>> = {
  benchHeight: 0.43, benchWidth: 0.7, benchDepth: 0.34, benchBoard: 0.07, lock: 0.45, lockAft: 0.3,
  oarLength: 4.4, oarInboard: 1.1, loom: 0.06, lockBar: 0.008, lockShank: 0.012,
  gripLength: 0.3, gripDiameter: 0.036, bladeLength: 0.6, bladeWidth: 0.15, bladeThickness: 0.025, bladeClear: 0.15, oarSweep: 50,
};

const SAILS_REF: Readonly<Partial<Record<D, number>>> = {
  mastRadius: 0.12, yardRadius: 0.055, sailFoot: 2.6, canvas: 0.002, sailBelly: 0.38,
};

const CHIEF: readonly D[] = ["length", "beam", "draft", "freeboard"];
const SAIL_CUTS = [[0, 0], [0.25, 0.75], [0.5, 1], [0.75, 0.75], [1, 0]] as const;

const half = (v: E): E => AutoMovieArchetypeMeasure.product([0.5, v]);
const prod = (...vs: [E, E, ...E[]]): E => AutoMovieArchetypeMeasure.product(vs);
const sum = (...vs: [E, E, ...E[]]): E => AutoMovieArchetypeMeasure.sum(vs);
const diff = (a: E, b: E): E => AutoMovieArchetypeMeasure.difference(a, b);
const neg = (v: E): E => AutoMovieArchetypeMeasure.product([-1, v]);
const ratio = (a: E, b: E): E => AutoMovieArchetypeMeasure.ratio(a, b);
const idFrame = (xyz: Pt = [0, 0, 0]): IAutoMoviePartPort["frame"] => AutoMovieArchetypeLocalFrame.turns(xyz, []);
const anchor = (xyz: Pt) => ({ part: null, offset: { x: xyz[0], y: xyz[1], z: xyz[2] } });
const floorDiv = (n: number, d: number): number => (n - (n % d)) / d;
const ceilSteps = (span: number, spacing: number): number => {
  if (span <= spacing) return 1;
  const q = span / spacing;
  if (!(q <= 0xffff_ffff)) return q;
  const base = q - (q % 1);
  const estimate = q > base ? base + 1 : base;
  return estimate > 1 && (estimate - 1) * spacing >= span
    ? estimate - 1
    : estimate * spacing < span ? estimate + 1 : estimate;
};

const q = (d: D): DE => AutoMovieArchetypeMeasure.quantity<D>(d);
const dProd = (a: DE, b: DE): IAutoMovieModelDeclaration.IArithmetic<D> => AutoMovieArchetypeMeasure.product<D>([a, b]);
const dSum = (a: DE, b: DE): IAutoMovieModelDeclaration.IArithmetic<D> => AutoMovieArchetypeMeasure.sum<D>([a, b]);
const dDiff = (a: DE, b: DE): IAutoMovieModelDeclaration.IArithmetic<D> => AutoMovieArchetypeMeasure.difference<D>(a, b);
const dMean = (a: D, b: D): IAutoMovieModelDeclaration.IArithmetic<D> => dProd(0.5, dSum(q(a), q(b)));

function referShip(form: IShipForm): Readonly<Partial<Record<D, number>>> {
  return {
    ...HULL_REF,
    ...HELM_REF[form.helm],
    ...(form.oars ? OARS_REF : {}),
    ...(form.sails ? SAILS_REF : {}),
  };
}

function buildLaws(form: IShipForm, weighed: boolean, stated: Readonly<Partial<Record<D, E>>>): Partial<Record<D, Law>> {
  const line = LINES[form.lines];
  const quarter = dMean("stemWidth", "quarterBeam");
  const ends = dProd(
    dProd(0.25, dDiff(q("length"), q("straight"))),
    dSum(dSum(dMean("stemWidth", "runWidth"), q("stemWidth")), dProd(2, quarter)),
  );
  const asked: IAutoMovieModelDeclaration.IArithmetic<D> = {
    operator: "/",
    left: q("mass"),
    right: dProd(q("water"), q("draft")),
  };
  const all: Partial<Record<D, Law>> = {
    straight: dProd(AutoMovieArchetypeMeasure.ratio<never>(2, 3), q("length")),
    waterline: dProd(0.87, q("beam")),
    stemWidth: dProd(0.035, q("beam")),
    sternWidth: dProd(line.sternWidth, q("beam")),
    quarterBeam: dProd(line.quarterBeam, q("beam")),
    runWidth: dProd(line.runWidth, q("beam")),
    helmAt: dProd(form.helm === "house" ? 0.16 : -0.322, q("length")),
    rudderLength: dProd(0.035, q("length")),
    ...(weighed
      ? {
          keelWidth: dDiff(
            dProd(2, dDiff({ operator: "/", left: dDiff(asked, ends), right: dProd(0.5, q("straight")) }, quarter)),
            q("waterline"),
          ),
        }
      : {
          keelWidth: dProd(line.keelWidth, q("beam")),
          mass: dProd(
            dProd(q("water"), q("draft")),
            dSum(ends, dProd(dProd(0.5, q("straight")), dSum(quarter, dMean("keelWidth", "waterline")))),
          ),
        }),
    ...(form.oars ? { benchFirst: dProd(0.11, q("length")), benchPitch: dProd(0.1, q("length")) } : {}),
    ...(form.sails ? { yardLength: dProd(0.95, q("beam")) } : {}),
    ...(form.helm === "house" ? { houseWidth: dProd(0.49, q("beam")), houseLength: dProd(0.23, q("length")) } : {}),
  };
  const laws: Partial<Record<D, Law>> = {};
  for (const [key, law] of Object.entries(all) as [D, Law][]) {
    if (key === "keelWidth" || stated[key] === undefined) laws[key] = law;
  }
  return laws;
}

function buildConstraints(form: IShipForm, benches: number, build: IShipBuild): Row[] {
  const ship: Row[] = [
    AutoMovieArchetypeDraw.constraint<D>({ terms: { keelWidth: 1, stemWidth: -1 }, minimum: 0, reason: "The mass is no less than a hull of this draft and form displaces." }),
    AutoMovieArchetypeDraw.constraint<D>({ terms: { waterline: 1, keelWidth: -1 }, minimum: 0, reason: "The mass is no more than a hull of this draft and form displaces." }),
    AutoMovieArchetypeDraw.constraint<D>({ terms: { length: 1, straight: -1 }, minimum: 0, open: "minimum", reason: "The deck narrows toward both ends." }),
    AutoMovieArchetypeDraw.constraint<D>({ terms: { straight: 0.5, gate: -0.5, postSpacing: -0.5 }, minimum: 0, reason: "A rail runs on either side of the boarding gap." }),
    AutoMovieArchetypeDraw.constraint<D>({ terms: { length: 0.5, helmAt: 1 }, minimum: 0.5 * build.stand.depth, reason: "The helmsman stands on the deck." }),
  ];
  const steered: Row[] = [
    AutoMovieArchetypeDraw.constraint<D>({ terms: { helmAhead: 1, pedestalDepth: -0.5 }, minimum: 0.4, reason: "The helmsman stands behind the wheel." }),
    AutoMovieArchetypeDraw.constraint<D>({ terms: { length: 0.5, helmAt: -1, helmAhead: -1, pedestalDepth: -0.5 }, minimum: 0, reason: "The pedestal stands on the deck." }),
  ];
  const helm: Row[] = form.helm === "oar"
    ? [
        AutoMovieArchetypeDraw.constraint<D>({ terms: { straight: 0.5, helmAt: 1, helmAhead: 1 }, minimum: 0, reason: "The steering oar hangs where the sides run straight." }),
        AutoMovieArchetypeDraw.constraint<D>({ terms: { beam: 1, tiller: -1, walkway: -0.5 }, minimum: 0, reason: "The tiller ends on the deck." }),
        AutoMovieArchetypeDraw.constraint<D>({ terms: { tiller: 1, gripLength: -0.5 }, minimum: 0.5, reason: "The helmsman stands inboard of the rail." }),
      ]
    : form.helm === "wheel"
      ? steered
      : [
          ...steered,
          AutoMovieArchetypeDraw.constraint<D>({ terms: { beam: 0.5, walkway: -1, railRadius: -2, houseWidth: -0.5 }, minimum: 0, reason: "The passage runs between the house and the rail." }),
          AutoMovieArchetypeDraw.constraint<D>({ terms: { houseLength: 0.5, helmAhead: -1, pedestalDepth: -0.5, houseWall: -1 }, minimum: 0, open: "minimum", reason: "The pedestal stands behind the house's front." }),
          AutoMovieArchetypeDraw.constraint<D>({ terms: { houseWidth: 1, houseWall: -2 }, minimum: 0.9, reason: "The helmsman stands between the house's sides." }),
          AutoMovieArchetypeDraw.constraint<D>({ terms: { houseHeight: 1, houseSill: -1 }, minimum: 0, open: "minimum", reason: "The house has a window over its front." }),
          AutoMovieArchetypeDraw.constraint<D>({ terms: { houseWall: 1, housePane: -1 }, minimum: 0, reason: "The pane stands in its wall." }),
          AutoMovieArchetypeDraw.constraint<D>({ terms: { length: 0.5, helmAt: -1, houseLength: -0.5 }, minimum: 0, reason: "The house stands on the deck." }),
        ];
  const beyond = { function: "floor" as const, of: AutoMovieArchetypeMeasure.product<never>([0.5, AutoMovieArchetypeMeasure.difference<never>(benches, 1)]) };
  const rowed: Row[] = form.oars
    ? [
        AutoMovieArchetypeDraw.constraint<D>({ terms: { beam: 1, railRadius: -2, oarInboard: -2, gripLength: 1, benchWidth: -1, walkway: -1 }, minimum: 0, reason: "The passage runs between the benches of both sides." }),
        AutoMovieArchetypeDraw.constraint<D>({ terms: { beam: 0.5 * (1 - build.aftDeck.width), railRadius: -1, oarInboard: -1, gripLength: 0.5, benchWidth: -0.5 }, minimum: 0, reason: "The aft work area lies between the benches of both sides." }),
        AutoMovieArchetypeDraw.constraint<D>({ terms: { benchFirst: 1, benchDepth: -0.5, lockAft: -1, gate: -0.5 }, minimum: 0, reason: "The benches stand clear of the boarding gap." }),
        AutoMovieArchetypeDraw.constraint<D>({ terms: { benchPitch: 1, benchDepth: -1, lockAft: -1 }, minimum: 0.3, reason: "A rower's legs and oar fit before the next bench." }),
        AutoMovieArchetypeDraw.constraint<D>({ terms: { straight: 0.5, benchFirst: -1, benchPitch: AutoMovieArchetypeMeasure.product<never>([-1, beyond]), benchDepth: -0.5, lockAft: -1 }, minimum: 0, reason: "Every oar's lock stands where the sides run straight." }),
        AutoMovieArchetypeDraw.constraint<D>({ terms: { benchHeight: 1, benchBoard: -1 }, minimum: 0, open: "minimum", reason: "The benches stand over the deck." }),
        AutoMovieArchetypeDraw.constraint<D>({ terms: { oarLength: 1, oarInboard: -1, bladeLength: -1, freeboard: -1, lock: -1 }, minimum: 0, reason: "The blade reaches the water from its lock." }),
        AutoMovieArchetypeDraw.constraint<D>({ terms: { oarInboard: 1, gripLength: -1 }, minimum: 0, open: "minimum", reason: "The handle ends inboard of the lock." }),
      ]
    : [];
  const rigged: Row[] = form.sails
    ? [
        form.oars
          ? AutoMovieArchetypeDraw.constraint<D>({ terms: { walkway: 0.5, mastRadius: -1 }, minimum: 0.3, reason: "The crew passes the masts between the benches." })
          : AutoMovieArchetypeDraw.constraint<D>({ terms: { beam: 0.5, walkway: -1, railRadius: -2, mastRadius: -1 }, minimum: 0, reason: "The passage runs between the masts and the rail." }),
        AutoMovieArchetypeDraw.constraint<D>({ terms: { sailFoot: 1, railHeight: -1, railRadius: -1 }, minimum: 0, reason: "The lowest sails hang over the rail." }),
      ]
    : [];
  return [...ship, ...helm, ...rowed, ...rigged];
}

function buildOption(form: IShipForm, stated: Readonly<Partial<Record<D, E>>>): IAutoMovieModelOption<D> {
  const positive = (key: D): IAutoMovieModelLimit<D> =>
    AutoMovieArchetypeDraw.limitPositive<D>(SCENIC_SHIP_UNITS[key], `The ship has a ${key}.`);
  const laws = buildLaws(form, stated.mass !== undefined, stated);
  const limits: Partial<Record<D, IAutoMovieModelLimit<D>>> = Object.fromEntries(CHIEF.map((key) => [key, positive(key)]));
  const fixed: Partial<Record<D, number>> = {};
  for (const [key, value] of Object.entries(referShip(form)) as [D, number][]) {
    limits[key] = key === "sailBelly"
      ? AutoMovieArchetypeDraw.limitRange<D>("m", 0, null, "The wind fills a sail ahead of its yard.")
      : positive(key);
    if (stated[key] === undefined) fixed[key] = value;
  }
  if (stated.mass !== undefined) limits.mass = positive("mass");
  for (const key of Object.keys(laws) as D[]) {
    if (key !== "keelWidth" && stated[key] !== undefined) {
      limits[key] = key === "helmAt"
        ? AutoMovieArchetypeDraw.limitRange<D>("m", null, null, "The helm stands anywhere along the ship.")
        : positive(key);
    }
  }
  return { limits, fixed, laws };
}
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

  const stated: Partial<Record<D, E>> = {};
  for (const key of Object.keys(SCENIC_SHIP_UNITS) as D[]) {
    if (key === "keelWidth") continue;
    const value = params[key];
    if (value !== undefined) stated[key] = value;
  }

  const bindings: Record<string, E> = { ...stated };
  for (const key of CHIEF) {
    if (bindings[key] === undefined) bindings[key] = kindDefaults[key as keyof typeof kindDefaults];
  }

  const draw = AutoMovieArchetypeDraw.draw<D>({
    family: "scenic ship",
    units: SCENIC_SHIP_UNITS,
    constraints: buildConstraints(form, benches, build),
    choices: {
      kind: AutoMovieArchetypeDraw.choice<D>({
        value: kind,
        options: {
          oared: buildOption(SCENIC_SHIP_FORMS.oared, stated),
          squareSail: buildOption(SCENIC_SHIP_FORMS.squareSail, stated),
          wheelhouse: buildOption(SCENIC_SHIP_FORMS.wheelhouse, stated),
          ...(kind === "own" ? { own: buildOption(form, stated) } : {}),
        },
      }),
    },
    unseeded: "midpoint",
  });

  const s = (name: D): E => AutoMovieArchetypeMeasure.quantity<D>(name);
  const length = s("length");
  const beam = s("beam");
  const draft = s("draft");
  const freeboard = s("freeboard");
  const straight = s("straight");
  const sternWidth = s("sternWidth");
  const stemWidth = s("stemWidth");
  const waterline = s("waterline");
  const quarterBeam = s("quarterBeam");
  const runWidth = s("runWidth");
  const keelWidth = s("keelWidth");
  const helmAt = s("helmAt");
  const rudderLength = s("rudderLength");
  const walkway = s("walkway");
  const gate = s("gate");
  const railHeight = s("railHeight");
  const railRadius = s("railRadius");
  const helmAhead = s("helmAhead");
  const helmHeight = s("helmHeight");
  const helmWheel = s("helmWheel");
  const wheelTurn = s("wheelTurn");
  const rudderTurn = s("rudderTurn");
  const pedestalWidth = s("pedestalWidth");
  const pedestalDepth = s("pedestalDepth");
  const rudderThickness = s("rudderThickness");
  const rudderStock = s("rudderStock");
  const tiller = s("tiller");
  const tillerDiameter = s("tillerDiameter");
  const gripLength = s("gripLength");
  const mastRadius = s("mastRadius");
  const yardRadius = s("yardRadius");
  const yardLength = s("yardLength");
  const sailFoot = s("sailFoot");
  const canvas = s("canvas");
  const sailBelly = s("sailBelly");
  const houseWidth = s("houseWidth");
  const houseLength = s("houseLength");
  const houseHeight = s("houseHeight");
  const houseSill = s("houseSill");
  const houseWall = s("houseWall");
  const housePane = s("housePane");
  const houseRoof = s("houseRoof");
  const totalKg = s("mass");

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
  const relations: NonNullable<IAutoMoviePartAssembly["relations"]>[number][] = [
    { type: "apart", things: ["rudder-blade", "rudder-stock"], from: ["hull-bottom", "hull-topsides"] },
    { type: "apart", things: ["rail-starboard"], from: ["rail-port-aft", "rail-port-fore"] },
  ];
  const fits: { parts: string[]; depth: E }[] = [];

  const ensureFrame = (owner: string) => {
    if (frames[owner] === undefined) frames[owner] = {};
    if (frameSites[owner] === undefined) frameSites[owner] = {};
  };
  const addNamedLeaf = (
    owner: string,
    id: string,
    shape: IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.Shape, string>,
    matter: AutoMovieArchetypeMatter.Matter,
    frame = idFrame(),
  ): void => {
    ensureFrame(owner);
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
  addNamedLeaf("body", "hull-bottom", { type: "loft", outer: stations.map(([z, b, w]) => ring(z, neg(draft), b, 0, w)) }, hullMat(colors.bottom));
  addNamedLeaf("body", "hull-topsides", { type: "loft", outer: stations.map(([z, , w, d]) => ring(z, 0, w, freeboard, d)) }, hullMat(colors.hull));

  const edge = (w: E): E => diff(half(w), railRadius);
  const railY = sum(freeboard, railHeight);
  const railPath = (id: string, sign: 1 | -1, pts: readonly (readonly [E, E])[]) =>
    addNamedLeaf("body", id, { type: "path", radius: railRadius, points: pts.map(([x, z]) => ({ x: prod(sign, x), y: railY, z })) }, hullMat(colors.rail));
  const ends = {
    stern: [edge(sternWidth), sternZ] as const,
    aft: [edge(beam), prod(-0.5, straight)] as const,
    gateAft: [edge(beam), prod(-0.5, gate)] as const,
    gateFore: [edge(beam), half(gate)] as const,
    fore: [edge(beam), half(straight)] as const,
    stem: [edge(stemWidth), stemZ] as const,
  };
  railPath("rail-starboard", -1, [ends.stern, ends.aft, ends.fore, ends.stem]);
  railPath("rail-port-aft", 1, [ends.stern, ends.aft, ends.gateAft]);
  railPath("rail-port-fore", 1, [ends.gateFore, ends.fore, ends.stem]);
  addNamedLeaf("body", "rail-stern", { type: "strut", from: anchor([neg(edge(sternWidth)), railY, sternZ]), to: anchor([edge(sternWidth), railY, sternZ]), radius: railRadius }, hullMat(colors.rail));

  const railPostIds: string[] = ["rail-starboard", "rail-port-aft", "rail-port-fore", "rail-stern"];
  const addPost = (id: string, sign: 1 | -1, x: E, z: E) => {
    addNamedLeaf("body", id, { type: "strut", from: anchor([prod(sign, x), freeboard, z]), to: anchor([prod(sign, x), railY, z]), radius: railRadius }, hullMat(colors.rail));
    railPostIds.push(id);
  };
  addPost("post-starboard-stern", -1, edge(sternWidth), sternZ);
  addPost("post-starboard-stem", -1, edge(stemWidth), stemZ);
  addPost("post-port-aft-stern", 1, edge(sternWidth), sternZ);
  addPost("post-port-fore-stem", 1, edge(stemWidth), stemZ);

  const groups: IAutoMoviePartAssembly.IGroup[] = [];
  const boundPosts = [params.straight ?? params.length, params.gate, params.postSpacing]
    .some((value) => value !== undefined && typeof value !== "number");
  if (!form.oars && boundPosts) {
    // The enclosing draw decides the span and the number of intervals.
    const span = (id: string, sign: 1 | -1, start: E, run: E): void => {
      const mount = `m-${id}`;
      frames.body![mount] = AutoMovieArchetypeLocalFrame.port(
        idFrame([prod(sign, edge(beam)), freeboard, start]), "support",
      );
      const post = AutoMovieArchetypePart.leaf({
        element: {
          ...hullMat(colors.rail),
          shape: { type: "strut", from: anchor([0, 0, 0]), to: anchor([0, railHeight, 0]), radius: railRadius },
        },
        ports: { origin: AutoMovieArchetypeLocalFrame.port(idFrame(), "base") },
        ...(drawings?.[id] === undefined ? {} : { drawing: drawings[id] }),
      });
      uses[id] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.assemble({
        base: "start",
        uses: {
          start: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
            origin: AutoMovieArchetypeLocalFrame.port(idFrame(), "base"),
          })),
          post: AutoMovieArchetypePart.course(AutoMovieArchetypePart.use(post), {
            shape: { type: "line", along: "z", align: "min", length: run, space: "between" },
            spacing: { most: s("postSpacing") },
            least: 2,
          }),
        },
        joins: {},
        ports: { origin: AutoMovieArchetypePart.ref("start", "origin") },
      }));
      joins[id] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", mount), AutoMovieArchetypePart.ref(id, "origin"));
      railPostIds.push(id);
    };
    const sideRun = half(diff(straight, gate));
    span("post-starboard", -1, neg(half(straight)), straight);
    span("post-port-aft", 1, neg(half(straight)), sideRun);
    span("post-port-fore", 1, half(gate), sideRun);
  } else if (!form.oars) {
    const lenNum = typeof params.length === "number" ? params.length : kindDefaults.length;
    const straightNum = typeof params.straight === "number" ? params.straight : (2 / 3) * lenNum;
    const gateNum = typeof params.gate === "number" ? params.gate : (HULL_REF.gate ?? 1.4);
    const spacingNum = typeof params.postSpacing === "number" ? params.postSpacing : (HULL_REF.postSpacing ?? 1.5);
    const spans: { prefix: string; sign: 1 | -1; fromZ: number; toZ: number; steps: number }[] = [];
    const addSpan = (prefix: string, sign: 1 | -1, fromZ: number, toZ: number) => {
      // The draw reports invalid spacing. The terminal post also needs a copy key.
      if (!(spacingNum > 0 && spacingNum < Infinity)) return;
      const span = toZ - fromZ;
      const steps = ceilSteps(span, spacingNum);
      spans.push({ prefix, sign, fromZ, toZ, steps });
    };
    addSpan("post-starboard", -1, -0.5 * straightNum, 0.5 * straightNum);
    addSpan("post-port-aft", 1, -0.5 * straightNum, -0.5 * gateNum);
    addSpan("post-port-fore", 1, 0.5 * gateNum, 0.5 * straightNum);
    // The three rows share a single list of fitted parts and a single use map.
    const usedSlots = Object.keys(uses).length + Object.keys(frames).length;
    const occupied = railPostIds.length > usedSlots ? railPostIds.length : usedSlots;
    const available = 0xffff_ffff - occupied;
    const postCount = spans.reduce((total, row) => total + row.steps + 1, 0);
    const oversizedSpan = spans.some(({ steps }) => !(steps >= 1 && steps < 0xffff_ffff));
    if (!oversizedSpan && postCount > available)
      groups.push({
        count: { name: "railPosts", value: postCount, least: 1, most: available, reason: "The three rails share one list of fitted parts." },
        index: "post",
      });
    for (const { prefix, sign, fromZ, toZ, steps } of spans) {
      if (!(steps >= 1 && steps < 0xffff_ffff)) {
        groups.push({
          count: { name: prefix, value: steps, least: 1, most: 0xffff_fffe, reason: "The rail includes both end posts." },
          index: "post",
        });
        continue;
      }
      if (oversizedSpan || postCount > available) continue;
      const spanExpr: E = diff(toZ, fromZ);
      for (let k = 0; k <= steps; k++) {
        addPost(`${prefix}-${k}`, sign, edge(beam), sum(fromZ, prod(spanExpr, ratio(k, steps))));
      }
    }
  }
  fits.push({ parts: railPostIds, depth: railRadius });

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
    addNamedLeaf("body", "wheelhouse-roof", { type: "box", width: houseWidth, height: houseRoof, depth: houseLength }, hullMat(colors.house), idFrame([0, sum(roof, half(houseRoof)), helmAt]));
    addNamedLeaf("body", "wheelhouse-front", { type: "box", width: houseWidth, height: houseSill, depth: houseWall }, hullMat(colors.house), idFrame([0, sum(freeboard, half(houseSill)), sum(front, half(houseWall))]));
    addNamedLeaf("body", "wheelhouse-window", { type: "box", width: diff(houseWidth, prod(2, houseWall)), height: opening, depth: housePane }, glassM, idFrame([0, sum(sill, half(opening)), diff(fore, half(houseWall))]));
    for (const [side, sign] of [["port", 1], ["starboard", -1]] as const) {
      const x = prod(sign, diff(hw, half(houseWall)));
      addNamedLeaf("body", `wheelhouse-side-${side}`, { type: "box", width: houseWall, height: houseSill, depth: diff(houseLength, houseWall) }, hullMat(colors.house), idFrame([x, sum(freeboard, half(houseSill)), diff(helmAt, half(houseWall))]));
      addNamedLeaf("body", `wheelhouse-pillar-${side}-aft`, { type: "box", width: houseWall, height: opening, depth: houseWall }, hullMat(colors.house), idFrame([x, sum(sill, half(opening)), sum(aft, half(houseWall))]));
      addNamedLeaf("body", `wheelhouse-pillar-${side}-fore`, { type: "box", width: houseWall, height: opening, depth: houseWall }, hullMat(colors.house), idFrame([x, sum(sill, half(opening)), diff(fore, half(houseWall))]));
    }
  }
  // Optional square sails on masts.
  if (form.sails) {
    const rig = params.masts ?? build.masts.map(({ at, height, yards }) => ({ at: prod(at, length), height: prod(height, beam), yards }));
    const { top: topShare, taper: taperShare, span: spanShare, over, strap } = build.sails;
    // Each yard publishes three sites. A yielding sail needs three pins in addition to the yard join.
    const siteBudget = floorDiv(0xffff_ffff - Object.keys(pubSites).length, 3);
    const joinBudget = floorDiv(0xffff_ffff - Object.keys(joins).length - rig.length, params.sheet === undefined ? 2 : 4);
    const most = siteBudget < joinBudget ? siteBudget : joinBudget;
    const yards = rig.reduce((n, m) =>
      Number.isInteger(m.yards) && m.yards >= 0 && m.yards <= most ? n + m.yards : n, 0);
    if (yards > most)
      groups.push({
        count: { name: "yards", value: yards, least: 0, most, reason: "All masts share the ship's joins and sites." },
        index: "yard",
      });
    rig.forEach((m, mi) => {
      addNamedLeaf("body", `mast-${mi}`, { type: "strut", from: anchor([0, freeboard, m.at]), to: anchor([0, sum(freeboard, m.height), m.at]), radius: mastRadius }, spruceM(colors.spars));
      if (!Number.isInteger(m.yards) || m.yards < 0 || m.yards > most) {
        groups.push({
          count: { name: `masts.${mi}.yards`, value: m.yards, least: 0, most, reason: "A mast carries a whole number of yards." },
          index: "yard",
        });
        return;
      }
      if (yards > most || m.yards === 0) return;
      const step = ratio(diff(prod(topShare, m.height), sailFoot), m.yards);
      const mz = sum(m.at, mastRadius, yardRadius);
      for (let yi = 0; yi < m.yards; yi++) {
        const share = AutoMovieArchetypeMeasure.power(
          AutoMovieArchetypeMeasure.difference(1, taperShare),
          yi,
        );
        const wide = prod(share, yardLength);
        const yardY = sum(freeboard, sailFoot, prod(yi + 1, step));
        const headY = diff(yardY, yardRadius);
        const width = prod(spanShare, wide);
        const drop = diff(step, yi === 0 ? yardRadius : sum(prod(2, yardRadius), over));
        const hW = half(width);
        const id = `${mi}-${yi}`;
        addNamedLeaf("body", `yard-${id}`, { type: "strut", from: anchor([neg(half(wide)), yardY, mz]), to: anchor([half(wide), yardY, mz]), radius: yardRadius }, spruceM(colors.spars));
        const backZ = diff(mz, half(canvas));
        const footY = sum(diff(headY, drop), 0.5 * strap);
        const cornerX = diff(hW, 0.5 * strap);
        if (params.sheet !== undefined) {
          const sail = "sail-" + id;
          const ports: Record<string, IAutoMoviePartPort> = {};
          const pin = (name: string, x: E, y: E, localY: E): void => {
            const key = name + "-" + id;
            frames.body![key] = AutoMovieArchetypeLocalFrame.port(idFrame([x, y, backZ]), "support");
            ports[name] = AutoMovieArchetypeLocalFrame.port(idFrame([x, localY, neg(half(canvas))]), "base");
            joins[key] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", key), AutoMovieArchetypePart.ref(sail, name));
          };
          const offset = diff(half(drop), 0.5 * strap);
          pin("head", 0, diff(headY, 0.5 * strap), offset);
          pin("clewPort", cornerX, footY, neg(offset));
          pin("clewStarboard", neg(cornerX), footY, neg(offset));
          uses[sail] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
            element: { ...sailM, shape: { type: "box", width, height: drop, depth: canvas } },
            ports,
            yields: { ...params.sheet, type: "sheet", along: "y" },
            ...(drawings?.[sail] === undefined ? {} : { drawing: drawings[sail] }),
          }));
        } else {
          addNamedLeaf("body", `sail-${id}`, {
            type: "loft",
            outer: SAIL_CUTS.map(([down, filled]) => {
              const y = diff(headY, prod(down, drop));
              const midZ = sum(mz, prod(filled, sailBelly));
              const back = diff(midZ, half(canvas));
              const front = sum(midZ, half(canvas));
              return [{ x: neg(hW), y, z: back }, { x: neg(hW), y, z: front }, { x: hW, y, z: front }, { x: hW, y, z: back }];
            }),
          }, sailM);
        }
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

  // Optional rowing benches and articulated oars (sweep + dip + oarlock).
  if (form.oars) {
    const benchFirst = s("benchFirst");
    const benchPitch = s("benchPitch");
    const benchHeight = s("benchHeight");
    const benchWidth = s("benchWidth");
    const benchDepth = s("benchDepth");
    const benchBoard = s("benchBoard");
    const lock = s("lock");
    const lockAft = s("lockAft");
    const oarLength = s("oarLength");
    const oarInboard = s("oarInboard");
    const loom = s("loom");
    const lockBar = s("lockBar");
    const lockShank = s("lockShank");
    const oarGripLen = s("gripLength");
    const oarGripD = s("gripDiameter");
    const bladeLength = s("bladeLength");
    const bladeWidth = s("bladeWidth");
    const bladeThickness = s("bladeThickness");
    const bladeClear = s("bladeClear");
    const oarSweep = s("oarSweep");
    const edgeX = diff(half(beam), railRadius);
    const seatX = diff(edgeX, diff(oarInboard, half(oarGripLen)));
    const topY = sum(freeboard, benchHeight);
    const pedestalH = diff(benchHeight, benchBoard);
    const outboard = diff(oarLength, oarInboard);
    const rootDist = diff(outboard, bladeLength);
    const bw2 = half(bladeWidth);
    const pivotY = sum(freeboard, lock);
    const rRoot = AutoMovieArchetypeMeasure.sqrt(sum(prod(rootDist, rootDist), prod(bw2, bw2)));
    const rTip = AutoMovieArchetypeMeasure.sqrt(sum(prod(outboard, outboard), prod(bw2, bw2)));
    const phiRoot = AutoMovieArchetypeMeasure.atan(ratio(bw2, rootDist));
    const phiTip = AutoMovieArchetypeMeasure.atan(ratio(bw2, outboard));
    const alpha = sum(AutoMovieArchetypeMeasure.asin(ratio(pivotY, rRoot)), phiRoot);
    const liftTravel = diff(sum(alpha, phiTip), AutoMovieArchetypeMeasure.asin(ratio(diff(pivotY, bladeClear), rTip)));
    const cosA = AutoMovieArchetypeMeasure.cos(alpha);
    const sinA = AutoMovieArchetypeMeasure.sin(alpha);
    const around = sum(half(loom), lockBar);
    const under = neg(around);
    const hornR = half(lockBar);
    const saddleIds: string[] = [];
    const oarIds: string[] = [];

    // Nine leaves and two articulated frames per side share the use map.
    const most = floorDiv(0xffff_ffff - Object.keys(uses).length - Object.keys(frames).length, 22);
    const wholeBenches = Number.isInteger(benches) && benches >= 0 && benches <= most;
    if (!wholeBenches)
      groups.push({
        count: { name: "benches", value: benches, least: 0, most, reason: "Rowers sit on whole benches." },
        index: "bench",
      });
    for (let bi = 0; wholeBenches && bi < benches; bi++) {
      const bz = sum(benchFirst, prod(bi, benchPitch));
      const frontZ = diff(bz, half(benchDepth));
      const lockZ = diff(frontZ, lockAft);
      for (const [side, sign] of [["port", 1], ["starboard", -1]] as const) {
        const sx = prod(sign, seatX);
        const px = prod(sign, edgeX);
        const pivot: Pt = [px, pivotY, lockZ];
        addNamedLeaf("body", `bench-${side}-${bi}`, { type: "box", width: benchWidth, height: benchBoard, depth: benchDepth }, oakM(colors.benches), idFrame([sx, diff(topY, half(benchBoard)), bz]));
        addNamedLeaf("body", `bench-support-${side}-${bi}`, { type: "box", width: prod(build.benchSupport.width, benchWidth), height: pedestalH, depth: prod(build.benchSupport.depth, benchDepth) }, oakM(colors.supports), idFrame([sx, sum(freeboard, half(pedestalH)), bz]));
        frameSites.body![`rower-${side}-${bi}`] = AutoMovieArchetypeContact.seat({ frame: AutoMovieArchetypeLocalFrame.facing([sx, topY, frontZ], [0, 1, 0], [-1, 0, 0]), width: benchWidth, depth: benchDepth });
        pubSites[`rower-${side}-${bi}`] = AutoMovieArchetypePart.ref("body", `rower-${side}-${bi}`);

        const sw = `oarSweep-${side}-${bi}`;
        const dip = `oarDip-${side}-${bi}`;
        const swFrame = AutoMovieArchetypeLocalFrame.facing(pivot, [0, -sign, 0], [0, 0, 1]);
        const dipFrame = AutoMovieArchetypeLocalFrame.facing(pivot, [0, 0, sign], [sign, 0, 0]);
        frames.body![`${sw}Pivot`] = AutoMovieArchetypeLocalFrame.port(swFrame, "support");
        frames[sw] = {
          root: AutoMovieArchetypeLocalFrame.port(swFrame, "base"),
          [`${dip}Pivot`]: AutoMovieArchetypeLocalFrame.port(dipFrame, "support"),
        };
        frames[dip] = { root: AutoMovieArchetypeLocalFrame.port(dipFrame, "base") };

        const lockShankId = `lock-${side}-shank-${bi}`;
        const lockSaddleId = `lock-${side}-saddle-${bi}`;
        const lockHorn0Id = `lock-${side}-horn-0-${bi}`;
        const lockHorn1Id = `lock-${side}-horn-1-${bi}`;
        addNamedLeaf(sw, lockShankId, { type: "strut", from: anchor([px, freeboard, lockZ]), to: anchor([px, sum(pivotY, under), lockZ]), radius: half(lockShank) }, steelM(colors.oarlock));
        addNamedLeaf(sw, lockSaddleId, { type: "strut", from: anchor([px, sum(pivotY, under), sum(lockZ, under)]), to: anchor([px, sum(pivotY, under), sum(lockZ, around)]), radius: hornR }, steelM(colors.oarlock));
        addNamedLeaf(sw, lockHorn0Id, { type: "strut", from: anchor([px, sum(pivotY, under), sum(lockZ, under)]), to: anchor([px, sum(pivotY, around), sum(lockZ, under)]), radius: hornR }, steelM(colors.oarlock));
        addNamedLeaf(sw, lockHorn1Id, { type: "strut", from: anchor([px, sum(pivotY, under), sum(lockZ, around)]), to: anchor([px, sum(pivotY, around), sum(lockZ, around)]), radius: hornR }, steelM(colors.oarlock));
        fits.push({ parts: [lockShankId, lockSaddleId, lockHorn0Id, lockHorn1Id], depth: hornR });
        saddleIds.push(lockSaddleId);

        const armPt = (dist: E): Pt => [sum(px, prod(sign, dist, cosA)), diff(pivotY, prod(dist, sinA)), lockZ];
        const gripStart = neg(oarInboard);
        const gripEnd = diff(oarGripLen, oarInboard);
        const oarId = `oar-${side}-${bi}`;
        const gripId = `grip-${side}-${bi}`;
        const bladeId = `blade-${side}-${bi}`;
        addNamedLeaf(dip, oarId, { type: "strut", from: anchor(armPt(gripEnd)), to: anchor(armPt(rootDist)), radius: half(loom) }, spruceM(colors.oar));
        addNamedLeaf(dip, gripId, { type: "strut", from: anchor(armPt(gripStart)), to: anchor(armPt(gripEnd)), radius: half(oarGripD) }, spruceM(colors.oar));
        const bladeCenter = armPt(diff(outboard, half(bladeLength)));
        const bladeFrame = AutoMovieArchetypeLocalFrame.turns(bladeCenter, [{ axis: "z", degrees: prod(-sign, alpha) }]);
        addNamedLeaf(dip, bladeId, { type: "box", width: bladeLength, height: bladeWidth, depth: bladeThickness }, spruceM(colors.blade), bladeFrame);
        oarIds.push(oarId);

        frameSites[dip] = {
          [`oar-${side}-${bi}`]: AutoMovieArchetypeContact.grip({
            frame: AutoMovieArchetypeLocalFrame.turns(armPt(diff(half(oarGripLen), oarInboard)), [{ axis: "z", degrees: prod(-sign, alpha) }]),
            length: oarGripLen,
            radius: half(oarGripD),
          }),
          [`oarTip-${side}-${bi}`]: AutoMovieArchetypeContact.pad({
            frame: AutoMovieArchetypeLocalFrame.turns(armPt(outboard), [{ axis: "z", degrees: prod(-sign, alpha) }]),
            width: bladeThickness,
            depth: bladeWidth,
          }),
        };
        pubSites[`oar-${side}-${bi}`] = AutoMovieArchetypePart.ref(dip, `oar-${side}-${bi}`);
        pubSites[`oarTip-${side}-${bi}`] = AutoMovieArchetypePart.ref(dip, `oarTip-${side}-${bi}`);
        joins[sw] = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", `${sw}Pivot`), AutoMovieArchetypePart.ref(sw, "root"), [neg(oarSweep), oarSweep], { home: 0 });
        joins[dip] = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref(sw, `${dip}Pivot`), AutoMovieArchetypePart.ref(dip, "root"), [0, liftTravel], { home: 0 });
        controls[sw] = { joint: sw };
        controls[dip] = { joint: dip };
      }
      pairs.push(
        [`rower-port-${bi}`, `rower-starboard-${bi}`],
        [`oarSweep-port-${bi}`, `oarSweep-starboard-${bi}`],
        [`oarDip-port-${bi}`, `oarDip-starboard-${bi}`],
        [`oar-port-${bi}`, `oar-starboard-${bi}`],
        [`oarTip-port-${bi}`, `oarTip-starboard-${bi}`],
      );
    }
    relations.push(
      { type: "apart", things: saddleIds, from: ["hull-topsides"] },
      { type: "apart", things: oarIds, from: ["rail-starboard", "rail-port-aft", "rail-port-fore"] },
    );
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
    addNamedLeaf("rudder", "rudder-blade", { type: "box", width: rudderThickness, height: bladeH, depth: rudderLength }, oakM(colors.helm), idFrame([stockX, bladeY, diff(z, half(rudderLength))]));
    addNamedLeaf("rudder", "rudder-stock", { type: "strut", from: anchor([stockX, neg(draft), z]), to: anchor([stockX, topY, z]), radius: rudderStock }, oakM(colors.helm));
    addNamedLeaf("rudder", "tiller-bar", { type: "strut", from: anchor([stockX, tillerY, z]), to: anchor([sum(stockX, diff(tiller, gripLength)), tillerY, z]), radius: half(tillerDiameter) }, oakM(colors.helm));
    addNamedLeaf("rudder", "tiller-grip", { type: "strut", from: anchor([sum(stockX, diff(tiller, gripLength)), tillerY, z]), to: anchor([sum(stockX, tiller), tillerY, z]), radius: half(tillerDiameter) }, oakM(colors.helm));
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
    addNamedLeaf("body", "helm-pedestal", { type: "box", width: pedestalWidth, height: tall, depth: pedestalDepth }, oakM(colors.helm), idFrame([0, sum(freeboard, half(tall)), pedZ]));
    addNamedLeaf("body", "helm-axle", { type: "tube", stations: [{ y: 0, outer: h.axle, inner: 0 }, { y: h.hubLength, outer: h.axle, inner: 0 }] }, steelM(), AutoMovieArchetypeLocalFrame.facing([0, axisY, faceZ], [0, 0, -1]));
    build.rudder.arms.forEach((depthShare, ai) => {
      addNamedLeaf("body", `rudder-arm-${ai}`, { type: "tube", stations: [{ y: 0, outer: build.rudder.arm, inner: 0 }, { y: build.rudder.gap, outer: build.rudder.arm, inner: 0 }] }, steelM(), AutoMovieArchetypeLocalFrame.facing([0, prod(-depthShare, draft), sternZ], [0, 0, -1]));
    });
    frameSites.body!.helm = AutoMovieArchetypeContact.pad({ frame: idFrame([0, freeboard, helmAt]), width: build.stand.width, depth: build.stand.depth });
    pubSites.helm = AutoMovieArchetypePart.ref("body", "helm");

    const wFrame = AutoMovieArchetypeLocalFrame.facing(wheelMid, [0, 0, -1], [1, 0, 0]);
    const nearW = AutoMovieArchetypeLocalFrame.facing([0, axisY, diff(wheelMid[2], 0.5 * h.width)], [0, 0, -1], [1, 0, 0]);
    frames.body!.helmWheelPivot = AutoMovieArchetypeLocalFrame.port(wFrame, "support");
    frames.helmWheel = { root: AutoMovieArchetypeLocalFrame.port(wFrame, "base") };
    addNamedLeaf("helmWheel", "helm-tyre", { type: "tube", stations: [{ y: 0, outer: wR, inner: rimO }, { y: h.width, outer: wR, inner: rimO }] }, oakM(colors.helm), nearW);
    addNamedLeaf("helmWheel", "helm-rim", { type: "tube", stations: [{ y: 0, outer: rimO, inner: rimI }, { y: h.width, outer: rimO, inner: rimI }] }, oakM(colors.helm), nearW);
    addNamedLeaf("helmWheel", "helm-hub", { type: "tube", stations: [{ y: 0, outer: h.hub, inner: h.axle }, { y: h.hubLength, outer: h.hub, inner: h.axle }] }, oakM(colors.helm), wFrame);
    const spokeId = "helm-spoke";
    frames.helmWheel![`m-${spokeId}`] = AutoMovieArchetypeLocalFrame.port(wFrame, "support");
    uses[spokeId] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.assemble({
      base: "hub",
      uses: {
        hub: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
          origin: AutoMovieArchetypeLocalFrame.port(idFrame(), "base"),
        })),
        spoke: AutoMovieArchetypePart.course(AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
          element: { ...oakM(colors.helm), shape: { type: "strut", from: anchor([h.hub, 0, 0]), to: anchor([rimI, 0, 0]), radius: h.spoke } },
          ports: { origin: AutoMovieArchetypeLocalFrame.port(idFrame(), "base") },
        })), { shape: { type: "circle" }, count: h.spokes, least: 3 }),
      },
      joins: {},
      ports: { origin: AutoMovieArchetypePart.ref("hub", "origin") },
    }));
    joins[spokeId] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("helmWheel", `m-${spokeId}`), AutoMovieArchetypePart.ref(spokeId, "origin"));
    frameSites.helmWheel = { helmRim: AutoMovieArchetypeContact.round({ frame: wFrame, radius: diff(wR, 0.5 * (h.tyre + h.rim)) }) };
    joins.helmWheel = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", "helmWheelPivot"), AutoMovieArchetypePart.ref("helmWheel", "root"), [neg(wheelTurn), wheelTurn], { home: 0 });
    controls.helmWheel = { joint: "helmWheel" };
    pubSites.helmRim = AutoMovieArchetypePart.ref("helmWheel", "helmRim");

    const rudFrame = AutoMovieArchetypeLocalFrame.facing([0, 0, stockZ], [0, -1, 0], [0, 0, -1]);
    frames.body!.rudderPivot = AutoMovieArchetypeLocalFrame.port(rudFrame, "support");
    frames.rudder = { root: AutoMovieArchetypeLocalFrame.port(rudFrame, "base"), rudderEdge: AutoMovieArchetypeLocalFrame.port(idFrame([0, prod(-0.5, draft), diff(stockZ, rudderLength)]), "both") };
    addNamedLeaf("rudder", "rudder-blade", { type: "box", width: rudderThickness, height: draft, depth: rudderLength }, oakM(colors.helm), idFrame([0, prod(-0.5, draft), diff(stockZ, half(rudderLength))]));
    addNamedLeaf("rudder", "rudder-stock", { type: "strut", from: anchor([0, neg(draft), stockZ]), to: anchor([0, half(freeboard), stockZ]), radius: rudderStock }, steelM());
    joins.rudder = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", "rudderPivot"), AutoMovieArchetypePart.ref("rudder", "root"), [neg(rudderTurn), rudderTurn], { home: 0, drive: "follower" });
    controls.rudder = { joint: "rudder" };
    pubPorts.rudderEdge = AutoMovieArchetypePart.ref("rudder", "rudderEdge");
    opposed.push("helmWheel", "rudder");
  }

  for (const [owner, ports] of Object.entries(frames)) {
    uses[owner] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(ports, frameSites[owner]));
  }

  const inner = AutoMovieArchetypePart.assemble({
    base: "body",
    uses,
    joins,
    ports: pubPorts,
    sites: pubSites,
    controls,
    fits,
    relations,
    ...(groups.length === 0 ? {} : { groups }),
    ...(form.helm === "oar" ? {} : { counts: { spokes: { count: build.helm.spokes, least: 3, reason: "Three spokes hold a rim round its hub." } } }),
    rig: {
      ...(form.helm === "oar"
        ? {}
        : {
            couplings: [{
              type: "table",
              id: "rudderStroke",
              leader: { of: "helmWheel" },
              follower: { of: "rudder" },
              rows: [
                { leader: neg(wheelTurn), follower: neg(rudderTurn) },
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

  return AutoMovieArchetypePart.assemble({
    base: "drawn",
    uses: { drawn: AutoMovieArchetypePart.use(inner, { draw, bindings }) },
    joins: {},
    ports: Object.fromEntries(Object.keys(pubPorts).map((k) => [k, AutoMovieArchetypePart.ref("drawn", k)])),
    sites: Object.fromEntries(Object.keys(pubSites).map((k) => [k, AutoMovieArchetypePart.ref("drawn", k)])),
    controls: Object.fromEntries(Object.keys(controls).map((k) => [k, AutoMovieArchetypePart.ref("drawn", k)])),
  });
}
