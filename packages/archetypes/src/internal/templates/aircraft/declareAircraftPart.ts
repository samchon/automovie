import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartBand,
  IAutoMoviePartDeclaredFrame,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
  IAutoMovieRigChannel,
  IAutoMovieRigCouplingTable,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeBandRoll } from "../../../primitives/physics/AutoMovieArchetypeBandRoll";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeCoupling } from "../../../primitives/physics/AutoMovieArchetypeCoupling";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import { AIRCRAFT_BANDS } from "./AIRCRAFT_BANDS";
import { AIRCRAFT_BUILD } from "./AIRCRAFT_BUILD";
import { AIRCRAFT_COLORS } from "./AIRCRAFT_COLORS";
import { AIRCRAFT_REFERENCE } from "./AIRCRAFT_REFERENCE";
import { AIRCRAFT_SIDES } from "./AIRCRAFT_SIDES";
import type { AircraftColored } from "./AircraftColored";
import type { AircraftFormDimension } from "./AircraftFormDimension";
import type { DeepPartial } from "./DeepPartial";
import type { E } from "./E";
import type { IAircraftBuild } from "./IAircraftBuild";
import type { IAircraftPartInput } from "./IAircraftPartInput";
import type { IAircraftSurface } from "./IAircraftSurface";

type Pt = readonly [E, E, E];

type Frame = IAutoMovieModelDeclaration.IBind<IAutoMoviePartDeclaredFrame, string>;

type Site = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>;

type Matter = AutoMovieArchetypeMatter.Matter;

const sum = (...t: readonly E[]): E => (t.length === 0 ? 0 : t.length === 1 ? t[0]! : AutoMovieArchetypeMeasure.sum([t[0]!, t[1]!, ...t.slice(2)]));

const diff = (a: E, b: E): E => AutoMovieArchetypeMeasure.difference(a, b);

const prod = (...f: readonly E[]): E => (f.length === 0 ? 1 : f.length === 1 ? f[0]! : AutoMovieArchetypeMeasure.product([f[0]!, f[1]!, ...f.slice(2)]));

const div = (a: E, b: E): E => AutoMovieArchetypeMeasure.ratio(a, b);

const neg = (a: E): E => AutoMovieArchetypeMeasure.product([-1, a]);

const half = (a: E): E => AutoMovieArchetypeMeasure.product([0.5, a]);

const AXES = {
  "+x": [1, 0, 0], "-x": [-1, 0, 0],
  "+y": [0, 1, 0], "-y": [0, -1, 0],
  "+z": [0, 0, 1], "-z": [0, 0, -1],
} as const;

const fFrame = (xyz: Pt, out: keyof typeof AXES, along?: keyof typeof AXES): Frame =>
  AutoMovieArchetypeLocalFrame.facing(xyz, AXES[out], along === undefined ? undefined : AXES[along]);

const idFrame = (xyz: Pt = [0, 0, 0]): Frame => AutoMovieArchetypeLocalFrame.turns(xyz, []);

const port = (frame: Frame, accepts: IAutoMoviePartPort["accepts"] = "both"): IAutoMoviePartPort =>
  AutoMovieArchetypeLocalFrame.port(frame, accepts);

const heft = (kind: AutoMovieArchetypeMatter.Kind, color: string, share: number, extra?: Partial<Matter>): Matter => ({
  ...AutoMovieArchetypeMatter.shared(kind),
  weight: { type: "allocated", share },
  color,
  ...extra,
});

function mergeBuild<T extends object>(base: T, patch: DeepPartial<T> | undefined): T {
  if (patch === undefined) return base;
  const out: Record<string, unknown> = { ...(base as Record<string, unknown>) };
  for (const [k, v] of Object.entries(patch)) {
    if (v === undefined) continue;
    const prev = out[k];
    if (typeof prev === "object" && prev !== null && !Array.isArray(prev) && typeof v === "object" && v !== null && !Array.isArray(v)) {
      out[k] = mergeBuild(prev, v as DeepPartial<typeof prev>);
    } else {
      out[k] = v;
    }
  }
  return out as T;
}

function leafOf(
  shape: IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.Shape, string>,
  matter: Matter,
  options?: { readonly sites?: Readonly<Record<string, Site>>; readonly drawing?: IAutoMoviePartLeaf["drawing"] },
): IAutoMoviePartLeaf {
  return AutoMovieArchetypePart.leaf({
    element: { ...matter, shape },
    ports: { base: port(idFrame()) },
    ...(options?.sites === undefined ? {} : { sites: options.sites }),
    ...(options?.drawing === undefined ? {} : { drawing: options.drawing }),
  });
}

function anchorOf(pt: Pt): IAutoMovieModelDeclaration.IBind<import("@automovie/interface").IAutoMovieModelAnchor, string> {
  return { part: null, offset: { x: pt[0], y: pt[1], z: pt[2] } };
}

function tubeOf(
  outer: E,
  inner: E,
  length: E,
  matter: Matter,
  options?: { readonly sites?: Readonly<Record<string, Site>>; readonly drawing?: IAutoMoviePartLeaf["drawing"] },
): IAutoMoviePartLeaf {
  const h = half(length);
  return leafOf({ type: "tube", stations: [{ y: neg(h), outer, inner }, { y: h, outer, inner }] }, matter, options);
}

function strutOf(
  from: Pt,
  to: Pt,
  radius: E,
  matter: Matter,
  options?: { readonly sites?: Readonly<Record<string, Site>>; readonly drawing?: IAutoMoviePartLeaf["drawing"] },
): IAutoMoviePartLeaf {
  return leafOf({ type: "strut", from: anchorOf(from), to: anchorOf(to), radius }, matter, options);
}

const SIDES = [["left", 1], ["right", -1]] as const;

/** Declare a high-wing light aircraft with flight controls, cabin doors, propeller and tricycle gear. */
export function declareAircraftPart(params: IAircraftPartInput = {}): IAutoMoviePartAssembly {
  const { length, span, height, wingArea } = AIRCRAFT_BANDS;
  const topForm: Partial<Record<AircraftFormDimension, number>> = {};
  for (const key of Object.keys(AIRCRAFT_REFERENCE) as AircraftFormDimension[]) {
    if (params[key] !== undefined) topForm[key] = params[key];
  }
  const ratio = { ...AIRCRAFT_REFERENCE, ...topForm, ...params.form };
  const build = mergeBuild(AIRCRAFT_BUILD, params.build);
  const paint: Readonly<Record<AircraftColored, string>> = { ...AIRCRAFT_COLORS, ...params.colors };
  const totalKg = params.mass ?? 0.5 * ((AIRCRAFT_BANDS.mass as { minimum: number }).minimum + (AIRCRAFT_BANDS.mass as { maximum: number }).maximum);

  const bindings: Record<string, E> = {};
  if (params.length !== undefined) bindings.length = params.length;
  if (params.span !== undefined) bindings.span = params.span;
  if (params.height !== undefined) bindings.height = params.height;
  if (params.wingArea !== undefined) bindings.wingArea = params.wingArea;

  const draw = AutoMovieArchetypeDraw.draw({
    family: "aircraft",
    units: { length: "m", span: "m", height: "m", wingArea: "m2" },
    bands: { length, span, height, wingArea },
    unseeded: "midpoint",
  });

  const inner = buildAirframe(
    {
      length: AutoMovieArchetypeMeasure.quantity("length"),
      span: AutoMovieArchetypeMeasure.quantity("span"),
      height: AutoMovieArchetypeMeasure.quantity("height"),
      wingArea: AutoMovieArchetypeMeasure.quantity("wingArea"),
    },
    ratio,
    build,
    paint,
    totalKg,
    params.drawings,
  );

  const rows = [inner, ...(inner.variants ?? [])];
  const fwd = (field: "ports" | "sites" | "controls" | "bands") =>
    Object.fromEntries(rows.flatMap((r) => Object.keys(r[field] ?? {})).map((k) => [k, AutoMovieArchetypePart.ref("drawn", k)]));
  return AutoMovieArchetypePart.assemble({
    base: "drawn",
    uses: { drawn: AutoMovieArchetypePart.use(inner, { draw, bindings }) },
    joins: {},
    ports: fwd("ports"),
    sites: fwd("sites"),
    controls: fwd("controls"),
    bands: fwd("bands"),
  });
}

function buildAirframe(
  size: Readonly<Record<"length" | "span" | "height" | "wingArea", E>>,
  ratio: Readonly<Record<AircraftFormDimension, number>>,
  build: IAircraftBuild,
  paint: Readonly<Record<AircraftColored, string>>,
  totalKg: E,
  drawings: IAircraftPartInput["drawings"],
): IAutoMoviePartAssembly {
  const { propeller, wheelbase, skin, door, seat, panel, yoke, pedals, surfaces, fittings } = build;
  const { length, span, height } = size;
  const chord = div(size.wingArea, span);
  const tip = prod(ratio.spinnerAheadRatio, length);
  const disc = diff(tip, ratio.spinnerRadius);
  const firewall = prod(ratio.firewallAheadRatio, length);
  const lead = prod(ratio.wingLeadAheadRatio, length);
  const trail = diff(lead, chord);
  const tail = diff(tip, length);
  const strut = diff(lead, prod(ratio.strutChordRatio, chord));
  const front = diff(strut, door.behindStrut);
  const rear = diff(front, door.width);
  const brow = diff(front, seat.behind);
  const face = sum(front, panel.ahead);

  const axis = sum(propeller.clearance, half(propeller.diameter));
  const bottom = prod(ratio.fuselageBottomRatio, height);
  const roof = prod(ratio.roofRatio, height);
  const cowl = sum(axis, ratio.cowlHalfHeight);
  const tailTop = prod(ratio.tailTopRatio, height);
  const floor = sum(bottom, skin);
  const low = sum(bottom, door.sill);
  const high = diff(roof, door.header);
  const waist = sum(low, prod(diff(1, door.window), diff(high, low)));
  const halfW = prod(0.5, ratio.fuselageWidthRatio, span);
  const inside = diff(halfW, skin);
  const halfSpan = half(span);
  const thick = prod(ratio.wingThicknessRatio, chord);
  const wingY = sum(roof, half(thick));
  const plane = prod(ratio.tailplaneChordRatio, length);
  const planeHalf = prod(0.5, ratio.tailplaneSpanRatio, length);
  const planeThick = prod(ratio.tailplaneThicknessRatio, plane);
  const rudderChord = prod(surfaces.rudder.chord, ratio.finTipRatio, length);
  const rudderFoot = sum(tailTop, half(planeThick), surfaces.gap);
  const hub: Pt = [0, axis, disc];
  const seatTop = sum(floor, seat.height);
  const wheelZ = diff(face, sum(yoke.push, fittings.yoke.clear));
  const wheelY = sum(floor, yoke.height);
  const shelf = diff(cowl, fittings.knob.below);
  const { flap, aileron, elevator, rudder } = surfaces;
  const { knob, handle, leaf, pedal, seat: chair } = fittings;

  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};
  const ports: Record<string, IAutoMoviePartRef> = {};
  const sites: Record<string, IAutoMoviePartRef> = {};
  const bands: Record<string, IAutoMovieModelDeclaration.IBind<IAutoMoviePartBand, string>> = {};
  const channels: IAutoMovieRigChannel[] = [];
  const couplings: IAutoMovieModelDeclaration.IBind<import("@automovie/interface").IAutoMovieModelCoupling, string>[] = [];
  const framePorts: Record<string, Record<string, IAutoMoviePartPort>> = { body: { base: port(idFrame(), "both") } };
  const frameSites: Record<string, Record<string, Site>> = { body: {} };

  const addLeaf = (onFrame: string, name: string, frame: Frame, l: IAutoMoviePartLeaf, dKey?: string): void => {
    framePorts[onFrame] ??= { base: port(idFrame(), "base") };
    const fp = framePorts[onFrame];
    fp[`m_${name}`] = port(frame, "support");
    const d = dKey === undefined ? undefined : drawings?.[dKey];
    uses[name] = AutoMovieArchetypePart.use(d === undefined ? l : { ...l, drawing: d });
    joins[name] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(onFrame, `m_${name}`), AutoMovieArchetypePart.ref(name, "base"));
  };
  const addBlock = (onFrame: string, name: string, lo: Pt, hi: Pt, m: Matter, dKey?: string): void => {
    const center: Pt = [half(sum(lo[0], hi[0])), half(sum(lo[1], hi[1])), half(sum(lo[2], hi[2]))];
    addLeaf(onFrame, name, idFrame(center), leafOf({ type: "box", width: diff(hi[0], lo[0]), height: diff(hi[1], lo[1]), depth: diff(hi[2], lo[2]) }, m), dKey);
  };
  const addJoint = (onFrame: string, name: string, kind: "hinge" | "slide", frame: Frame, range: readonly [E, E] | "endless", drive?: "follower", base: Frame = idFrame()): void => {
    framePorts[onFrame] ??= { base: port(idFrame(), "base") };
    const fp = framePorts[onFrame];
    fp[`j_${name}`] = port(frame, "support");
    framePorts[name] ??= { base: port(base, "base") };
    frameSites[name] ??= {};
    const from = AutoMovieArchetypePart.ref(onFrame, `j_${name}`);
    const to = AutoMovieArchetypePart.ref(name, "base");
    joins[name] = kind === "hinge"
      ? AutoMovieArchetypePart.hinge(from, to, range, { home: 0, ...(drive ? { drive } : {}) })
      : AutoMovieArchetypePart.slide(from, to, range as Exclude<typeof range, "endless">, { home: 0, ...(drive ? { drive } : {}) });
    controls[name] = { joint: name };
  };
  // These children use airframe coordinates relative to their pivot at rest.
  // Match the axis on both ports so only the commanded motion rotates them.
  const addAirframeJoint = (
    name: string,
    kind: "hinge" | "slide",
    frame: Frame,
    range: readonly [E, E] | "endless",
    drive?: "follower",
  ): void => addJoint("body", name, kind, frame, range, drive, { ...frame, xyz: [0, 0, 0] });
  const addPort = (onFrame: string, id: string, frame: Frame): IAutoMoviePartRef => {
    framePorts[onFrame] ??= { base: port(idFrame(), "base") };
    const fp = framePorts[onFrame];
    fp[id] = port(frame, "both");
    const r = AutoMovieArchetypePart.ref(onFrame, id);
    ports[id] = r;
    return r;
  };
  const addSite = (onFrame: string, id: string, site: Site): void => {
    frameSites[onFrame] ??= {};
    frameSites[onFrame][id] = site;
    sites[id] = AutoMovieArchetypePart.ref(onFrame, id);
  };

  const bodyM = (share: number) => heft("aluminium", paint.body, share);
  const strutM = (share: number) => heft("aluminium", paint.struts, share);
  const glassM = (share: number) => heft("acrylic", paint.glass, share, { opacity: 0.3, roughness: 0.08 });
  const trimM = (share: number) => heft("aluminium", paint.trim, share);
  const seatM = (share: number) => heft("foam", paint.seats, share);
  const ctrlM = (share: number) => heft("aluminium", paint.controls, share);

  // Airframe body shells.
  addBlock("body", "floor", [neg(inside), bottom, trail], [inside, floor, firewall], bodyM(30), "body-floor");
  addBlock("body", "roof", [neg(inside), diff(roof, skin), trail], [inside, roof, lead], bodyM(10), "body-roof");
  addBlock("body", "bulkhead", [neg(halfW), bottom, firewall], [halfW, cowl, sum(firewall, skin)], heft("steel", paint.body, 15), "body-bulkhead");
  addLeaf("body", "windshield", idFrame(), strutOf([0, cowl, firewall], [0, roof, lead], half(fittings.glass.windshield), glassM(6)), "body-windshield");
  addLeaf(
    "body",
    "cowling",
    fFrame([0, axis, sum(firewall, skin)], "+z"),
    leafOf({ type: "tube", stations: [{ y: 0, outer: ratio.cowlHalfHeight, inner: 0 }, { y: diff(diff(diff(disc, firewall), skin), ratio.spinnerRadius), outer: prod(ratio.cowlHalfWidthRatio, halfW), inner: 0 }] }, bodyM(220)),
    "body-cowling",
  );
  addLeaf(
    "body",
    "tailcone",
    fFrame([0, diff(tailTop, prod(ratio.tailHalfWidthRatio, halfW)), trail], "-z"),
    leafOf({ type: "tube", stations: [{ y: 0, outer: halfW, inner: inside }, { y: diff(trail, tail), outer: prod(ratio.tailHalfWidthRatio, halfW), inner: prod(0.5, ratio.tailHalfWidthRatio, halfW) }] }, bodyM(45)),
    "body-tailcone",
  );
  addBlock("body", "tailplane", [neg(planeHalf), diff(tailTop, half(planeThick)), sum(tail, prod(elevator.chord, plane))], [planeHalf, sum(tailTop, half(planeThick)), sum(tail, plane)], bodyM(12), "body-tailplane");
  addBlock("body", "fin", [prod(-0.5, ratio.finThickness), tailTop, sum(tail, rudderChord, surfaces.gap)], [prod(0.5, ratio.finThickness), height, sum(tail, prod(0.5, sum(ratio.finRootRatio, ratio.finTipRatio), length))], bodyM(8), "body-fin");
  addBlock("body", "panel", [neg(inside), diff(cowl, panel.height), face], [inside, diff(cowl, fittings.panel.shield), sum(face, fittings.panel.thickness)], ctrlM(12), "body-panel");
  addBlock("body", "shield", [neg(inside), diff(cowl, fittings.panel.shield), face], [inside, cowl, firewall], ctrlM(2), "body-shield");

  const trailingBox = (onFrame: string, name: string, sign: 1 | -1, reach: E, whole: E, surf: IAircraftSurface, edgeZ: E, y: E, depth: E, origin: Pt): void => {
    const cx = prod(0.5, sign, sum(surf.from, surf.to), reach);
    const cz = sum(edgeZ, half(diff(prod(surf.chord, whole), surfaces.gap)));
    addLeaf(
      onFrame,
      name,
      idFrame([diff(cx, origin[0]), diff(y, origin[1]), diff(cz, origin[2])]),
      leafOf({ type: "box", width: diff(prod(diff(surf.to, surf.from), reach), prod(2, surfaces.gap)), height: half(depth), depth: diff(prod(surf.chord, whole), surfaces.gap) }, bodyM(4)),
    );
  };

  for (const [side, sign] of SIDES) {
    const wall = (name: string, f: readonly [E, E], t: readonly [E, E]) =>
      addBlock(
        "body",
        `${side}${name}`,
        [prod(sign, sign === 1 ? diff(halfW, skin) : halfW), f[0], f[1]],
        [prod(sign, sign === 1 ? halfW : diff(halfW, skin)), t[0], t[1]],
        bodyM(6),
        `body-${side}${name}`,
      );
    wall("WallAft", [bottom, trail], [roof, rear]);
    wall("WallFore", [bottom, front], [cowl, firewall]);
    wall("Sill", [bottom, rear], [low, front]);
    wall("Header", [high, rear], [roof, front]);
    addLeaf("body", `${side}WingRoot`, idFrame([prod(0.5, sign, aileron.from, halfSpan), wingY, diff(lead, prod(0.5, diff(1, flap.chord), chord))]), leafOf({ type: "box", width: prod(aileron.from, halfSpan), height: thick, depth: prod(diff(1, flap.chord), chord) }, bodyM(40)));
    addLeaf("body", `${side}WingTip`, idFrame([prod(0.5, sign, sum(1, aileron.from), halfSpan), wingY, diff(lead, prod(0.5, diff(1, aileron.chord), chord))]), leafOf({ type: "box", width: prod(diff(1, aileron.from), halfSpan), height: thick, depth: prod(diff(1, aileron.chord), chord) }, bodyM(25)));
    addLeaf("body", `${side}Strut`, idFrame(), strutOf([prod(sign, halfW), sum(bottom, prod(ratio.strutRootRatio, diff(roof, bottom))), strut], [prod(sign, ratio.strutReachRatio, halfSpan), roof, strut], ratio.strutRadius, strutM(6)));
    const track = prod(ratio.trackRatio, halfSpan);
    addLeaf("body", `${side}GearLeg`, idFrame(), strutOf([prod(sign, diff(track, half(ratio.tyreWidth))), ratio.mainTyreRadius, 0], [prod(sign, halfW), bottom, 0], ratio.gearLegRadius, heft("steel", paint.struts, 8)));

    // Door with release channel.
    const doorName = `${side}Door`;
    const release = AutoMovieArchetypeCoupling.release(`${doorName}Release`);
    channels.push(release);
    controls[release.id] = { channel: release.id };
    const dAt: Pt = [prod(sign, halfW), half(sum(low, high)), diff(front, leaf.play)];
    addAirframeJoint(doorName, "hinge", fFrame(dAt, sign === 1 ? "-y" : "+y", "-z"), [0, door.swing]);
    const midZ = diff(half(sum(rear, front)), dAt[2]);
    const dx = prod(sign, neg(half(skin)));
    addLeaf(doorName, `${doorName}Leaf`, idFrame([dx, diff(half(sum(low, leaf.play, waist)), dAt[1]), midZ]), leafOf({ type: "box", width: skin, height: diff(diff(waist, low), leaf.play), depth: diff(door.width, prod(2, leaf.play)) }, bodyM(5)));
    addLeaf(doorName, `${doorName}Window`, idFrame([dx, diff(half(diff(sum(waist, high), leaf.play)), dAt[1]), midZ]), leafOf({ type: "box", width: fittings.glass.window, height: diff(diff(high, waist), leaf.play), depth: diff(door.width, prod(2, leaf.play)) }, glassM(2)));
    addSite("body", `${side}SillEdge`, AutoMovieArchetypeContact.edge({ frame: fFrame([prod(sign, halfW), low, half(sum(rear, front))], "+y", sign === 1 ? "-z" : "+z"), length: door.width }));
    const handleZ = diff(sum(rear, handle.ahead), dAt[2]);
    const handleY = diff(diff(waist, handle.below), dAt[1]);
    addLeaf(doorName, `${doorName}Handle`, idFrame([prod(sign, half(handle.proud)), handleY, handleZ]), leafOf({ type: "box", width: handle.proud, height: handle.height, depth: handle.length }, trimM(0.2)));
    addSite(doorName, `${doorName}Grip`, AutoMovieArchetypeContact.grip({ frame: fFrame([prod(sign, half(handle.proud)), handleY, handleZ], sign === 1 ? "+x" : "-x", "+z"), length: handle.length, radius: half(handle.height) }));
    addSite(doorName, `${doorName}Pull`, AutoMovieArchetypeContact.grip({ frame: fFrame([prod(sign, neg(sum(skin, half(handle.proud)))), handleY, handleZ], sign === 1 ? "-x" : "+x", "+z"), length: handle.length, radius: half(handle.height) }));
    couplings.push(AutoMovieArchetypeCoupling.hold({ id: `${doorName}Catch`, held: doorName, while: [{ by: `${doorName}Release`, from: 0, to: 0 }] }));

    // Seat.
    const seatX = prod(sign, seat.across);
    const sMid = diff(brow, half(seat.depth));
    addLeaf("body", `${side}SeatCushion`, idFrame([seatX, diff(seatTop, half(chair.cushion)), sMid]), leafOf({ type: "box", width: seat.width, height: chair.cushion, depth: seat.depth }, seatM(6)));
    addLeaf("body", `${side}SeatBase`, idFrame([seatX, diff(seatTop, half(sum(seat.height, chair.cushion))), sMid]), leafOf({ type: "box", width: chair.base.width, height: diff(seat.height, chair.cushion), depth: chair.base.depth }, trimM(4)));
    addLeaf("body", `${side}SeatBack`, idFrame([seatX, sum(seatTop, half(diff(seat.back, chair.cushion))), diff(brow, sum(seat.depth, half(chair.back)))]), leafOf({ type: "box", width: seat.width, height: sum(seat.back, chair.cushion), depth: chair.back }, seatM(5)));
    addSite("body", `${side}Seat`, AutoMovieArchetypeContact.seat({ frame: idFrame([seatX, seatTop, brow]), width: seat.width, depth: seat.depth }));

    // Column & yoke.
    const isFollower = side === "right" ? "follower" : undefined;
    addJoint("body", `${side}Column`, "slide", fFrame([seatX, wheelY, wheelZ], "-z"), [neg(yoke.push), yoke.pull], isFollower);
    addLeaf(`${side}Column`, `${side}ColumnTube`, idFrame([0, half(diff(sum(face, yoke.pull, fittings.yoke.spare), wheelZ)), 0]), tubeOf(half(fittings.yoke.column), 0, diff(sum(face, yoke.pull, fittings.yoke.spare), wheelZ), ctrlM(1)));
    addJoint(`${side}Column`, `${side}Yoke`, "hinge", fFrame([0, 0, 0], "+y"), [neg(yoke.turn), yoke.turn], isFollower);
    const { grip } = fittings.yoke;
    addLeaf(`${side}Yoke`, `${side}YokeBar`, idFrame(), strutOf([neg(half(yoke.width)), 0, 0], [half(yoke.width), 0, 0], half(fittings.yoke.bar), ctrlM(0.5)));
    for (const [hName, way] of SIDES) {
      const gx = prod(0.5, way, yoke.width);
      addLeaf(`${side}Yoke`, `${side}Yoke${hName}Horn`, idFrame([gx, 0, half(diff(grip.below, grip.above))]), tubeOf(half(grip.diameter), 0, sum(grip.below, grip.above), ctrlM(0.2)));
      addSite(`${side}Yoke`, `${side}Yoke${hName === "left" ? "Left" : "Right"}Grip`, AutoMovieArchetypeContact.grip({ frame: fFrame([gx, 0, half(diff(grip.below, grip.above))], "+y", "+z"), length: sum(grip.below, grip.above), radius: half(grip.diameter) }));
    }

    // Flap & aileron.
    const fOrigin: Pt = [0, wingY, sum(trail, prod(flap.chord, chord))];
    addAirframeJoint(`${side}Flap`, "hinge", fFrame(fOrigin, "-x", "-z"), [0, flap.turn], "follower");
    trailingBox(`${side}Flap`, `${side}FlapBlade`, sign, halfSpan, chord, flap, trail, wingY, thick, fOrigin);
    addPort(`${side}Flap`, `${side}FlapEdge`, idFrame([prod(0.5, sign, sum(flap.from, flap.to), halfSpan), 0, diff(trail, fOrigin[2])]));

    const aOrigin: Pt = [0, wingY, sum(trail, prod(aileron.chord, chord))];
    addAirframeJoint(`${side}Aileron`, "hinge", fFrame(aOrigin, side === "left" ? "+x" : "-x", "-z"), [neg(aileron.turn), aileron.turn], "follower");
    trailingBox(`${side}Aileron`, `${side}AileronBlade`, sign, halfSpan, chord, aileron, trail, wingY, thick, aOrigin);
    addPort(`${side}Aileron`, `${side}AileronEdge`, idFrame([prod(0.5, sign, sum(aileron.from, aileron.to), halfSpan), 0, diff(trail, aOrigin[2])]));
  }

  // Pedals.
  for (const [foot, way] of [["left", "+z"], ["right", "-z"]] as const) {
    const pName = `${foot}Pedal`;
    addAirframeJoint(pName, "slide", fFrame([0, floor, sum(front, pedals.ahead)], way), [neg(pedals.travel), pedals.travel], foot === "left" ? undefined : "follower");
    for (const [side, sSign] of SIDES) {
      const px = sum(prod(sSign, seat.across), prod(0.5, foot === "left" ? 1 : -1, pedals.apart));
      addLeaf(pName, `${side}Seat${foot}Pad`, idFrame([px, half(pedal.height), half(pedal.thickness)]), leafOf({ type: "box", width: pedal.width, height: pedal.height, depth: pedal.thickness }, ctrlM(0.5)));
      addSite(pName, `${side}Seat${foot === "left" ? "Left" : "Right"}Pedal`, AutoMovieArchetypeContact.pad({ frame: fFrame([px, half(pedal.height), 0], "-z", "-x"), width: pedal.width, depth: pedal.height }));
    }
  }

  // Propeller.
  addAirframeJoint("propeller", "hinge", fFrame(hub, "+z"), "endless");
  addLeaf("propeller", "spinner", idFrame(), leafOf({ type: "sphere", radius: ratio.spinnerRadius }, heft("aluminium", paint.spinner, 4)));
  addLeaf("propeller", "blades", idFrame(), leafOf({ type: "box", width: ratio.bladeChord, height: propeller.diameter, depth: ratio.bladeThickness }, heft("aluminium", paint.blades, 16)));
  addPort("propeller", "propellerTip", idFrame([0, half(propeller.diameter), 0]));

  // Throttle & flap lever.
  const shifted = diff(face, knob.reach);
  addJoint("body", "throttle", "slide", fFrame([knob.across, shelf, shifted], "+z"), [0, knob.push]);
  addLeaf("throttle", "throttleStem", idFrame([0, half(knob.reach), 0]), tubeOf(half(knob.stem), 0, knob.reach, heft("steel", paint.controls, 0.1)));
  addLeaf("throttle", "throttleKnobBall", idFrame(), leafOf({ type: "sphere", radius: half(knob.diameter) }, ctrlM(0.05)));
  addSite("throttle", "throttleKnob", AutoMovieArchetypeContact.round({ frame: fFrame([0, neg(half(knob.diameter)), 0], "-y"), radius: half(knob.diameter) }));

  addAirframeJoint("flapLever", "hinge", fFrame([neg(knob.across), shelf, face], "-x", "-z"), [0, knob.turn]);
  addLeaf("flapLever", "flapStem", idFrame(), strutOf([0, 0, 0], [0, 0, neg(knob.reach)], half(knob.stem), heft("steel", paint.controls, 0.1)));
  addLeaf("flapLever", "flapKnobBall", idFrame([0, 0, neg(knob.reach)]), leafOf({ type: "sphere", radius: half(knob.diameter) }, ctrlM(0.05)));
  addSite("flapLever", "flapKnob", AutoMovieArchetypeContact.round({ frame: fFrame([0, 0, neg(sum(knob.reach, half(knob.diameter)))], "-z"), radius: half(knob.diameter) }));

  // Elevator & rudder.
  const elevAt: Pt = [0, tailTop, sum(tail, prod(elevator.chord, plane))];
  addAirframeJoint("elevator", "hinge", fFrame(elevAt, "+x", "-z"), [neg(elevator.down), elevator.up], "follower");
  for (const [side, sign] of SIDES) {
    trailingBox("elevator", `elevator_${side}`, sign, planeHalf, plane, elevator, tail, tailTop, planeThick, elevAt);
  }
  addPort("elevator", "elevatorEdge", idFrame([0, 0, diff(tail, elevAt[2])]));

  const rudAt: Pt = [0, rudderFoot, sum(tail, rudderChord)];
  addAirframeJoint("rudder", "hinge", fFrame(rudAt, "-y", "-z"), [neg(rudder.turn), rudder.turn], "follower");
  addLeaf("rudder", "rudderBlade", idFrame([0, half(diff(height, rudderFoot)), neg(half(rudderChord))]), leafOf({ type: "box", width: half(ratio.finThickness), height: diff(height, rudderFoot), depth: rudderChord }, bodyM(5)));
  addPort("rudder", "rudderEdge", idFrame([0, 0, neg(rudderChord)]));

  // Nose steer & three wheels with rolling bands.
  // At neutral steer the wheel axle is parallel to both main axles.
  addJoint("body", "noseSteer", "hinge", fFrame([0, ratio.noseTyreRadius, wheelbase], "+y", "+x"), [neg(build.steer), build.steer], "follower");
  addLeaf("noseSteer", "noseLeg", idFrame([0, sum(ratio.noseTyreRadius, half(diff(axis, prod(2, ratio.noseTyreRadius)))), 0]), tubeOf(ratio.gearLegRadius, 0, diff(axis, prod(2, ratio.noseTyreRadius)), heft("steel", paint.struts, 8)));

  const wheel = (onFrame: string, name: string, center: Pt, r: number, kg: number): void => {
    addJoint(onFrame, name, "hinge", fFrame(center, "+x", "+z"), "endless");
    addLeaf(name, `${name}Tyre`, idFrame(), tubeOf(r, 0, ratio.tyreWidth, { ...AutoMovieArchetypeMatter.measured({ kg }), color: paint.tyres, material: "rubber" }));
    const mark = addPort(name, `${name}Mark`, fFrame([0, 0, r], "+y", "+z"));
    framePorts[name]!.band = port(idFrame(), "both");
    bands[`${name}Road`] = AutoMovieArchetypeBandRoll.of({
      at: AutoMovieArchetypePart.ref(name, "band"),
      axis: { joint: name },
      coaxialGap: 0,
      coaxialAngle: 0,
      radius: mark,
      interval: [neg(half(ratio.tyreWidth)), half(ratio.tyreWidth)],
      material: "rubber",
    });
  };
  for (const [side, sign] of SIDES) {
    wheel("body", `${side}Wheel`, [prod(sign, ratio.trackRatio, halfSpan), ratio.mainTyreRadius, 0], ratio.mainTyreRadius, 9);
  }
  wheel("noseSteer", "noseWheel", [0, 0, 0], ratio.noseTyreRadius, 6);

  // These controls travel between stops without wrapping to the first row.
  const linkage = (
    { id, leader, follower }: AutoMovieArchetypeCoupling.IPair,
    rows: IAutoMovieModelDeclaration.IBind<IAutoMovieRigCouplingTable["rows"], string>,
  ): IAutoMovieModelDeclaration.IBind<IAutoMovieRigCouplingTable, string> => ({
    type: "table", id, leader: { of: leader }, follower: { of: follower }, rows,
  });
  couplings.push(
    linkage({ id: "rightColumnFollows", leader: "leftColumn", follower: "rightColumn" }, [{ leader: neg(yoke.push), follower: neg(yoke.push) }, { leader: yoke.pull, follower: yoke.pull }]),
    linkage({ id: "rightYokeFollows", leader: "leftYoke", follower: "rightYoke" }, [{ leader: neg(yoke.turn), follower: neg(yoke.turn) }, { leader: yoke.turn, follower: yoke.turn }]),
    linkage({ id: "rightPedalFollows", leader: "leftPedal", follower: "rightPedal" }, [{ leader: neg(pedals.travel), follower: neg(pedals.travel) }, { leader: pedals.travel, follower: pedals.travel }]),
    linkage({ id: "elevatorFollows", leader: "leftColumn", follower: "elevator" }, [{ leader: neg(yoke.push), follower: neg(elevator.down) }, { leader: 0, follower: 0 }, { leader: yoke.pull, follower: elevator.up }]),
    ...SIDES.flatMap(([side]) => [
      linkage({ id: `${side}AileronFollows`, leader: "leftYoke", follower: `${side}Aileron` }, [{ leader: neg(yoke.turn), follower: neg(aileron.turn) }, { leader: yoke.turn, follower: aileron.turn }]),
      linkage({ id: `${side}FlapFollows`, leader: "flapLever", follower: `${side}Flap` }, [{ leader: 0, follower: 0 }, { leader: knob.turn, follower: flap.turn }]),
    ]),
    linkage({ id: "rudderFollows", leader: "leftPedal", follower: "rudder" }, [{ leader: neg(pedals.travel), follower: neg(rudder.turn) }, { leader: pedals.travel, follower: rudder.turn }]),
    linkage({ id: "noseSteerFollows", leader: "leftPedal", follower: "noseSteer" }, [{ leader: neg(pedals.travel), follower: neg(build.steer) }, { leader: pedals.travel, follower: build.steer }]),
  );

  for (const [fName, fPorts] of Object.entries(framePorts)) {
    uses[fName] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(fPorts, frameSites[fName]));
  }

  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses,
    joins,
    ports: { base: AutoMovieArchetypePart.ref("body", "base"), ...ports },
    sites,
    controls,
    bands,
    totalKg,
    rig: {
      channels,
      couplings,
      symmetries: [
        AutoMovieArchetypeLocalFrame.mirrorSides({
          id: "leftRight",
          across: "x",
          pairs: AIRCRAFT_SIDES.pairs,
          opposed: AIRCRAFT_SIDES.opposed,
        }),
      ],
    },
  });
}
