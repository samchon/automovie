import type {
  IAutoMovieModelCoupling,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartUse,
  IAutoMovieRigChannel,
} from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeCoupling } from "../../../primitives/physics/AutoMovieArchetypeCoupling";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";

type E = IAutoMovieModelDeclaration.IExpression<string>;
type Pt = readonly [E, E, E];
type DeepPartial<T> = { readonly [K in keyof T]?: T[K] extends object ? DeepPartial<T[K]> : T[K] };

type DrawnDimension = "length" | "width" | "height" | "rotor" | "tailRotor" | "mass";
type FormDimension =
  | "noseAheadRatio" | "shoulderBehindRatio" | "cabinBackRatio" | "skidAheadRatio"
  | "finRatio" | "floorRatio" | "roofRatio" | "boomRatio" | "chinRatio" | "noseTopRatio"
  | "noseHalfRatio" | "boomHalfRatio" | "boomTaperRatio" | "treadRatio"
  | "hubRadius" | "mastRadius" | "skidRadius" | "mainChord" | "tailChord"
  | "bladeThickness" | "tailHubOffset" | "finThickness";
type Colored = "body" | "trim" | "blades" | "glass" | "seats" | "controls" | "skids";

export interface IHelicopterBuild {
  readonly mainRotor: { readonly blades: number; readonly pitch: number };
  readonly tailRotor: { readonly blades: number; readonly left: number; readonly right: number; readonly gearing: number; readonly shaft: number };
  readonly trailing: number;
  readonly thickest: number;
  readonly engine: number;
  readonly skin: number;
  readonly glass: number;
  readonly waist: number;
  readonly crossTube: number;
  readonly door: { readonly ahead: number; readonly front: number; readonly post: number; readonly rear: number; readonly sill: number; readonly header: number; readonly play: number; readonly rail: number; readonly swing: number };
  readonly handle: { readonly proud: number; readonly height: number; readonly length: number; readonly below: number; readonly inset: number };
  readonly seat: { readonly across: number; readonly width: number; readonly depth: number; readonly height: number; readonly cushion: number; readonly base: number; readonly back: number; readonly backThickness: number; readonly frontBehind: number; readonly rearBehind: number };
  readonly cyclic: { readonly ahead: number; readonly height: number; readonly reach: number; readonly radius: number; readonly grip: number; readonly pitch: number; readonly roll: number };
  readonly collective: { readonly beside: number; readonly height: number; readonly behind: number; readonly length: number; readonly grip: number; readonly radius: number; readonly rod: number; readonly raise: number };
  readonly pedals: { readonly ahead: number; readonly height: number; readonly apart: number; readonly width: number; readonly tall: number; readonly thickness: number; readonly travel: number };
  readonly console: { readonly ahead: number; readonly width: number; readonly height: number; readonly depth: number; readonly base: number };
}

export interface IHelicopterPartInput extends Readonly<Partial<Record<FormDimension, number>>> {
  readonly sizes?: "published" | "specimen";
  readonly length?: E;
  readonly width?: E;
  readonly height?: E;
  readonly rotor?: E;
  readonly tailRotor?: E;
  readonly mass?: E;
  readonly form?: Readonly<Partial<Record<FormDimension, number>>>;
  readonly build?: DeepPartial<IHelicopterBuild>;
  readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
}

interface IData {
  readonly colors: Readonly<Record<Colored, string>>;
  readonly reference: Readonly<Record<DrawnDimension, number> & Record<FormDimension, number>>;
  readonly build: Readonly<IHelicopterBuild>;
}

const SIDES = [["left", 1], ["right", -1]] as const;
const BALANCED = "A rotor's blades balance each other.";
const CLEAR_OPACITY = 0.3;

const half = (v: E): E => AutoMovieArchetypeMeasure.product([0.5, v]);
const prod = (...vs: [E, E, ...E[]]): E => AutoMovieArchetypeMeasure.product(vs);
const sum = (...vs: [E, E, ...E[]]): E => AutoMovieArchetypeMeasure.sum(vs);
const diff = (a: E, b: E): E => AutoMovieArchetypeMeasure.difference(a, b);
const neg = (v: E): E => AutoMovieArchetypeMeasure.product([-1, v]);
const idFrame = (xyz: Pt = [0, 0, 0]): IAutoMoviePartPort["frame"] => AutoMovieArchetypeLocalFrame.turns(xyz, []);
const anchor = (xyz: Pt) => ({ part: null, offset: { x: xyz[0], y: xyz[1], z: xyz[2] } });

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

/** Declare a light helicopter whose gearbox turns both rotors and whose levers and pedals turn their blades. */
export function declareHelicopterPart(params: IHelicopterPartInput = {}, data: IData): IAutoMoviePartAssembly {
  const colors: Readonly<Record<Colored, string>> = { ...data.colors, ...params.colors };
  const build: IHelicopterBuild = mergeBuild(data.build, params.build);
  const { mainRotor, tailRotor: rear, skin, glass, door, handle, seat, cyclic, collective, pedals, console: desk } = build;
  const ref = data.reference;
  const ratio = (name: FormDimension): number => params.form?.[name] ?? params[name] ?? ref[name];

  const length: E = params.length ?? ref.length;
  const width: E = params.width ?? ref.width;
  const height: E = params.height ?? ref.height;
  const rotor: E = params.rotor ?? ref.rotor;
  const tailRotor: E = params.tailRotor ?? ref.tailRotor;
  const totalKg: E = params.mass ?? ref.mass;
  const drawings = params.drawings;

  const mainBlades = { name: "mainBlades", value: mainRotor.blades, least: 2, reason: BALANCED };
  const tailBlades = { name: "tailBlades", value: rear.blades, least: 2, reason: BALANCED };

  const tail = sum(half(rotor), neg(length), half(tailRotor));
  const nose = prod(ratio("noseAheadRatio"), length);
  const shoulder = diff(nose, prod(ratio("shoulderBehindRatio"), length));
  const back = neg(prod(ratio("cabinBackRatio"), length));
  const stern = diff(back, build.engine);
  const toe = diff(nose, prod(ratio("skidAheadRatio"), length));
  const heel = sum(back, build.crossTube * ratio("skidRadius"));

  const floor = prod(ratio("floorRatio"), height);
  const roof = prod(ratio("roofRatio"), height);
  const boom = prod(ratio("boomRatio"), height);
  const ground = sum(floor, skin);
  const waist = sum(floor, prod(build.waist, diff(roof, floor)));
  const low = sum(floor, door.sill);
  const high = diff(roof, door.header);
  const chin = sum(floor, prod(ratio("chinRatio"), diff(roof, floor)));
  const brim = sum(floor, prod(ratio("noseTopRatio"), diff(roof, floor)));

  const halfW = half(width);
  const inside = diff(halfW, skin);
  const boomHalf = prod(ratio("boomHalfRatio"), halfW);
  const boomTip = prod(ratio("boomTaperRatio"), boomHalf);
  const track = prod(0.5 * ratio("treadRatio"), width);
  const noseHalf = prod(ratio("noseHalfRatio"), halfW);
  const fin = prod(ratio("finRatio"), length);

  const hub: Pt = [0, diff(height, ratio("hubRadius")), 0];
  const tailHub: Pt = [sum(boomTip, ratio("tailHubOffset")), boom, tail];
  const seatTop = sum(ground, seat.height);
  const front = diff(shoulder, door.ahead);
  const rows = [
    ["Front", front, door.front, diff(front, seat.frontBehind)],
    ["Rear", diff(diff(front, door.front), door.post), door.rear, diff(diff(diff(front, door.front), door.post), seat.rearBehind)],
  ] as const;
  const brow = rows[0][3];
  const foot: Pt = [0, ground, sum(brow, cyclic.ahead)];
  const crown = sum(ground, cyclic.height);
  const reverse = (-pedals.travel * rear.right) / rear.left;

  const aluM = (share: number, color = colors.body): AutoMovieArchetypeMatter.Matter => ({
    ...AutoMovieArchetypeMatter.shared("aluminium"),
    color,
    weight: { type: "allocated", share },
  });
  const glassM = (share: number): AutoMovieArchetypeMatter.Matter => ({
    ...AutoMovieArchetypeMatter.shared("acrylic"),
    color: colors.glass,
    opacity: CLEAR_OPACITY,
    weight: { type: "allocated", share },
  });
  const steelM = (share: number): AutoMovieArchetypeMatter.Matter => ({
    ...AutoMovieArchetypeMatter.shared("steel"),
    color: colors.trim,
    weight: { type: "allocated", share },
  });
  const foamM = (share: number): AutoMovieArchetypeMatter.Matter => ({
    ...AutoMovieArchetypeMatter.shared("polyurethaneFoam"),
    color: colors.seats,
    weight: { type: "allocated", share },
  });
  const rubberM = (share: number): AutoMovieArchetypeMatter.Matter => ({
    ...AutoMovieArchetypeMatter.shared("rubber"),
    color: colors.controls,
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
  const channels: IAutoMovieModelDeclaration.IBind<IAutoMovieRigChannel, string>[] = [];
  const couplings: IAutoMovieModelDeclaration.IBind<IAutoMovieModelCoupling, string>[] = [];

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

  const block = (owner: string, key: string, a: Pt, b: Pt, matter: AutoMovieArchetypeMatter.Matter) =>
    addLeaf(
      owner,
      key,
      { type: "box", width: diff(b[0], a[0]), height: diff(b[1], a[1]), depth: diff(b[2], a[2]) },
      matter,
      idFrame([half(sum(a[0], b[0])), half(sum(a[1], b[1])), half(sum(a[2], b[2]))]),
    );

  // Fuselage floor, roof, engine bay, tapered tailboom, fin, mast, nose, windshield, console.
  block("body", "floor", [neg(inside), floor, back], [inside, ground, shoulder], aluM(25));
  block("body", "roof", [neg(inside), diff(roof, skin), back], [inside, roof, shoulder], aluM(15));
  block("body", "engineBay", [neg(halfW), floor, stern], [halfW, roof, back], aluM(330));
  addLeaf(
    "body",
    "tailboom",
    {
      type: "tube",
      stations: [
        { y: 0, outer: boomHalf, inner: diff(boomHalf, skin) },
        { y: diff(stern, tail), outer: boomTip, inner: diff(boomTip, skin) },
      ],
    },
    aluM(35),
    AutoMovieArchetypeLocalFrame.facing([0, boom, stern], [0, 0, -1]),
  );
  block("body", "fin", [-0.5 * ratio("finThickness"), diff(boom, fin), tail], [0.5 * ratio("finThickness"), sum(boom, fin), sum(tail, half(fin))], aluM(5));
  addLeaf("body", "mast", { type: "tube", stations: [{ y: 0, outer: ratio("mastRadius"), inner: 0 }, { y: diff(hub[1], roof), outer: ratio("mastRadius"), inner: 0 }] }, steelM(35), idFrame([0, roof, 0]));
  addLeaf("body", "belly", { type: "strut", from: anchor([0, floor, shoulder]), to: anchor([0, chin, nose]), radius: half(skin) }, aluM(6));
  block("body", "nosePlate", [neg(noseHalf), chin, diff(nose, skin)], [noseHalf, half(sum(chin, brim)), nose], aluM(4));
  block("body", "nosePane", [neg(noseHalf), half(sum(chin, brim)), diff(nose, glass)], [noseHalf, brim, nose], glassM(3));
  addLeaf("body", "windshield", { type: "strut", from: anchor([0, brim, nose]), to: anchor([0, roof, shoulder]), radius: half(glass) }, glassM(7));
  addLeaf("body", "console", { type: "box", width: desk.width, height: desk.height, depth: desk.depth }, aluM(20, colors.trim), idFrame([0, sum(floor, desk.base + 0.5 * desk.height), sum(brow, desk.ahead + 0.5 * desk.depth)]));

  // Main body site alias for cabin compatibility.
  frameSites.body!.cabin = AutoMovieArchetypeContact.seat({ frame: idFrame([0, seatTop, brow]), width: seat.width, depth: seat.depth });
  pubSites.cabin = AutoMovieArchetypePart.ref("body", "cabin");

  // Side walls, doors, seats, skids, collectives, pedals, cyclic grips.
  const doors: string[] = [];
  const pads: Record<"left" | "right", { name: string; at: Pt }[]> = { left: [], right: [] };
  const cyclicHorns: Pt[] = [];
  for (const [side, sign] of SIDES) {
    const wall = (key: string, base: E, head: E, from: E, to: E, share: number) =>
      addLeaf(
        "body",
        key,
        { type: "box", width: skin, height: diff(head, base), depth: diff(to, from) },
        aluM(share),
        idFrame([prod(sign, diff(halfW, 0.5 * skin)), half(sum(base, head)), half(sum(from, to))]),
      );
    const [first, second] = rows;
    wall(`${side}Sill`, floor, low, back, shoulder, 6);
    wall(`${side}Header`, high, roof, back, shoulder, 6);
    wall(`${side}Pillar`, low, high, front, shoulder, 1);
    wall(`${side}Post`, low, high, second[1], diff(first[1], first[2]), 1);
    wall(`${side}Quarter`, low, high, back, diff(second[1], second[2]), 1);

    for (const [row, hinge, dw, edge] of rows) {
      const name = `${side}${row}Door`;
      doors.push(name);
      const rearZ = diff(hinge, dw);
      const midZ = half(sum(rearZ, hinge));
      const plateX = prod(sign, diff(halfW, 0.5 * skin));
      const insideX = diff(halfW, skin);
      const dFrame = AutoMovieArchetypeLocalFrame.facing([prod(sign, halfW), half(sum(low, high)), diff(hinge, door.play)], [0, -sign, 0], [0, 0, -1]);
      frames.body![`${name}Pivot`] = AutoMovieArchetypeLocalFrame.port(dFrame, "support");
      frames[name] = { root: AutoMovieArchetypeLocalFrame.port(dFrame, "base") };
      addLeaf(name, "leaf", { type: "box", width: skin, height: diff(diff(waist, low), door.play), depth: dw - 2 * door.play }, aluM(5), idFrame([plateX, half(sum(sum(low, door.play), waist)), midZ]));
      addLeaf(name, "window", { type: "box", width: glass, height: diff(diff(high, waist), door.play), depth: dw - 2 * door.play }, glassM(2), idFrame([plateX, half(diff(sum(waist, high), door.play)), midZ]));
      const outerGripAt: Pt = [prod(sign, sum(halfW, 0.5 * handle.proud)), diff(waist, handle.below), sum(rearZ, handle.inset)];
      const innerPullAt: Pt = [prod(sign, diff(insideX, 0.5 * handle.proud)), diff(waist, handle.below), sum(rearZ, handle.inset)];
      addLeaf(name, "handle", { type: "box", width: handle.proud, height: handle.height, depth: handle.length }, aluM(0.2, colors.trim), idFrame(outerGripAt));
      addLeaf(name, "pull", { type: "box", width: handle.proud, height: handle.height, depth: handle.length }, aluM(0.2, colors.trim), idFrame(innerPullAt));
      frameSites[name] = {
        [`${name}Grip`]: AutoMovieArchetypeContact.grip({ frame: AutoMovieArchetypeLocalFrame.facing(outerGripAt, [sign, 0, 0], [0, 0, 1]), length: handle.length, radius: 0.5 * handle.height }),
        [`${name}Pull`]: AutoMovieArchetypeContact.grip({ frame: AutoMovieArchetypeLocalFrame.facing(innerPullAt, [-sign, 0, 0], [0, 0, 1]), length: handle.length, radius: 0.5 * handle.height }),
      };
      pubSites[`${name}Grip`] = AutoMovieArchetypePart.ref(name, `${name}Grip`);
      pubSites[`${name}Pull`] = AutoMovieArchetypePart.ref(name, `${name}Pull`);
      joins[name] = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", `${name}Pivot`), AutoMovieArchetypePart.ref(name, "root"), [0, door.swing]);
      controls[name] = { joint: name };

      const rel = AutoMovieArchetypeCoupling.release(`${name}Release`);
      channels.push(rel);
      controls[rel.id] = { channel: rel.id };
      couplings.push(AutoMovieArchetypeCoupling.hold({ id: `${name}Catch`, held: name, at: 0, while: [{ by: rel.id, from: 0, to: 0 }] }));

      frameSites.body![`${side}${row}SillEdge`] = AutoMovieArchetypeContact.edge({
        frame: AutoMovieArchetypeLocalFrame.facing([prod(sign, halfW), low, diff(hinge, 0.5 * dw)], [0, 1, 0], [0, 0, -sign]),
        length: dw,
      });
      pubSites[`${side}${row}SillEdge`] = AutoMovieArchetypePart.ref("body", `${side}${row}SillEdge`);

      const sx = sign * seat.across;
      const smid = diff(edge, 0.5 * seat.depth);
      addLeaf("body", `${side}${row}SeatCushion`, { type: "box", width: seat.width, height: seat.cushion, depth: seat.depth }, foamM(6), idFrame([sx, diff(seatTop, 0.5 * seat.cushion), smid]));
      addLeaf("body", `${side}${row}SeatBase`, { type: "box", width: seat.base, height: seat.height - seat.cushion, depth: seat.base }, aluM(4, colors.trim), idFrame([sx, diff(seatTop, 0.5 * (seat.height + seat.cushion)), smid]));
      addLeaf("body", `${side}${row}SeatBack`, { type: "box", width: seat.width, height: seat.back + seat.cushion, depth: seat.backThickness }, foamM(5), idFrame([sx, sum(seatTop, 0.5 * (seat.back - seat.cushion)), diff(edge, seat.depth + 0.5 * seat.backThickness)]));
      frameSites.body![`${side}${row}Seat`] = AutoMovieArchetypeContact.seat({ frame: idFrame([sx, seatTop, edge]), width: seat.width, depth: seat.depth });
      pubSites[`${side}${row}Seat`] = AutoMovieArchetypePart.ref("body", `${side}${row}Seat`);
    }

    // Skids & cross tubes.
    const skidR = ratio("skidRadius");
    addLeaf("body", `${side}Skid`, { type: "tube", stations: [{ y: 0, outer: skidR, inner: 0 }, { y: diff(toe, back), outer: skidR, inner: 0 }] }, aluM(10, colors.skids), AutoMovieArchetypeLocalFrame.facing([prod(sign, track), skidR, back], [0, 0, 1]));
    frameSites.body![`${side}Skid`] = AutoMovieArchetypeContact.point({ frame: idFrame([prod(sign, track), 0, 0]) });
    pubSites[`${side}Skid`] = AutoMovieArchetypePart.ref("body", `${side}Skid`);
    for (const [cross, cz] of [["Front", shoulder], ["Rear", heel]] as const) {
      addLeaf("body", `${side}${cross}CrossTube`, { type: "strut", from: anchor([prod(sign, track), skidR, cz]), to: anchor([prod(sign, halfW), floor, cz]), radius: skidR }, aluM(4, colors.skids));
    }

    // Collective levers.
    const cx = sign * seat.across + 0.5 * seat.width + collective.beside;
    const cPivot: Pt = [cx, sum(ground, collective.height), diff(brow, collective.behind)];
    const cNeck: Pt = [cx, cPivot[1], sum(cPivot[2], collective.length - collective.grip)];
    const cFrame = AutoMovieArchetypeLocalFrame.facing(cPivot, [-1, 0, 0], [0, 0, 1]);
    const cName = `${side}Collective`;
    frames.body![`${cName}Pivot`] = AutoMovieArchetypeLocalFrame.port(cFrame, "support");
    frames[cName] = { root: AutoMovieArchetypeLocalFrame.port(cFrame, "base") };
    addLeaf(cName, "rod", { type: "tube", stations: [{ y: 0, outer: collective.rod, inner: 0 }, { y: collective.length - collective.grip, outer: collective.rod, inner: 0 }] }, aluM(0.6, colors.controls), AutoMovieArchetypeLocalFrame.facing(cPivot, [0, 0, 1]));
    addLeaf(cName, "grip", { type: "tube", stations: [{ y: 0, outer: collective.radius, inner: 0 }, { y: collective.grip, outer: collective.radius, inner: 0 }] }, rubberM(0.2), AutoMovieArchetypeLocalFrame.facing(cNeck, [0, 0, 1]));
    frameSites[cName] = {
      [`${cName}Grip`]: AutoMovieArchetypeContact.grip({ frame: AutoMovieArchetypeLocalFrame.facing([cx, cNeck[1], sum(cNeck[2], 0.5 * collective.grip)], [0, 1, 0], [0, 0, 1]), length: collective.grip, radius: collective.radius }),
    };
    pubSites[`${cName}Grip`] = AutoMovieArchetypePart.ref(cName, `${cName}Grip`);
    joins[cName] = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", `${cName}Pivot`), AutoMovieArchetypePart.ref(cName, "root"), [0, collective.raise], side === "right" ? undefined : { drive: "follower" });
    controls[cName] = { joint: cName };

    // Anti-torque pedals.
    for (const [pedal, way] of SIDES) {
      const pAt: Pt = [sign * seat.across + 0.5 * way * pedals.apart, sum(ground, pedals.height), sum(brow, pedals.ahead)];
      pads[pedal].push({ name: `${side}Seat${pedal === "left" ? "Left" : "Right"}Pedal`, at: pAt });
    }
    cyclicHorns.push([sign * cyclic.reach, diff(crown, cyclic.grip), foot[2]]);
  }

  frameSites.body!.tail = AutoMovieArchetypeContact.point({ frame: idFrame(tailHub) });
  pubSites.tail = AutoMovieArchetypePart.ref("body", "tail");

  // Main & tail rotors.
  const mrFrame = AutoMovieArchetypeLocalFrame.facing(hub, [0, 1, 0], [1, 0, 0]);
  frames.body!.mainRotorPivot = AutoMovieArchetypeLocalFrame.port(mrFrame, "support");
  frames.mainRotor = { root: AutoMovieArchetypeLocalFrame.port(mrFrame, "base") };
  addLeaf("mainRotor", "hub", { type: "sphere", radius: ratio("hubRadius") }, steelM(30), idFrame(hub));
  joins.mainRotor = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", "mainRotorPivot"), AutoMovieArchetypePart.ref("mainRotor", "root"), "endless");
  controls.mainRotor = { joint: "mainRotor" };

  const trFrame = AutoMovieArchetypeLocalFrame.facing(tailHub, [1, 0, 0], [0, 1, 0]);
  frames.body!.tailRotorPivot = AutoMovieArchetypeLocalFrame.port(trFrame, "support");
  frames.tailRotor = { root: AutoMovieArchetypeLocalFrame.port(trFrame, "base") };
  addLeaf("tailRotor", "shaft", { type: "tube", stations: [{ y: 0, outer: rear.shaft, inner: 0 }, { y: ratio("tailHubOffset"), outer: rear.shaft, inner: 0 }] }, steelM(4), AutoMovieArchetypeLocalFrame.facing([boomTip, boom, tail], [1, 0, 0]));
  joins.tailRotor = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", "tailRotorPivot"), AutoMovieArchetypePart.ref("tailRotor", "root"), "endless", { drive: "follower" });
  controls.tailRotor = { joint: "tailRotor" };

  // Cyclic stick (pitch -> roll) with both grips.
  const cpFrame = AutoMovieArchetypeLocalFrame.facing(foot, [1, 0, 0], [0, 0, 1]);
  frames.body!.cyclicPitchPivot = AutoMovieArchetypeLocalFrame.port(cpFrame, "support");
  frames.cyclicPitch = { root: AutoMovieArchetypeLocalFrame.port(cpFrame, "base") };
  addLeaf("cyclicPitch", "stick", { type: "tube", stations: [{ y: 0, outer: cyclic.radius, inner: 0 }, { y: cyclic.height, outer: cyclic.radius, inner: 0 }] }, aluM(0.8, colors.controls), idFrame(foot));
  joins.cyclicPitch = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", "cyclicPitchPivot"), AutoMovieArchetypePart.ref("cyclicPitch", "root"), [-cyclic.pitch, cyclic.pitch]);
  controls.cyclicPitch = { joint: "cyclicPitch" };

  const crFrame = AutoMovieArchetypeLocalFrame.facing([0, crown, foot[2]], [0, 0, -1], [1, 0, 0]);
  frames.cyclicPitch!.cyclicRollPivot = AutoMovieArchetypeLocalFrame.port(crFrame, "support");
  frames.cyclicRoll = { root: AutoMovieArchetypeLocalFrame.port(crFrame, "base") };
  addLeaf("cyclicRoll", "bar", { type: "tube", stations: [{ y: 0, outer: cyclic.radius, inner: 0 }, { y: 2 * cyclic.reach, outer: cyclic.radius, inner: 0 }] }, aluM(0.6, colors.controls), AutoMovieArchetypeLocalFrame.facing([-cyclic.reach, crown, foot[2]], [1, 0, 0]));
  frameSites.cyclicRoll = {};
  SIDES.forEach(([side], idx) => {
    const hPt = cyclicHorns[idx]!;
    addLeaf("cyclicRoll", side, { type: "tube", stations: [{ y: 0, outer: cyclic.radius, inner: 0 }, { y: cyclic.grip, outer: cyclic.radius, inner: 0 }] }, rubberM(0.2), idFrame(hPt));
    frameSites.cyclicRoll![`${side}CyclicGrip`] = AutoMovieArchetypeContact.grip({
      frame: AutoMovieArchetypeLocalFrame.facing([hPt[0], diff(crown, 0.5 * cyclic.grip), hPt[2]], [0, 0, -1], [0, 1, 0]),
      length: cyclic.grip,
      radius: cyclic.radius,
    });
    pubSites[`${side}CyclicGrip`] = AutoMovieArchetypePart.ref("cyclicRoll", `${side}CyclicGrip`);
  });
  joins.cyclicRoll = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("cyclicPitch", "cyclicRollPivot"), AutoMovieArchetypePart.ref("cyclicRoll", "root"), [-cyclic.roll, cyclic.roll]);
  controls.cyclicRoll = { joint: "cyclicRoll" };

  // Sliding pedals.
  for (const [side, way] of SIDES) {
    const pName = `${side}Pedal`;
    const pFrame = AutoMovieArchetypeLocalFrame.facing([0, ground, sum(brow, pedals.ahead)], [0, 0, way], [1, 0, 0]);
    frames.body![`${pName}Pivot`] = AutoMovieArchetypeLocalFrame.port(pFrame, "support");
    frames[pName] = { root: AutoMovieArchetypeLocalFrame.port(pFrame, "base") };
    frameSites[pName] = {};
    for (const item of pads[side]) {
      addLeaf(pName, item.name, { type: "box", width: pedals.width, height: pedals.tall, depth: pedals.thickness }, aluM(0.4, colors.controls), idFrame([item.at[0], item.at[1], sum(item.at[2], 0.5 * pedals.thickness)]));
      frameSites[pName]![item.name] = AutoMovieArchetypeContact.pad({ frame: AutoMovieArchetypeLocalFrame.facing(item.at, [0, 0, -1], [-1, 0, 0]), width: pedals.width, depth: pedals.tall });
      pubSites[item.name] = AutoMovieArchetypePart.ref(pName, item.name);
    }
    joins[pName] = AutoMovieArchetypePart.slide(AutoMovieArchetypePart.ref("body", `${pName}Pivot`), AutoMovieArchetypePart.ref(pName, "root"), [reverse, pedals.travel], side === "left" ? undefined : { drive: "follower" });
    controls[pName] = { joint: pName };
  }

  // Follower couplings for gearbox, left collective, and right pedal.
  couplings.push(
    AutoMovieArchetypeCoupling.follow({ id: "tailRotorFollowsMain", leader: "mainRotor", follower: "tailRotor" }, rear.gearing),
    AutoMovieArchetypeCoupling.follow({ id: "leftCollectiveFollowsRight", leader: "rightCollective", follower: "leftCollective" }, 1),
    AutoMovieArchetypeCoupling.follow({ id: "rightPedalFollowsLeft", leader: "leftPedal", follower: "rightPedal" }, 1),
  );

  // Counted rotor blade groups with pitch follower couplings.
  const bladeGroup = (
    name: string,
    owner: string,
    axis: "x" | "y",
    pivot: Pt,
    count: { readonly name: string; readonly value: number; readonly least: number; readonly reason: string },
    lengthE: E,
    chord: number,
    thickness: number,
    weight: number,
    range: readonly [number, number],
    leader: string,
    rowsTable: readonly (readonly [number, number])[],
  ): IAutoMoviePartAssembly.IGroup => {
    const key = `${name}{blade}`;
    const idx: E = { dimension: "{blade}" };
    const azimuth = AutoMovieArchetypeMeasure.ratio(prod(360, idx), count.value);
    const bladeLeaf = AutoMovieArchetypePart.leaf({
      element: { ...aluM(weight, colors.blades), shape: { type: "box", width: thickness, height: lengthE, depth: chord } },
      ports: {
        root: AutoMovieArchetypeLocalFrame.port(idFrame([0, prod(-0.5, lengthE), 0]), "base"),
        tip: AutoMovieArchetypeLocalFrame.port(idFrame([0, half(lengthE), 0]), "support"),
        edge: AutoMovieArchetypeLocalFrame.port(idFrame([0, half(lengthE), 0.5 * chord]), "support"),
      },
    });
    const baseTurn = axis === "y"
      ? AutoMovieArchetypeLocalFrame.turns(pivot, [{ axis: "y", degrees: azimuth }, { axis: "z", degrees: -90 }])
      : AutoMovieArchetypeLocalFrame.turns(pivot, [{ axis: "x", degrees: azimuth }]);
    return {
      index: "blade",
      count,
      each: {
        uses: { [key]: AutoMovieArchetypePart.use(bladeLeaf) },
        childPorts: { [owner]: { [`${key}Mount`]: AutoMovieArchetypeLocalFrame.port(baseTurn, "support") } },
        joins: { [key]: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref(owner, `${key}Mount`), AutoMovieArchetypePart.ref(key, "root"), range, { drive: "follower" }) },
        controls: { [key]: { joint: key } },
        ports: { [`${key}Tip`]: AutoMovieArchetypePart.ref(key, "tip"), [`${key}Edge`]: AutoMovieArchetypePart.ref(key, "edge") },
        rig: {
          couplings: [{
            type: "table",
            id: `${key}Pitch`,
            leader: { of: leader },
            follower: { of: key },
            rows: rowsTable.map(([l, f]) => ({ leader: l, follower: f })),
          }],
        },
      },
    };
  };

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
    groups: [
      bladeGroup(
        "mainBlade", "mainRotor", "y", hub, mainBlades, half(rotor),
        ratio("mainChord"), ratio("bladeThickness"), 25, [0, mainRotor.pitch],
        "rightCollective", [[0, 0], [collective.raise, mainRotor.pitch]],
      ),
      bladeGroup(
        "tailBlade", "tailRotor", "x", tailHub, tailBlades, half(tailRotor),
        ratio("tailChord"), ratio("bladeThickness"), 1.5, [-rear.right, rear.left],
        "leftPedal", [[reverse, -rear.right], [0, 0], [pedals.travel, rear.left]],
      ),
    ],
    rig: {
      channels,
      couplings,
      symmetries: [
        AutoMovieArchetypeLocalFrame.mirrorSides({
          id: "sides",
          across: "x",
          opposed: ["cyclicRoll", "leftPedal", "rightPedal"],
          pairs: [
            ...["Front", "Rear"].flatMap((row) =>
              ["Door", "DoorGrip", "DoorPull", "DoorRelease", "SillEdge", "Seat"].map((n) => [`left${row}${n}`, `right${row}${n}`] as const),
            ),
            ["leftCyclicGrip", "rightCyclicGrip"],
            ["leftCollective", "rightCollective"],
            ["leftCollectiveGrip", "rightCollectiveGrip"],
            ["leftPedal", "rightPedal"],
            ["leftSeatLeftPedal", "rightSeatRightPedal"],
            ["leftSeatRightPedal", "rightSeatLeftPedal"],
          ],
        }),
      ],
    },
    totalKg,
  });
}
