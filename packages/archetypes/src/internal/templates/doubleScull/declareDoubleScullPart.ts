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

export type DoubleScullStation = "bow" | "stroke";
export type DoubleScullSide = "Left" | "Right";
export type DoubleScullAffordance =
  | `${DoubleScullStation}${"Seat" | "Slide"}`
  | `${DoubleScullStation}${DoubleScullSide}${"Foot" | "Grip" | "Sweep" | "Dip" | "Feather" | "Tip"}`;

export type DoubleScullDimension =
  | "length" | "beam" | "oarLength" | "mass" | "hullMass" | "oarMass"
  | "rim" | "draft" | "wall" | "finDepth" | "finLength"
  | "bowAhead" | "strokeAstern" | "seatHeight" | "seatDepth" | "seatWidth" | "slideTravel"
  | "plateWidth" | "plateDepth" | "plateTilt" | "plateSpacing" | "heelAstern" | "heelDrop"
  | "span" | "workHeight" | "workStep" | "lockAstern" | "handleStep"
  | "oarInboard" | "loom" | "gripLength" | "gripDiameter"
  | "bladeLength" | "bladeWidth" | "bladeThickness"
  | "oarSweep" | "oarRaise" | "oarLower";

export type DoubleScullColored = "hull" | "deck" | "carbon" | "board";

export interface IDoubleScullQuarter {
  readonly along: number;
  readonly half: number;
  readonly keel: number;
}
export interface IDoubleScullPost {
  readonly half: number;
  readonly keel: number;
  readonly chine: number;
}
export interface IDoubleScullSection {
  readonly rim: number;
  readonly flat: number;
  readonly inner: number;
}
export interface IDoubleScullPlace {
  readonly seat: number;
  readonly railWide: number;
  readonly railHigh: number;
  readonly railsApart: number;
  readonly plate: number;
  readonly bar: number;
}
export interface IDoubleScullRigger {
  readonly under: number;
  readonly fore: number;
  readonly aft: number;
  readonly thick: number;
  readonly lock: number;
  readonly shank: number;
}
export interface IDoubleScullBuild {
  readonly cockpit: number;
  readonly aft: IDoubleScullQuarter;
  readonly fore: IDoubleScullQuarter;
  readonly post: IDoubleScullPost;
  readonly section: IDoubleScullSection;
  readonly fin: number;
  readonly place: IDoubleScullPlace;
  readonly rigger: IDoubleScullRigger;
}
export interface IDoubleScullPartInput
  extends Readonly<Partial<Record<DoubleScullDimension, IAutoMovieModelDeclaration.IBind<number, string>>>> {
  readonly build?: Readonly<Partial<IDoubleScullBuild>>;
  readonly colors?: Readonly<Partial<Record<DoubleScullColored, string>>>;
  readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
}

export const DOUBLE_SCULL_COLORS: Readonly<Record<DoubleScullColored, string>> = {
  hull: "#eeeae0",
  deck: "#a32725",
  carbon: "#282d34",
  board: "#d8d5cc",
};

export const DOUBLE_SCULL_BUILD: Readonly<IDoubleScullBuild> = {
  cockpit: 0.22,
  aft: { along: 0.37, half: 0.19, keel: 0.4 },
  fore: { along: 0.38, half: 0.28, keel: 0.4 },
  post: { half: 0.004, keel: 0.55, chine: 0.77 },
  section: { rim: 1.1, flat: 0.57, inner: 0.92 },
  fin: 0.002,
  place: {
    seat: 0.03,
    railWide: 0.023,
    railHigh: 0.035,
    railsApart: 0.21,
    plate: 0.024,
    bar: 0.02,
  },
  rigger: {
    under: 0.055,
    fore: 0.205,
    aft: 0.25,
    thick: 0.024,
    lock: 0.008,
    shank: 0.012,
  },
};

export const DOUBLE_SCULL_UNITS: Readonly<Record<DoubleScullDimension, AutoMovieModelUnit>> = {
  length: "m", beam: "m", oarLength: "m", mass: "kg", hullMass: "kg", oarMass: "kg",
  rim: "m", draft: "m", wall: "m", finDepth: "m", finLength: "m",
  bowAhead: "m", strokeAstern: "m", seatHeight: "m", seatDepth: "m", seatWidth: "m", slideTravel: "m",
  plateWidth: "m", plateDepth: "m", plateTilt: "degrees", plateSpacing: "m", heelAstern: "m", heelDrop: "m",
  span: "m", workHeight: "m", workStep: "m", lockAstern: "m", handleStep: "m",
  oarInboard: "m", loom: "m", gripLength: "m", gripDiameter: "m",
  bladeLength: "m", bladeWidth: "m", bladeThickness: "m",
  oarSweep: "degrees", oarRaise: "degrees", oarLower: "degrees",
};

const HULL_SOURCE: IAutoMovieModelSource = {
  type: "web",
  title: "Filippi F13",
  address: "https://www.filippiboats.com/eng/boats/competition/double-pair/f13",
};
const OARS_SOURCE: IAutoMovieModelSource = {
  type: "web",
  title: "Empacher adjustable racing sculls",
  address: "https://www.empacher.com/en/products/sculls-oars/racing-scull",
};
const RIG_SOURCE: IAutoMovieModelSource = {
  type: "web",
  title: "Filippi order form, sculling span and height",
  address: "https://www.filippiboats.com/application/files/1817/5247/9595/order_form_v25_r2.pdf",
};
const OARS_AND_RIG_SOURCE: IAutoMovieModelSource = {
  type: "several",
  sources: [OARS_SOURCE, RIG_SOURCE],
};

export const DOUBLE_SCULL_BANDS: Readonly<Partial<Record<DoubleScullDimension, IAutoMovieModelValue>>> = {
  length: AutoMovieArchetypeDraw.value("m", 9.4, HULL_SOURCE),
  beam: AutoMovieArchetypeDraw.value("m", 0.33, HULL_SOURCE),
  oarLength: AutoMovieArchetypeDraw.value("m", 2.9, OARS_AND_RIG_SOURCE),
  oarMass: AutoMovieArchetypeDraw.value("kg", 1.41, OARS_SOURCE),
};

export const DOUBLE_SCULL_REFERENCE: Readonly<Partial<Record<DoubleScullDimension, number>>> = {
  hullMass: 27, rim: 0.13, draft: 0.14, wall: 0.009, finDepth: 0.08, finLength: 0.13,
  bowAhead: 0.83, strokeAstern: 0.96, seatHeight: 0.16, seatDepth: 0.24, seatWidth: 0.29,
  slideTravel: 0.48, plateWidth: 0.11, plateDepth: 0.26, plateTilt: 37, plateSpacing: 0.134,
  heelAstern: 0.36, heelDrop: 0.18, span: 1.59, workHeight: 0.165, workStep: 0.015,
  lockAstern: 0.035, handleStep: 0.046, oarInboard: 0.88, loom: 0.038, gripLength: 0.115,
  gripDiameter: 0.034, bladeLength: 0.44, bladeWidth: 0.22, bladeThickness: 0.012,
  oarSweep: 60, oarRaise: 15, oarLower: 20,
};

const DEFAULTS: Readonly<Record<Exclude<DoubleScullDimension, "mass">, number>> = {
  length: 9.4,
  beam: 0.33,
  oarLength: 2.9,
  oarMass: 1.41,
  hullMass: 27,
  rim: 0.13,
  draft: 0.14,
  wall: 0.009,
  finDepth: 0.08,
  finLength: 0.13,
  bowAhead: 0.83,
  strokeAstern: 0.96,
  seatHeight: 0.16,
  seatDepth: 0.24,
  seatWidth: 0.29,
  slideTravel: 0.48,
  plateWidth: 0.11,
  plateDepth: 0.26,
  plateTilt: 37,
  plateSpacing: 0.134,
  heelAstern: 0.36,
  heelDrop: 0.18,
  span: 1.59,
  workHeight: 0.165,
  workStep: 0.015,
  lockAstern: 0.035,
  handleStep: 0.046,
  oarInboard: 0.88,
  loom: 0.038,
  gripLength: 0.115,
  gripDiameter: 0.034,
  bladeLength: 0.44,
  bladeWidth: 0.22,
  bladeThickness: 0.012,
  oarSweep: 60,
  oarRaise: 15,
  oarLower: 20,
};

const half = (v: E): E => AutoMovieArchetypeMeasure.product([0.5, v]);
const prod = (...vs: [E, E, ...E[]]): E => AutoMovieArchetypeMeasure.product(vs);
const sum = (...vs: [E, E, ...E[]]): E => AutoMovieArchetypeMeasure.sum(vs);
const diff = (a: E, b: E): E => AutoMovieArchetypeMeasure.difference(a, b);
const neg = (v: E): E => AutoMovieArchetypeMeasure.product([-1, v]);
const least = (a: E, b: E): E => AutoMovieArchetypeMeasure.least([a, b]);
const cos = (deg: E): E => AutoMovieArchetypeMeasure.cos(deg);
const sin = (deg: E): E => AutoMovieArchetypeMeasure.sin(deg);
const idFrame = (xyz: Pt = [0, 0, 0]) => AutoMovieArchetypeLocalFrame.turns(xyz, []);
const anchor = (xyz: Pt) => ({ part: null, offset: { x: xyz[0], y: xyz[1], z: xyz[2] } });
const zeroCheck = (v: E): E =>
  prod(
    diff(1, AutoMovieArchetypeMeasure.gt(v, 0)),
    diff(1, AutoMovieArchetypeMeasure.gt(neg(v), 0)),
  );
const taper = (at: E, [y0, x0]: readonly [E, E], [y1, x1]: readonly [E, E]): E =>
  sum(x0, prod(AutoMovieArchetypeMeasure.ratio(diff(at, y0), diff(y1, y0)), diff(x1, x0)));

type Section = readonly [z: E, half: E, chine: E, keel: E];

/** Declare a rigged racing double scull on its waterline with bow toward `+Z`. */
export function declareDoubleScullPart(params: IDoubleScullPartInput = {}): IAutoMoviePartAssembly {
  const { build, colors: colorPatch, drawings } = params;
  const colors: Readonly<Record<DoubleScullColored, string>> = { ...DOUBLE_SCULL_COLORS, ...colorPatch };
  const form: IDoubleScullBuild = { ...DOUBLE_SCULL_BUILD, ...build };
  const { cockpit, aft, fore, post, section, fin, place, rigger } = form;
  const s = (name: Exclude<DoubleScullDimension, "mass">): E => params[name] ?? DEFAULTS[name];

  const length = s("length");
  const beam = s("beam");
  const rim = s("rim");
  const draft = s("draft");
  const wall = s("wall");
  const finDepth = s("finDepth");
  const finLength = s("finLength");
  const bowAhead = s("bowAhead");
  const strokeAstern = s("strokeAstern");
  const seatHeight = s("seatHeight");
  const seatDepth = s("seatDepth");
  const seatWidth = s("seatWidth");
  const slideTravel = s("slideTravel");
  const plateWidth = s("plateWidth");
  const plateDepth = s("plateDepth");
  const plateTilt = s("plateTilt");
  const plateSpacing = s("plateSpacing");
  const heelAstern = s("heelAstern");
  const heelDrop = s("heelDrop");
  const span = s("span");
  const workHeight = s("workHeight");
  const workStep = s("workStep");
  const lockAstern = s("lockAstern");
  const handleStep = s("handleStep");
  const oarLength = s("oarLength");
  const oarInboard = s("oarInboard");
  const loom = s("loom");
  const gripLength = s("gripLength");
  const gripDiameter = s("gripDiameter");
  const bladeLength = s("bladeLength");
  const bladeWidth = s("bladeWidth");
  const bladeThickness = s("bladeThickness");
  const oarSweep = s("oarSweep");
  const oarRaise = s("oarRaise");
  const oarLower = s("oarLower");
  const hullMass = s("hullMass");
  const oarMass = s("oarMass");
  const scullsKg = prod(4, oarMass);
  const totalKg: E = params.mass ?? sum(hullMass, scullsKg);

  const hullM = { ...AutoMovieArchetypeMatter.shared("epoxyGlassFibre"), color: colors.hull, weight: { type: "allocated" as const } };
  const deckM = { ...AutoMovieArchetypeMatter.shared("epoxyGlassFibre"), color: colors.deck, weight: { type: "allocated" as const } };
  const carbonM = { ...AutoMovieArchetypeMatter.shared("epoxyGlassFibre"), color: colors.carbon, weight: { type: "allocated" as const } };
  const boardM = { ...AutoMovieArchetypeMatter.shared("epoxyGlassFibre"), color: colors.board, weight: { type: "allocated" as const } };
  const aluM = { ...AutoMovieArchetypeMatter.shared("aluminium"), color: colors.carbon, weight: { type: "allocated" as const } };
  const steelM = { ...AutoMovieArchetypeMatter.shared("steel"), color: colors.carbon, weight: { type: "allocated" as const } };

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
    joins[id] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref(owner, `m-${id}`),
      AutoMovieArchetypePart.ref(id, "origin"),
    );
  };

  // Lofted hull wall, aft/fore decks, and skeg fin.
  const bottom = neg(draft);
  const side = half(beam);
  const midSection = (way: -1 | 1): Section => [prod(way * cockpit, length), side, 0, bottom];
  const quarter = (way: -1 | 1, q: IDoubleScullQuarter): Section => [
    prod(way * q.along, length),
    prod(q.half, beam),
    0,
    prod(q.keel, bottom),
  ];
  const stem = (way: -1 | 1): Section => [
    prod(0.5 * way, length),
    post.half,
    prod(post.chine, rim),
    prod(post.keel, rim),
  ];
  const stern: readonly Section[] = [stem(-1), quarter(-1, aft), midSection(-1)];
  const bow: readonly Section[] = [midSection(1), quarter(1, fore), stem(1)];
  const deckShape = (ends: readonly Section[]): IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.Shape, string> => ({
    type: "loft",
    outer: ends.map(([z, hw]) => [
      { x: neg(hw), y: diff(rim, wall), z },
      { x: hw, y: diff(rim, wall), z },
      { x: hw, y: rim, z },
      { x: neg(hw), y: rim, z },
    ]),
  });
  const room = (height: E): E => {
    const chine = prod(section.inner, side);
    return least(
      taper(height, [wall, chine], [rim, prod(section.rim, chine)]),
      taper(height, [sum(bottom, wall), prod(section.flat, chine)], [wall, chine]),
    );
  };
  const hullLoop = (mult: number, yAdd: E) =>
    [...stern, ...bow].map(([z, hw, chine, keel]) => {
      const r = prod(mult, hw);
      const pts: readonly (readonly [E, E])[] = [
        [prod(section.rim, r), rim],
        [r, sum(chine, yAdd)],
        [prod(section.flat, r), sum(keel, yAdd)],
        [neg(prod(section.flat, r)), sum(keel, yAdd)],
        [neg(r), sum(chine, yAdd)],
        [neg(prod(section.rim, r)), rim],
      ];
      return pts.map(([px, py]) => ({ x: px, y: py, z }));
    });
  addLeaf("body", "shell", { type: "loft", closed: true, outer: hullLoop(1, 0), inner: hullLoop(section.inner, wall) }, hullM);
  addLeaf("body", "aftDeck", deckShape(stern), deckM);
  addLeaf("body", "foreDeck", deckShape(bow), deckM);
  addLeaf(
    "body",
    "fin",
    { type: "box", width: fin, height: finDepth, depth: finLength },
    carbonM,
    idFrame([0, diff(bottom, half(finDepth)), sum(prod(-cockpit, length), half(finLength))]),
  );

  // Stations: bow and stroke sliding seats, rails, boards, footplates, stays and articulated sculls.
  const railTop = diff(seatHeight, place.seat);
  const railUnder = diff(railTop, place.railHigh);
  const run = sum(slideTravel, seatDepth);
  const thickUp = prod(0.5 * place.plate, cos(plateTilt));
  const thickAside = prod(0.5 * place.plate, sin(plateTilt));
  const slopeUp = prod(half(plateDepth), cos(plateTilt));
  const slopeAside = prod(half(plateDepth), sin(plateTilt));
  const low = sum(seatHeight, workHeight);
  const outboard = diff(oarLength, oarInboard);
  const rootDist = diff(outboard, bladeLength);
  const pairs: (readonly [string, string])[] = [
    ["bowLeftFoot", "bowRightFoot"],
    ["strokeLeftFoot", "strokeRightFoot"],
  ];

  for (const [station, at] of [["bow", bowAhead], ["stroke", neg(strokeAstern)]] as const) {
    const hind = diff(at, half(seatDepth));
    const heel = diff(seatHeight, heelDrop);
    const heelAt = diff(at, heelAstern);
    const under = diff(railUnder, wall);
    for (const [railSide, share] of [["Left", -0.5], ["Right", 0.5]] as const) {
      addLeaf(
        "body",
        `${station}Rail${railSide}`,
        { type: "box", width: place.railWide, height: place.railHigh, depth: run },
        aluM,
        idFrame([prod(share, place.railsApart), sum(railUnder, half(place.railHigh)), sum(hind, half(run))]),
      );
    }
    addLeaf(
      "body",
      `${station}Board`,
      {
        type: "loft",
        outer: [hind, sum(hind, run)].map((z) => [
          { x: neg(room(under)), y: under, z },
          { x: room(under), y: under, z },
          { x: room(under), y: railUnder, z },
          { x: neg(room(under)), y: railUnder, z },
        ]),
      },
      boardM,
    );
    const barHeight = sum(heel, slopeAside, prod(-2, thickUp));
    const barAt = diff(diff(heelAt, slopeUp), prod(2, thickAside));
    addLeaf(
      "body",
      `${station}FootBar`,
      { type: "strut", from: anchor([neg(room(barHeight)), barHeight, barAt]), to: anchor([room(barHeight), barHeight, barAt]), radius: 0.5 * place.bar },
      carbonM,
    );

    const slideName = `${station}Slide`;
    const slideFrame = AutoMovieArchetypeLocalFrame.facing([0, railTop, at], [0, 0, 1], [1, 0, 0]);
    frames.body![`${slideName}Pivot`] = AutoMovieArchetypeLocalFrame.port(slideFrame, "support");
    frames[slideName] = { root: AutoMovieArchetypeLocalFrame.port(slideFrame, "base") };
    frameSites[slideName] = {
      [`${station}Seat`]: AutoMovieArchetypeContact.seat({
        frame: AutoMovieArchetypeLocalFrame.facing([0, seatHeight, hind], [0, 1, 0], [-1, 0, 0]),
        width: seatWidth,
        depth: seatDepth,
      }),
    };
    addLeaf(slideName, "seat", { type: "box", width: seatWidth, height: place.seat, depth: seatDepth }, carbonM, idFrame([0, diff(seatHeight, half(place.seat)), at]));
    joins[slideName] = AutoMovieArchetypePart.slide(
      AutoMovieArchetypePart.ref("body", `${slideName}Pivot`),
      AutoMovieArchetypePart.ref(slideName, "root"),
      [0, slideTravel],
      { home: 0 },
    );
    controls[slideName] = { joint: slideName };
    pubSites[`${station}Seat`] = AutoMovieArchetypePart.ref(slideName, `${station}Seat`);

    for (const [sideName, sign] of [["Left", -1], ["Right", 1]] as const) {
      const fx = prod(0.5 * sign, plateSpacing);
      addLeaf(
        "body",
        `${station}${sideName}Footplate`,
        { type: "box", width: plateWidth, height: place.plate, depth: plateDepth },
        carbonM,
        AutoMovieArchetypeLocalFrame.turns(
          [fx, diff(sum(heel, slopeAside), thickUp), diff(diff(heelAt, slopeUp), thickAside)],
          [{ axis: "x", degrees: plateTilt }],
        ),
      );
      frameSites.body![`${station}${sideName}Foot`] = AutoMovieArchetypeContact.pad({
        frame: AutoMovieArchetypeLocalFrame.turns(
          [fx, sum(heel, slopeAside), diff(heelAt, slopeUp)],
          [{ axis: "x", degrees: plateTilt }],
        ),
        width: plateDepth,
        depth: plateWidth,
      });
      pubSites[`${station}${sideName}Foot`] = AutoMovieArchetypePart.ref("body", `${station}${sideName}Foot`);

      const lockY: E = sign < 0 ? sum(low, workStep) : low;
      const pivot: Pt = [prod(0.5 * sign, span), lockY, diff(at, lockAstern)];
      for (const [stay, ahead] of [["ForeStay", rigger.fore], ["HindStay", -rigger.aft]] as const) {
        addLeaf(
          "body",
          `${station}${sideName}${stay}`,
          {
            type: "strut",
            from: anchor([prod(0.25 * sign * section.rim * (1 + section.inner), beam), rim, sum(at, ahead)]),
            to: anchor([pivot[0], diff(pivot[1], rigger.under), pivot[2]]),
            radius: 0.5 * rigger.thick,
          },
          aluM,
        );
      }

      // Articulated scull: sweep -> dip -> feather.
      const sweep = `${station}${sideName}Sweep`;
      const dip = `${station}${sideName}Dip`;
      const feather = `${station}${sideName}Feather`;
      const grip = `${station}${sideName}Grip`;
      const tip = `${station}${sideName}Tip`;
      const rest: E = sign > 0 ? 0 : AutoMovieArchetypeMeasure.quantity("scullRest");
      const down = prod(-sign, rest);
      const along = (d: E): Pt => [
        sum(pivot[0], prod(sign, d, cos(rest))),
        diff(pivot[1], prod(d, sin(rest))),
        pivot[2],
      ];
      const around = sum(half(loom), rigger.lock);
      const hornR = 0.5 * rigger.lock;
      const fork = (up: -1 | 1, foreWay: -1 | 1): Pt => [
        pivot[0],
        sum(pivot[1], prod(up, around)),
        sum(pivot[2], prod(foreWay, around)),
      ];

      const sweepFrame = AutoMovieArchetypeLocalFrame.facing(pivot, [0, -sign, 0], [0, 0, 1]);
      frames.body![`${sweep}Pivot`] = AutoMovieArchetypeLocalFrame.port(sweepFrame, "support");
      frames[sweep] = { root: AutoMovieArchetypeLocalFrame.port(sweepFrame, "base") };
      addLeaf(sweep, "shank", { type: "strut", from: anchor([pivot[0], diff(pivot[1], rigger.under), pivot[2]]), to: anchor([pivot[0], diff(pivot[1], around), pivot[2]]), radius: 0.5 * rigger.shank }, steelM);
      addLeaf(sweep, "saddle", { type: "strut", from: anchor(fork(-1, -1)), to: anchor(fork(-1, 1)), radius: hornR }, steelM);
      addLeaf(sweep, "aftHorn", { type: "strut", from: anchor(fork(-1, -1)), to: anchor(fork(1, -1)), radius: hornR }, steelM);
      addLeaf(sweep, "foreHorn", { type: "strut", from: anchor(fork(-1, 1)), to: anchor(fork(1, 1)), radius: hornR }, steelM);
      addLeaf(sweep, "keeper", { type: "strut", from: anchor(fork(1, -1)), to: anchor(fork(1, 1)), radius: hornR }, steelM);
      joins[sweep] = AutoMovieArchetypePart.hinge(
        AutoMovieArchetypePart.ref("body", `${sweep}Pivot`),
        AutoMovieArchetypePart.ref(sweep, "root"),
        [neg(oarSweep), oarSweep],
        { home: 0 },
      );
      controls[sweep] = { joint: sweep };

      const dipFrame = AutoMovieArchetypeLocalFrame.facing(pivot, [0, 0, sign], [sign, 0, 0]);
      frames[sweep]![`${dip}Pivot`] = AutoMovieArchetypeLocalFrame.port(dipFrame, "support");
      frames[dip] = { root: AutoMovieArchetypeLocalFrame.port(dipFrame, "base") };
      const loomLen = diff(sum(rootDist, oarInboard), gripLength);
      addLeaf(dip, "loom", { type: "tube", stations: [{ y: 0, outer: half(loom), inner: 0 }, { y: loomLen, outer: half(loom), inner: 0 }] }, carbonM, AutoMovieArchetypeLocalFrame.turns(along(diff(gripLength, oarInboard)), [{ axis: "z", degrees: down }]));
      addLeaf(dip, "handle", { type: "tube", stations: [{ y: 0, outer: half(gripDiameter), inner: 0 }, { y: gripLength, outer: half(gripDiameter), inner: 0 }] }, carbonM, AutoMovieArchetypeLocalFrame.turns(along(neg(oarInboard)), [{ axis: "z", degrees: down }]));
      frameSites[dip] = {
        [grip]: AutoMovieArchetypeContact.grip({
          frame: AutoMovieArchetypeLocalFrame.turns(along(diff(half(gripLength), oarInboard)), [{ axis: "z", degrees: down }]),
          length: gripLength,
          radius: half(gripDiameter),
        }),
      };
      pubSites[grip] = AutoMovieArchetypePart.ref(dip, grip);
      joins[dip] = AutoMovieArchetypePart.hinge(
        AutoMovieArchetypePart.ref(sweep, `${dip}Pivot`),
        AutoMovieArchetypePart.ref(dip, "root"),
        [neg(oarLower), oarRaise],
        { home: 0 },
      );
      controls[dip] = { joint: dip };

      const featherFrame = AutoMovieArchetypeLocalFrame.turns(pivot, [{ axis: "z", degrees: down }]);
      frames[dip]![`${feather}Pivot`] = AutoMovieArchetypeLocalFrame.port(featherFrame, "support");
      frames[feather] = { root: AutoMovieArchetypeLocalFrame.port(featherFrame, "base") };
      addLeaf(
        feather,
        "blade",
        { type: "box", width: bladeLength, height: bladeWidth, depth: bladeThickness },
        deckM,
        AutoMovieArchetypeLocalFrame.turns(along(diff(outboard, half(bladeLength))), [{ axis: "z", degrees: down }]),
      );
      frameSites[feather] = {
        [tip]: AutoMovieArchetypeContact.pad({
          frame: AutoMovieArchetypeLocalFrame.turns(along(outboard), [{ axis: "z", degrees: down }]),
          width: bladeThickness,
          depth: bladeWidth,
        }),
      };
      pubSites[tip] = AutoMovieArchetypePart.ref(feather, tip);
      joins[feather] = AutoMovieArchetypePart.hinge(
        AutoMovieArchetypePart.ref(dip, `${feather}Pivot`),
        AutoMovieArchetypePart.ref(feather, "root"),
        [0, 90],
      );
      controls[feather] = { joint: feather };
    }
    for (const suffix of ["Sweep", "Dip", "Feather", "Grip", "Tip"]) {
      pairs.push([`${station}Left${suffix}`, `${station}Right${suffix}`]);
    }
  }

  for (const [owner, ports] of Object.entries(frames)) {
    uses[owner] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(ports, frameSites[owner]));
  }

  const scullAssembly = AutoMovieArchetypePart.assemble({
    base: "body",
    uses,
    joins,
    ports: pubPorts,
    sites: pubSites,
    controls,
    rig: {
      symmetries: [
        AutoMovieArchetypeLocalFrame.mirrorSides({
          id: "sides",
          across: "x",
          pairs,
          enabled: prod(zeroCheck(workStep), zeroCheck(handleStep)),
        }),
      ],
    },
    totalKg,
  });

  // Note: uses.drawn is retained because IAutoMoviePartAssembly has no assembly-level `bindings` field.
  return AutoMovieArchetypePart.assemble({
    base: "drawn",
    uses: {
      drawn: AutoMovieArchetypePart.use(scullAssembly, {
        draw: AutoMovieArchetypeDraw.draw({
          family: "scullHandles",
          units: { crossingRise: "m", halfSpan: "m", scullRest: "degrees" },
          laws: {
            scullRest: { type: "inclination", rise: "crossingRise", run: "halfSpan" },
          },
        }),
        bindings: {
          crossingRise: diff(handleStep, workStep),
          halfSpan: half(span),
        },
      }),
    },
    joins: {},
    ports: Object.fromEntries(Object.keys(pubPorts).map((k) => [k, AutoMovieArchetypePart.ref("drawn", k)])),
    sites: Object.fromEntries(Object.keys(pubSites).map((k) => [k, AutoMovieArchetypePart.ref("drawn", k)])),
    controls: Object.fromEntries(Object.keys(controls).map((k) => [k, AutoMovieArchetypePart.ref("drawn", k)])),
    totalKg,
  });
}
