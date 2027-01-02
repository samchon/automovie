import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartLeaf, IAutoMoviePartPort } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeMatter } from "../../../../../primitives/physics/AutoMovieArchetypeMatter";
import type { AutoMovieArchetypeSpacecraft } from "../../../../../templates/vehicles/AutoMovieArchetypeSpacecraft";
import { SPACECRAFT_BANDS } from "../../vehicle-structures/SPACECRAFT_BANDS";
import { SPACECRAFT_COLORS } from "../../vehicle-structures/SPACECRAFT_COLORS";
import { SPACECRAFT_BUILD } from "../../vehicle-structures/SPACECRAFT_BUILD";

type E = IAutoMovieModelDeclaration.IExpression<string>;
type Pt = readonly [E, E, E];
type Dimension = AutoMovieArchetypeSpacecraft.DrawnDimension | "noseRun" | "taper" | "cheek" | "angle";

const sum = (...t: readonly E[]): E =>
  t.length === 0 ? 0 : t.length === 1 ? t[0]! : AutoMovieArchetypeMeasure.sum([t[0]!, t[1]!, ...t.slice(2)]);
const diff = (a: E, b: E): E => AutoMovieArchetypeMeasure.difference(a, b);
const prod = (...f: readonly E[]): E =>
  f.length === 0 ? 1 : f.length === 1 ? f[0]! : AutoMovieArchetypeMeasure.product([f[0]!, f[1]!, ...f.slice(2)]);
const half = (v: E): E => prod(0.5, v);
const neg = (v: E): E => prod(-1, v);
const idFrame = (xyz: Pt = [0, 0, 0]): IAutoMoviePartPort["frame"] => AutoMovieArchetypeLocalFrame.turns(xyz, []);

const SIDES = [["port", 1], ["starboard", -1]] as const;

/** Declare a fictional spacecraft with a hollow cabin, a rear hatch and a crew station. */
export function declareSpacecraftPart(
  params: AutoMovieArchetypeSpacecraft.IPartParams = {},
): IAutoMoviePartAssembly {
  const { walkway = true, engines = false, sizes: sizeMode, build: stated, colors, drawings, ...sizes } = params;
  const { walkwayLength, ...hull } = SPACECRAFT_BANDS;
  const build: AutoMovieArchetypeSpacecraft.IBuild = { ...SPACECRAFT_BUILD, ...stated };

  const bindings: Record<string, E> = {};
  for (const [k, v] of Object.entries(sizes)) {
    if (v !== undefined) bindings[k] = v;
  }
  const activeBands = { ...hull, ...(walkway ? { walkwayLength } : {}) };
  const specimenLimits = Object.fromEntries(
    Object.keys(activeBands).map((key) => [
      key,
      AutoMovieArchetypeDraw.limitRange("m", 0, null, `The specimen has a ${key}.`, { open: "minimum", required: true }),
    ]),
  );
  const draw = AutoMovieArchetypeDraw.draw<Dimension>({
    family: "spacecraft",
    units: {
      length: "m", width: "m", cabinHeight: "m", hatchWidth: "m", hatchHeight: "m",
      walkwayLength: "m", noseRun: "m", taper: "m", cheek: "m", angle: "degrees",
    },
    laws: {
      noseRun: AutoMovieArchetypeMeasure.product<Dimension>([build.nose.length, AutoMovieArchetypeMeasure.quantity("length")]),
      taper: AutoMovieArchetypeMeasure.product<Dimension>([0.5, AutoMovieArchetypeMeasure.difference(1, build.nose.width), AutoMovieArchetypeMeasure.quantity("width")]),
      cheek: { type: "distance", offsets: ["noseRun", "taper"] },
      angle: { type: "inclination", rise: "taper", run: "noseRun" },
    },
    choices: {
      sizes: AutoMovieArchetypeDraw.choice<Dimension, "published" | "specimen">({
        value: sizeMode ?? "published",
        options: {
          published: { bands: activeBands },
          specimen: { limits: specimenLimits },
        },
      }),
    },
    constraints: [
      AutoMovieArchetypeDraw.constraint<Dimension>({
        terms: { cabinHeight: 1, hatchHeight: -1 },
        minimum: 0,
        reason: "The hatch is no higher than the cabin.",
      }),
      AutoMovieArchetypeDraw.constraint<Dimension>({
        terms: { width: 1, hatchWidth: -1 },
        minimum: AutoMovieArchetypeMeasure.product<never>([2, build.skin]),
        reason: "The hatch lies between the side walls.",
      }),
    ],
    unseeded: "midpoint",
  });

  const q = (d: Dimension): E => AutoMovieArchetypeMeasure.quantity(d);
  const inner = buildCraft(
    {
      length: q("length"), width: q("width"), cabinHeight: q("cabinHeight"),
      hatchWidth: q("hatchWidth"), hatchHeight: q("hatchHeight"), walkwayLength: q("walkwayLength"),
      noseRun: q("noseRun"), taper: q("taper"), cheek: q("cheek"), angle: q("angle"),
    },
    build,
    { walkway, engines },
    { ...SPACECRAFT_COLORS, ...colors },
    drawings,
  );
  const portKeys = Object.keys(inner.ports ?? {});
  const siteKeys = Object.keys(inner.sites ?? {});
  const ctrlKeys = Object.keys(inner.controls ?? {});
  return AutoMovieArchetypePart.assemble({
    base: "drawn",
    uses: { drawn: AutoMovieArchetypePart.use(inner, { draw, bindings }) },
    joins: {},
    ports: Object.fromEntries(portKeys.map((k) => [k, AutoMovieArchetypePart.ref("drawn", k)])),
    sites: Object.fromEntries(siteKeys.map((k) => [k, AutoMovieArchetypePart.ref("drawn", k)])),
    controls: Object.fromEntries(ctrlKeys.map((k) => [k, AutoMovieArchetypePart.ref("drawn", k)])),
  });
}

function buildCraft(
  size: Readonly<Record<Dimension, E>>,
  build: AutoMovieArchetypeSpacecraft.IBuild,
  options: Readonly<{ walkway: boolean; engines: boolean }>,
  colors: typeof SPACECRAFT_COLORS,
  drawings: AutoMovieArchetypeSpacecraft.IPartParams["drawings"],
): IAutoMoviePartAssembly {
  const { skin, nose: snout, hatch, handrail, grip, seat, console: desk, controls, engine } = build;
  const { length, cabinHeight, hatchWidth, hatchHeight, walkwayLength } = size;
  const hw = half(size.width);
  const inside = diff(hw, skin);
  const stern = prod(-0.5, length);
  const bow = half(length);
  const cabin = diff(length, size.noseRun);
  const shoulder = sum(stern, cabin);
  const mouth = half(hatchWidth);
  const tip = diff(hw, size.taper);
  const sill = prod(snout.sill, cabinHeight);
  const pane = sum(sill, prod(snout.windscreen, cabinHeight));
  const station = diff(hw, seat.fromSide);
  const brow = diff(shoulder, seat.behindNose);

  const uses: Record<string, import("@automovie/interface").IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
  const frames: Record<string, Record<string, IAutoMoviePartPort>> = {
    body: { base: AutoMovieArchetypeLocalFrame.port(idFrame(), "base") },
    boardingHatch: { root: AutoMovieArchetypeLocalFrame.port(idFrame([neg(mouth), half(hatchHeight), stern]), "base") },
    attitudePitch: { root: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([sum(station, prod(-0.5, controls.apart)), desk.height, sum(shoulder, diff(desk.ahead, controls.aft))], [1, 0, 0], [0, 0, 1]), "base") },
    attitudeRoll: { root: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([sum(station, prod(-0.5, controls.apart)), desk.height, sum(shoulder, diff(desk.ahead, controls.aft))], [0, 0, -1]), "base") },
    thrust: { root: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([sum(station, half(controls.apart)), desk.height, sum(shoulder, diff(desk.ahead, controls.aft))], [0, 0, 1]), "base") },
  };
  const sites: Record<string, Record<string, IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>>> = {
    body: {}, boardingHatch: {}, attitudeRoll: {}, thrust: {},
  };
  const pubPorts: Record<string, IAutoMoviePartAssembly.IRef> = { base: AutoMovieArchetypePart.ref("body", "base") };
  const pubSites: Record<string, IAutoMoviePartAssembly.IRef> = {};

  const paint = (member: string, key: string): string => {
    if (member === "boardingHatch") return key === "leaf" ? colors.hatch : colors.glass;
    if (member !== "body") return key === "stem" ? colors.deck : colors.glass;
    if (key.includes("Handrail")) return colors.rails;
    if (key.endsWith("Engine") || ["deck", "noseDeck", "walkway", "seatBase", "consoleBase"].includes(key))
      return colors.deck;
    if (["windscreen", "seatPan", "seatBack", "consoleTop"].includes(key)) return colors.glass;
    return colors.hull;
  };
  const addLeaf = (member: string, key: string, shape: IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.Shape, string>, matter: AutoMovieArchetypeMatter.Kind, frame: ReturnType<typeof idFrame>, extra?: Partial<AutoMovieArchetypeMatter.Matter>) => {
    const id = `${member}-${key}`;
    frames[member]![id] = AutoMovieArchetypeLocalFrame.port(frame, "support");
    uses[id] = AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.leaf({
        element: { ...AutoMovieArchetypeMatter.weighed(matter), color: paint(member, key), ...extra, shape },
        ports: { origin: AutoMovieArchetypeLocalFrame.port(idFrame(), "base") },
        ...(drawings?.[id] === undefined ? {} : { drawing: drawings[id] }),
      }),
    );
    joins[id] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(member, id), AutoMovieArchetypePart.ref(id, "origin"));
  };
  const addBox = (member: string, key: string, w: E, h: E, d: E, at: Pt, matter: AutoMovieArchetypeMatter.Kind = "aluminium", turn = idFrame(at), extra?: Partial<AutoMovieArchetypeMatter.Matter>) =>
    addLeaf(member, key, { type: "box", width: w, height: h, depth: d }, matter, turn, extra);
  const addBlock = (member: string, key: string, lo: Pt, hi: Pt, matter: AutoMovieArchetypeMatter.Kind = "aluminium", extra?: Partial<AutoMovieArchetypeMatter.Matter>) =>
    addBox(member, key, diff(hi[0], lo[0]), diff(hi[1], lo[1]), diff(hi[2], lo[2]), [half(sum(lo[0], hi[0])), half(sum(lo[1], hi[1])), half(sum(lo[2], hi[2]))], matter, undefined, extra);
  const addSite = (member: string, key: string, site: IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>) => {
    sites[member]![key] = site;
    frames[member]![key] = AutoMovieArchetypeLocalFrame.port(site.frame, "both");
    pubSites[key] = AutoMovieArchetypePart.ref(member, key);
    pubPorts[key] = AutoMovieArchetypePart.ref(member, key);
  };

  // Cabin floor, roof, lintel, nose, windscreen, seat, console and walkway.
  addBlock("body", "deck", [neg(hw), neg(skin), stern], [hw, 0, shoulder]);
  addBlock("body", "roof", [neg(hw), cabinHeight, stern], [hw, sum(cabinHeight, skin), shoulder]);
  addBlock("body", "lintel", [neg(mouth), hatchHeight, stern], [mouth, cabinHeight, sum(stern, skin)]);
  addBlock("body", "noseDeck", [neg(tip), neg(skin), shoulder], [tip, 0, bow]);
  addBlock("body", "noseRoof", [neg(tip), cabinHeight, shoulder], [tip, sum(cabinHeight, skin), bow]);
  addBlock("body", "noseSill", [neg(tip), 0, diff(bow, skin)], [tip, sill, bow]);
  addBlock("body", "windscreen", [neg(tip), sill, diff(bow, skin)], [tip, pane, bow], "acrylic", { opacity: 0.3, roughness: 0.08 });
  addBlock("body", "noseBrow", [neg(tip), pane, diff(bow, skin)], [tip, cabinHeight, bow]);
  addBox("body", "seatPan", seat.width, skin, seat.depth, [station, diff(seat.height, half(skin)), diff(brow, half(seat.depth))], "polyurethaneFoam");
  addBox("body", "seatBase", seat.base, diff(seat.height, skin), seat.base, [station, half(diff(seat.height, skin)), diff(brow, half(seat.depth))]);
  addBox("body", "seatBack", seat.width, seat.back, skin, [station, sum(seat.height, half(seat.back)), diff(brow, diff(seat.depth, half(skin)))], "polyurethaneFoam");
  addBox("body", "consoleTop", desk.width, skin, desk.depth, [station, diff(desk.height, half(skin)), sum(shoulder, desk.ahead)]);
  addBox("body", "consoleBase", desk.base, diff(desk.height, skin), desk.base, [station, half(diff(desk.height, skin)), sum(shoulder, desk.ahead)]);
  if (options.walkway) {
    addBlock("body", "walkway", [neg(mouth), neg(skin), diff(stern, walkwayLength)], [mouth, 0, stern]);
    addSite("body", "boardingWalkway", AutoMovieArchetypeContact.pad({ frame: idFrame([0, 0, diff(stern, half(walkwayLength))]), width: hatchWidth, depth: walkwayLength }));
  }

  for (const [side, sign] of SIDES) {
    addBox("body", `${side}Wall`, skin, cabinHeight, cabin, [prod(sign, diff(hw, half(skin))), half(cabinHeight), half(sum(stern, shoulder))]);
    addBox("body", `${side}Jamb`, diff(inside, mouth), cabinHeight, skin, [prod(0.5, sign, sum(inside, mouth)), half(cabinHeight), sum(stern, half(skin))]);
    addBox("body", `${side}Cheek`, skin, cabinHeight, size.cheek, [prod(0.5, sign, diff(sum(hw, tip), skin)), half(cabinHeight), half(sum(shoulder, bow))], "aluminium", AutoMovieArchetypeLocalFrame.turns([prod(0.5, sign, diff(sum(hw, tip), skin)), half(cabinHeight), half(sum(shoulder, bow))], [{ axis: "y", degrees: prod(-sign, size.angle) }]));
    if (options.engines) {
      addLeaf("body", `${side}Engine`, { type: "tube", stations: [{ y: 0, outer: engine.throat, inner: diff(engine.throat, engine.wall) }, { y: engine.length, outer: engine.mouth, inner: diff(engine.mouth, engine.wall) }] }, "aluminium", AutoMovieArchetypeLocalFrame.facing([prod(0.5, sign, sum(inside, mouth)), engine.height, stern], [0, 0, -1]));
    }
  }
  for (const [name, setback] of [["aftHandrail", handrail.aft], ["forwardHandrail", handrail.forward]] as const) {
    const x = sum(neg(inside), handrail.standoff);
    const z = sum(stern, setback);
    addLeaf("body", name, { type: "tube", stations: [{ y: 0, outer: grip, inner: 0 }, { y: handrail.length, outer: grip, inner: 0 }] }, "steel", AutoMovieArchetypeLocalFrame.facing([x, handrail.height, diff(z, half(handrail.length))], [0, 0, 1]));
    for (const [end, way] of [["Aft", -1], ["Fore", 1]] as const) {
      addBox("body", `${name}${end}`, handrail.standoff, prod(2, grip), prod(2, grip), [diff(x, half(handrail.standoff)), handrail.height, sum(z, prod(0.5, way, handrail.length))], "steel");
    }
    addSite("body", name, AutoMovieArchetypeContact.grip({ frame: AutoMovieArchetypeLocalFrame.facing([x, handrail.height, z], [1, 0, 0], [0, 0, 1]), length: handrail.length, radius: grip }));
  }

  addSite("body", "cabinTop", AutoMovieArchetypeContact.pad({ frame: idFrame([0, 0, half(sum(stern, shoulder))]), width: hatchWidth, depth: cabin }));
  addSite("body", "boardingMouth", AutoMovieArchetypeContact.opening({ frame: idFrame([0, 0, stern]), width: hatchWidth, height: hatchHeight, depth: skin }));
  addSite("body", "crewSeat", AutoMovieArchetypeContact.seat({ frame: idFrame([station, seat.height, brow]), width: seat.width, depth: seat.depth }));
  addSite("body", "controlConsole", AutoMovieArchetypeContact.pad({ frame: idFrame([station, desk.height, sum(shoulder, desk.ahead)]), width: desk.width, depth: desk.depth }));

  // Boarding hatch.
  const held: Pt = [diff(mouth, hatch.gripInset), hatch.gripHeight, diff(stern, sum(skin, prod(2, grip)))];
  addBlock("boardingHatch", "leaf", [neg(mouth), 0, diff(stern, skin)], [mouth, hatchHeight, stern]);
  addLeaf("boardingHatch", "grip", { type: "tube", stations: [{ y: 0, outer: grip, inner: 0 }, { y: hatch.grip, outer: grip, inner: 0 }] }, "steel", idFrame([held[0], diff(hatch.gripHeight, half(hatch.grip)), held[2]]));
  addBox("boardingHatch", "upperBracket", prod(2, grip), prod(2, grip), prod(2, grip), [held[0], sum(hatch.gripHeight, half(hatch.grip)), diff(stern, sum(skin, grip))], "steel");
  addBox("boardingHatch", "lowerBracket", prod(2, grip), prod(2, grip), prod(2, grip), [held[0], diff(hatch.gripHeight, half(hatch.grip)), diff(stern, sum(skin, grip))], "steel");
  addSite("boardingHatch", "boardingGrip", AutoMovieArchetypeContact.grip({ frame: AutoMovieArchetypeLocalFrame.facing(held, [0, 0, -1], [0, 1, 0]), length: hatch.grip, radius: grip }));
  addSite("boardingHatch", "boardingHatch", AutoMovieArchetypeContact.pad({ frame: AutoMovieArchetypeLocalFrame.facing([0, half(hatchHeight), diff(stern, skin)], [0, 0, -1], [1, 0, 0]), width: hatchWidth, depth: hatchHeight }));
  frames.boardingHatch!.hatchEdge = AutoMovieArchetypeLocalFrame.port(idFrame([mouth, 0, stern]), "both");
  pubPorts.hatchEdge = AutoMovieArchetypePart.ref("boardingHatch", "hatchEdge");

  // Controls: stick (pitch + roll) and thrust lever.
  const neck = diff(controls.length, controls.grip);
  const stick: Pt = [sum(station, prod(-0.5, controls.apart)), desk.height, sum(shoulder, diff(desk.ahead, controls.aft))];
  const lever: Pt = [sum(station, half(controls.apart)), desk.height, sum(shoulder, diff(desk.ahead, controls.aft))];
  for (const [member, siteName, at] of [["attitudeRoll", "attitudeGrip", stick], ["thrust", "thrustGrip", lever]] as const) {
    addLeaf(member, "stem", { type: "tube", stations: [{ y: 0, outer: half(controls.radius), inner: 0 }, { y: neck, outer: half(controls.radius), inner: 0 }] }, "steel", idFrame(at));
    addLeaf(member, "grip", { type: "tube", stations: [{ y: 0, outer: controls.radius, inner: 0 }, { y: controls.grip, outer: controls.radius, inner: 0 }] }, "rubber", idFrame([at[0], sum(at[1], neck), at[2]]));
    addSite(member, siteName, AutoMovieArchetypeContact.grip({ frame: AutoMovieArchetypeLocalFrame.facing([at[0], sum(at[1], neck, half(controls.grip)), at[2]], [0, 0, -1], [0, 1, 0]), length: controls.grip, radius: controls.radius }));
  }

  frames.body!.hatchPivot = AutoMovieArchetypeLocalFrame.port(idFrame([neg(mouth), half(hatchHeight), stern]), "support");
  frames.body!.pitchPivot = AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing(stick, [1, 0, 0], [0, 0, 1]), "support");
  frames.attitudePitch!.rollPivot = AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing(stick, [0, 0, -1]), "support");
  frames.body!.thrustPivot = AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing(lever, [0, 0, 1]), "support");

  for (const m of Object.keys(frames)) uses[m] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(frames[m]!, sites[m]));
  joins.boardingHatch = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", "hatchPivot"), AutoMovieArchetypePart.ref("boardingHatch", "root"), [0, hatch.swing]);
  joins.attitudePitch = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", "pitchPivot"), AutoMovieArchetypePart.ref("attitudePitch", "root"), [neg(controls.tilt), controls.tilt]);
  joins.attitudeRoll = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("attitudePitch", "rollPivot"), AutoMovieArchetypePart.ref("attitudeRoll", "root"), [neg(controls.tilt), controls.tilt]);
  joins.thrust = AutoMovieArchetypePart.slide(AutoMovieArchetypePart.ref("body", "thrustPivot"), AutoMovieArchetypePart.ref("thrust", "root"), [neg(controls.slide), controls.slide]);

  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses,
    joins,
    ports: pubPorts,
    sites: pubSites,
    controls: {
      boardingHatch: { joint: "boardingHatch" },
      attitudePitch: { joint: "attitudePitch" },
      attitudeRoll: { joint: "attitudeRoll" },
      thrust: { joint: "thrust" },
    },
  });
}
