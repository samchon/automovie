import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartFixed,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeCoupling } from "../../../primitives/physics/AutoMovieArchetypeCoupling";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeDrumKit } from "../../../templates/music/AutoMovieArchetypeDrumKit";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Point = readonly [Measure, Measure, Measure];
type Place = readonly [Measure, Measure];
type Site = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>;
type Matter = ReturnType<typeof AutoMovieArchetypeMatter.weighed>;

const INCH: number = AutoMovieArchetypeUnits.INCH;
const IDENTITY_FRAME = AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], [0, 0, 0, 1]);
const WOOD = AutoMovieArchetypeMatter.weighed("wood");
const PLASTIC = AutoMovieArchetypeMatter.weighed("plastic");
const STEEL = AutoMovieArchetypeMatter.weighed("steel");
const ALUMINIUM = AutoMovieArchetypeMatter.weighed("aluminium");
const FABRIC = AutoMovieArchetypeMatter.weighed("fabric");
const LEATHER = AutoMovieArchetypeMatter.weighed("leather");
const RUBBER = AutoMovieArchetypeMatter.weighed("rubber");

/** A seated drum kit for a right-handed drummer facing `+Z`, bass batter head at `Z = 0`. */
export function declareDrumKitPart(params: AutoMovieArchetypeDrumKit.IPartParams = {}): IAutoMoviePartAssembly {
  const b: AutoMovieArchetypeDrumKit.IBuild = {
    beater: params.build?.beater ?? { axle: 0.175, rod: 0.345, head: 0.18, gearing: 3.5, bar: 0.6, wire: 0.5 },
    cymbal: params.build?.cymbal ?? { bow: 0.01, bell: [{ up: 0, wide: 0.24 }, { up: 0.025, wide: 0.18 }, { up: 0.04, wide: 0.1 }], tilt: 5, felt: { stiffness: 0.5, damping: 0.01, friction: 0.002 }, struck: 0.36 },
    drum: params.build?.drum ?? { shell: 0.02, skin: 0.03, hoop: { wide: 1.04, height: 0.08, proud: 0.02 } },
    pedal: params.build?.pedal ?? { plate: 0.4, thickness: 0.05, bevel: 0.01, frame: 0.48, rail: 0.04, heel: 0.12, behind: 0.02, toe: 1.05, under: 0.9 },
    stand: params.build?.stand ?? { leg: 0.7, bore: 0.6, spike: 0.4, felt: 0.25, feltWide: 2, nut: { width: 1, height: 0.5 }, overHung: 2.5, overHiHat: 3, overPedal: 0.15 },
    feet: params.build?.feet ?? { throne: 0.2, snare: 0.2, cymbal: 0.6 },
    headings: params.build?.headings ?? { throne: [60, 180, 300], snare: [0, 120, 240], floorTom: [60, 180, 300], hiHat: [0, 90, 270], rideCymbal: [0, 120, 240], crashCymbal: [60, 180, 300] },
    seat: params.build?.seat ?? { height: 0.2, edge: 0.92, bevel: 0.03 },
    legs: params.build?.legs ?? { throne: 0.5, snare: 0.45, floorTom: 0.52 },
    spurs: params.build?.spurs ?? { along: 0.8, out: 0.55 },
  };
  const throneHeight: Measure = params.throneHeight ?? 0.5;
  const throneDiameter: Measure = params.throneDiameter ?? 0.34;
  const bassDiameter: Measure = params.bassDiameter ?? 22 * INCH;
  const bassDepth: Measure = params.bassDepth ?? 17 * INCH;
  const snareDiameter: Measure = params.snareDiameter ?? 14 * INCH;
  const snareDepth: Measure = params.snareDepth ?? 5.5 * INCH;
  const snareHeight: Measure = params.snareHeight ?? 0.65;
  const tomDiameter: Measure = params.tomDiameter ?? 12 * INCH;
  const tomDepth: Measure = params.tomDepth ?? 8 * INCH;
  const tomHeight: Measure = params.tomHeight ?? 0.82;
  const floorTomDiameter: Measure = params.floorTomDiameter ?? 16 * INCH;
  const floorTomDepth: Measure = params.floorTomDepth ?? 15 * INCH;
  const hiHatDiameter: Measure = params.hiHatDiameter ?? 0.36;
  const hiHatHeight: Measure = params.hiHatHeight ?? 0.85;
  const hiHatGap: Measure = params.hiHatGap ?? 0.05;
  const cymbalDiameter: Measure = params.cymbalDiameter ?? 0.5;
  const rideHeight: Measure = params.rideHeight ?? 1;
  const crashHeight: Measure = params.crashHeight ?? 1.15;
  const pedalLength: Measure = params.pedalLength ?? 0.28;
  const pedalHeight: Measure = params.pedalHeight ?? 0.07;
  const pedalTravel: Measure = params.pedalTravel ?? 12;
  const standDiameter: Measure = params.standDiameter ?? 0.024;
  const standSpread: Measure = params.standSpread ?? 0.2;
  const snareSide: Measure = params.snareSide ?? 0.27;
  const snareBack: Measure = params.snareBack ?? 0.27;
  const tomSide: Measure = params.tomSide ?? 0.19;
  const tomFront: Measure = params.tomFront ?? 0.21;
  const floorTomSide: Measure = params.floorTomSide ?? 0.45;
  const floorTomBack: Measure = params.floorTomBack ?? 0.27;
  const hiHatSide: Measure = params.hiHatSide ?? 0.6;
  const hiHatBack: Measure = params.hiHatBack ?? 0.27;
  const rideSide: Measure = params.rideSide ?? 0.6;
  const rideFront: Measure = params.rideFront ?? 0.12;
  const crashSide: Measure = params.crashSide ?? 0.48;
  const crashFront: Measure = params.crashFront ?? 0.45;
  const throneBack: Measure = params.throneBack ?? 0.6;
  const kg: number | undefined = params.kg ?? (Object.keys(params).length === 0 ? 30 : undefined);
  const w = (d: number) => (kg === undefined ? { type: "density" as const, kgPerM3: d } : { type: "allocated" as const, density: d });

  const sum = (...t: Measure[]): Measure => (t.length === 1 ? t[0]! : AutoMovieArchetypeMeasure.sum([t[0]!, t[1]!, ...t.slice(2)]));
  const sub = (a: Measure, c: Measure): Measure => AutoMovieArchetypeMeasure.difference(a, c);
  const mul = (...f: Measure[]): Measure => (f.length === 1 ? f[0]! : AutoMovieArchetypeMeasure.product([f[0]!, f[1]!, ...f.slice(2)]));
  const neg = (v: Measure): Measure => mul(-1, v);

  const press = AutoMovieArchetypeMeasure.ratio(hiHatGap, pedalTravel);
  const gap = mul(press, pedalTravel);
  const pole = mul(0.5, standDiameter);
  const spike = mul(b.stand.spike, pole);
  const bore = mul(b.stand.bore, pole);
  const leg = mul(b.stand.leg, pole);
  const felt = mul(b.stand.felt, standDiameter);

  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {};
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};
  const ports: Record<string, IAutoMoviePartRef> = { base: AutoMovieArchetypePart.ref("body", "base") };
  const sites: Record<string, IAutoMoviePartRef> = {};
  const frames: Record<string, { ports: Record<string, IAutoMoviePartPort>; sites: Record<string, Site> }> = {
    body: { ports: { base: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") }, sites: {} },
  };
  const ensure = (n: string) => (frames[n] ??= { ports: {}, sites: {} });
  const add = (owner: string, key: string, matter: Matter, shape: IAutoMoviePartLeaf["element"]["shape"], frame: ReturnType<typeof AutoMovieArchetypeLocalFrame.quaternion> | ReturnType<typeof AutoMovieArchetypeLocalFrame.facing>, d: number): void => {
    uses[key] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: { ...matter, shape, weight: w(d) },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
    }));
    ensure(owner).ports[`piece:${key}`] = AutoMovieArchetypeLocalFrame.port(frame, "support");
    joins[key] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(owner, `piece:${key}`), AutoMovieArchetypePart.ref(key, "origin"));
  };
  const addRod = (owner: string, key: string, matter: Matter, r: Measure, inner: Measure, len: Measure, frame: ReturnType<typeof AutoMovieArchetypeLocalFrame.quaternion> | ReturnType<typeof AutoMovieArchetypeLocalFrame.facing>, d: number): void => {
    add(owner, key, matter, { type: "tube", stations: [{ y: mul(-0.5, len), outer: r, inner }, { y: mul(0.5, len), outer: r, inner }] }, frame, d);
  };
  const addUpright = (owner: string, key: string, matter: Matter, r: Measure, inner: Measure, [x, z]: Place, from: Measure, to: Measure, d: number): void => {
    addRod(owner, key, matter, r, inner, sub(to, from), AutoMovieArchetypeLocalFrame.quaternion([x, mul(0.5, sum(from, to)), z], [0, 0, 0, 1]), d);
  };
  const addStrut = (owner: string, key: string, matter: Matter, r: Measure, from: Point, to: Point, d: number): void => {
    add(owner, key, matter, { type: "strut", from: { part: null, offset: { x: from[0], y: from[1], z: from[2] } }, to: { part: null, offset: { x: to[0], y: to[1], z: to[2] } }, wall: { from: { outer: r, inner: 0 }, to: { outer: r, inner: 0 } } }, IDENTITY_FRAME, d);
  };
  const addSite = (owner: string, key: string, site: Site): void => {
    ensure(owner).ports[key] = AutoMovieArchetypeLocalFrame.port(site.frame, "support");
    ensure(owner).sites[key] = site;
    ports[key] = AutoMovieArchetypePart.ref(owner, key);
    sites[key] = AutoMovieArchetypePart.ref(owner, key);
  };
  const addLegs = (name: string, [x, z]: Place, joint: Measure, reach: Measure, headings: readonly number[]): void => {
    for (const [idx, h] of headings.entries()) {
      const bName = `${name}Bearing${idx}`;
      ensure("body").ports[`mount:${bName}`] = AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.turns([x, 0, z], [{ axis: "y", degrees: h }]), "support");
      ensure(bName).ports.root = AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base");
      joins[bName] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", `mount:${bName}`), AutoMovieArchetypePart.ref(bName, "root"));
      addStrut(bName, `${name}Leg${idx}`, STEEL, leg, [0, leg, reach], [0, joint, 0], 1420);
      add(bName, `${name}Foot${idx}`, RUBBER, { type: "sphere", radius: leg }, AutoMovieArchetypeLocalFrame.quaternion([0, leg, reach], [0, 0, 0, 1]), 1200);
    }
  };
  const addDrum = (name: string, diam: Measure, dep: Measure, at: Point, laid: boolean): void => {
    const r = mul(0.5, diam);
    const layer = (key: string, matter: Matter, outer: Measure, inner: Measure, from: Measure, to: Measure, d: number): void => {
      const len = mul(sub(to, from), dep);
      const along = mul(0.5, sum(from, to), dep);
      const pos: Point = laid ? [at[0], at[1], sum(at[2], along)] : [at[0], sum(at[1], along), at[2]];
      addRod("body", key, matter, outer, inner, len, laid ? AutoMovieArchetypeLocalFrame.facing(pos, [0, 0, 1], [1, 0, 0]) : AutoMovieArchetypeLocalFrame.quaternion(pos, [0, 0, 0, 1]), d);
    };
    const [low, high] = [
      { skin: [0, b.drum.skin] as const, hoop: [neg(b.drum.hoop.proud), sub(b.drum.hoop.height, b.drum.hoop.proud)] as const },
      { skin: [sub(1, b.drum.skin), 1] as const, hoop: [sub(sum(1, b.drum.hoop.proud), b.drum.hoop.height), sum(1, b.drum.hoop.proud)] as const },
    ];
    const [struck, other] = laid ? [low, high] : [high, low];
    layer(name, WOOD, r, mul(sub(0.5, b.drum.shell), diam), b.drum.skin, sub(1, b.drum.skin), 680);
    layer(`${name}Head`, PLASTIC, r, 0, struck!.skin[0], struck!.skin[1], 30);
    layer(`${name}Resonant`, PLASTIC, r, 0, other!.skin[0], other!.skin[1], 30);
    layer(`${name}Hoop`, STEEL, mul(b.drum.hoop.wide, r), r, struck!.hoop[0], struck!.hoop[1], 1200);
    layer(`${name}ResonantHoop`, STEEL, mul(b.drum.hoop.wide, r), r, other!.hoop[0], other!.hoop[1], 1200);
  };
  const addCymbal = (owner: string, name: string, diam: Measure, [x, z]: Place, face: Measure, up: 1 | -1): void => {
    const bowY = sum(face, mul(up, 0.5, b.cymbal.bow, diam));
    const f = up === 1 ? IDENTITY_FRAME : AutoMovieArchetypeLocalFrame.facing([x, bowY, z], [0, -1, 0], [1, 0, 0]);
    addRod(owner, name, STEEL, mul(0.5, diam), bore, mul(b.cymbal.bow, diam), up === 1 ? AutoMovieArchetypeLocalFrame.quaternion([x, bowY, z], [0, 0, 0, 1]) : f, 1800);
    const bellStations = b.cymbal.bell.map((row) => ({ y: mul(row.up, diam), outer: mul(0.5, row.wide, diam), inner: bore }));
    add(owner, `${name}Bell`, STEEL, { type: "tube", stations: bellStations }, AutoMovieArchetypeLocalFrame.facing([x, sum(face, mul(up, b.cymbal.bow, diam)), z], [0, up, 0], [1, 0, 0]), 1800);
  };
  const crownShare = sum(b.cymbal.bow, b.cymbal.bell.at(-1)!.up);
  const struckSite = ([x, z]: Place, face: Measure, diam: Measure): Site =>
    AutoMovieArchetypeContact.pad({
      frame: AutoMovieArchetypeLocalFrame.facing([x, sum(face, mul(b.cymbal.bow, diam)), sub(z, mul(0.25, sum(1, b.cymbal.bell[0]!.wide), diam))], [0, 1, 0], [1, 0, 0]),
      width: mul(b.cymbal.struck, diam),
      depth: mul(b.cymbal.struck, diam),
      material: "steel",
    });

  const bassAxis = mul(0.5, b.drum.hoop.wide, bassDiameter);
  const snareAt: Place = [snareSide, neg(snareBack)];
  const snareBottom = sub(snareHeight, snareDepth);
  const floorTomAt: Place = [neg(floorTomSide), neg(floorTomBack)];
  const floorTomBottom = sub(snareHeight, floorTomDepth);
  const tomBottom = sub(tomHeight, tomDepth);
  const tomMid = sum(tomBottom, mul(0.5, tomDepth));
  addDrum("bassDrum", bassDiameter, bassDepth, [0, bassAxis, 0], true);
  addDrum("snare", snareDiameter, snareDepth, [snareAt[0], snareBottom, snareAt[1]], false);
  addDrum("tomHigh", tomDiameter, tomDepth, [tomSide, tomBottom, tomFront], false);
  addDrum("tomFloor", floorTomDiameter, floorTomDepth, [floorTomAt[0], floorTomBottom, floorTomAt[1]], false);
  addUpright("body", "snareStand", STEEL, pole, 0, snareAt, mul(b.feet.snare, snareDiameter), snareBottom, 1420);
  addLegs("snareStand", snareAt, mul(b.legs.snare, snareDiameter), mul(b.legs.snare, snareDiameter), b.headings.snare);
  for (const [idx, h] of b.headings.floorTom.entries()) {
    const reach = sum(mul(b.legs.floorTom, floorTomDiameter), pole);
    const bName = `tomFloorBearing${idx}`;
    ensure("body").ports[`mount:${bName}`] = AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.turns([floorTomAt[0], 0, floorTomAt[1]], [{ axis: "y", degrees: h }]), "support");
    ensure(bName).ports.root = AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base");
    joins[bName] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", `mount:${bName}`), AutoMovieArchetypePart.ref(bName, "root"));
    addUpright(bName, `tomFloorLeg${idx}`, STEEL, pole, 0, [0, reach], pole, sum(floorTomBottom, mul(0.5, floorTomDepth)), 1420);
    add(bName, `tomFloorFoot${idx}`, RUBBER, { type: "sphere", radius: pole }, AutoMovieArchetypeLocalFrame.quaternion([0, pole, reach], [0, 0, 0, 1]), 1200);
  }
  const spOff = mul(0.5, Math.SQRT1_2, bassDiameter);
  for (const [sName, sign] of [["Left", 1], ["Right", -1]] as const) {
    const pz = mul(b.spurs.along, bassDepth);
    const foot: Point = [mul(sign, b.spurs.out, bassDiameter), leg, pz];
    addStrut("body", `spur${sName}`, STEEL, leg, foot, [mul(sign, spOff), sub(bassAxis, spOff), pz], 1420);
    add("body", `spurFoot${sName}`, RUBBER, { type: "sphere", radius: leg }, AutoMovieArchetypeLocalFrame.quaternion(foot, [0, 0, 0, 1]), 1200);
  }
  addUpright("body", "tomHighStand", STEEL, pole, 0, [0, tomFront], mul(0.5, sub(sum(b.drum.hoop.wide, 1), b.drum.shell), bassDiameter), tomMid, 1420);
  const armLen = sub(tomSide, mul(0.5, sub(1, b.drum.shell), tomDiameter));
  addRod("body", "tomHighArm", STEEL, leg, 0, armLen, AutoMovieArchetypeLocalFrame.facing([mul(0.5, armLen), tomMid, tomFront], [1, 0, 0], [0, 1, 0]), 1420);

  const throneAt: Place = [0, neg(throneBack)];
  const seatBottom = sub(throneHeight, mul(b.seat.height, throneDiameter));
  add("body", "throneSeat", LEATHER, { type: "tube", stations: [{ y: 0, outer: mul(0.5, b.seat.edge, throneDiameter), inner: 0 }, { y: mul(b.seat.bevel, throneDiameter), outer: mul(0.5, throneDiameter), inner: 0 }, { y: mul(sub(b.seat.height, b.seat.bevel), throneDiameter), outer: mul(0.5, throneDiameter), inner: 0 }, { y: mul(b.seat.height, throneDiameter), outer: mul(0.5, b.seat.edge, throneDiameter), inner: 0 }] }, AutoMovieArchetypeLocalFrame.quaternion([0, seatBottom, throneAt[1]], [0, 0, 0, 1]), 250);
  addUpright("body", "throneStand", STEEL, pole, 0, throneAt, mul(b.feet.throne, throneDiameter), seatBottom, 1420);
  addLegs("throneStand", throneAt, mul(b.legs.throne, throneDiameter), mul(b.legs.throne, throneDiameter), b.headings.throne);

  const hiHatAt: Place = [hiHatSide, neg(hiHatBack)];
  const lowerHat = sub(hiHatHeight, gap);
  const hiRodFrame = AutoMovieArchetypeLocalFrame.facing([hiHatAt[0], hiHatHeight, hiHatAt[1]], [0, -1, 0], [1, 0, 0]);
  ensure("body").ports["joint:hiHatRod"] = AutoMovieArchetypeLocalFrame.port(hiRodFrame, "support");
  ensure("hiHatRod").ports.root = AutoMovieArchetypeLocalFrame.port(hiRodFrame, "base");
  joins.hiHatRod = AutoMovieArchetypePart.slide(AutoMovieArchetypePart.ref("body", "joint:hiHatRod"), AutoMovieArchetypePart.ref("hiHatRod", "root"), [0, gap], { drive: "follower" });
  controls.hiHatRod = { joint: "hiHatRod" };
  addCymbal("hiHatRod", "hiHat", hiHatDiameter, hiHatAt, hiHatHeight, 1);
  addCymbal("body", "hiHatLower", hiHatDiameter, hiHatAt, lowerHat, -1);
  addUpright("body", "hiHatStand", STEEL, pole, bore, hiHatAt, sum(pedalHeight, mul(b.stand.overPedal, pedalLength)), sub(lowerHat, mul(crownShare, hiHatDiameter)), 1420);
  addLegs("hiHatStand", hiHatAt, standSpread, standSpread, b.headings.hiHat);
  addUpright("hiHatRod", "hiHatRodShaft", STEEL, spike, 0, hiHatAt, sum(pedalHeight, mul(0.5, b.pedal.thickness, pedalLength)), sum(hiHatHeight, mul(b.stand.overHiHat, standDiameter)), 7850);

  const hung = [
    { name: "rideCymbal", tilt: "rideTilt", at: [neg(rideSide), rideFront] as Place, y: rideHeight, headings: b.headings.rideCymbal },
    { name: "crashCymbal", tilt: "crashTilt", at: [crashSide, crashFront] as Place, y: crashHeight, headings: b.headings.crashCymbal },
  ] as const;
  for (const h of hung) {
    const tf = AutoMovieArchetypeLocalFrame.facing([h.at[0], h.y, h.at[1]], [-1, 0, 0], [0, 0, 1]);
    ensure("body").ports[`joint:${h.tilt}`] = AutoMovieArchetypeLocalFrame.port(tf, "support");
    ensure(h.tilt).ports.root = AutoMovieArchetypeLocalFrame.port(tf, "base");
    joins[h.tilt] = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", `joint:${h.tilt}`), AutoMovieArchetypePart.ref(h.tilt, "root"), [-b.cymbal.tilt, b.cymbal.tilt]);
    controls[h.tilt] = { joint: h.tilt };
    addCymbal(h.tilt, h.name, cymbalDiameter, h.at, h.y, 1);
    const seated = sub(h.y, felt);
    addUpright("body", `${h.name}Stand`, STEEL, pole, 0, h.at, mul(b.feet.cymbal, standSpread), seated, 1420);
    addLegs(`${h.name}Stand`, h.at, standSpread, standSpread, h.headings);
    addUpright("body", `${h.name}Felt`, FABRIC, mul(b.stand.feltWide, pole), bore, h.at, seated, h.y, 200);
    addUpright("body", `${h.name}Spike`, STEEL, spike, 0, h.at, seated, sum(h.y, mul(b.stand.overHung, standDiameter)), 7850);
    addSite(h.tilt, h.name, struckSite(h.at, h.y, cymbalDiameter));
  }

  const ball = mul(0.5, b.beater.head, pedalLength);
  const axle: Point = [0, mul(b.beater.axle, bassDiameter), neg(ball)];
  const rail = mul(0.5, b.pedal.rail, pedalLength);
  const post = mul(0.5, b.pedal.frame, pedalLength);
  const kickAt: Place = [0, sub(axle[2], mul(b.pedal.toe, pedalLength))];
  const hiHatPedalAt: Place = [hiHatAt[0], sub(hiHatAt[1], mul(b.pedal.under, pedalLength))];
  const swing = mul(b.beater.gearing, pedalTravel);
  for (const [pName, pAt] of [["kickPedal", kickAt], ["hiHatPedal", hiHatPedalAt]] as const) {
    const pf = AutoMovieArchetypeLocalFrame.facing([pAt[0], pedalHeight, pAt[1]], [1, 0, 0], [0, 0, 1]);
    ensure("body").ports[`joint:${pName}`] = AutoMovieArchetypeLocalFrame.port(pf, "support");
    ensure(pName).ports.root = AutoMovieArchetypeLocalFrame.port(pf, "base");
    joins[pName] = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", `joint:${pName}`), AutoMovieArchetypePart.ref(pName, "root"), [0, pedalTravel]);
    controls[pName] = { joint: pName };
    add(pName, `${pName}Plate`, ALUMINIUM, { type: "box", width: mul(b.pedal.plate, pedalLength), height: mul(b.pedal.thickness, pedalLength), depth: pedalLength }, AutoMovieArchetypeLocalFrame.quaternion([pAt[0], pedalHeight, sum(pAt[1], mul(0.5, pedalLength))], [0, 0, 0, 1]), 2700);
    add("body", `${pName}Heel`, ALUMINIUM, { type: "box", width: mul(sum(b.pedal.frame, b.pedal.rail), pedalLength), height: pedalHeight, depth: mul(b.pedal.heel, pedalLength) }, AutoMovieArchetypeLocalFrame.quaternion([pAt[0], mul(0.5, pedalHeight), sub(pAt[1], mul(sum(b.pedal.behind, mul(0.5, b.pedal.heel)), pedalLength))], [0, 0, 0, 1]), 2700);
  }
  const beaterFrame = AutoMovieArchetypeLocalFrame.facing(axle, [1, 0, 0], [0, 0, 1]);
  ensure("body").ports["joint:kickBeater"] = AutoMovieArchetypeLocalFrame.port(beaterFrame, "support");
  ensure("kickBeater").ports.root = AutoMovieArchetypeLocalFrame.port(beaterFrame, "base");
  joins.kickBeater = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", "joint:kickBeater"), AutoMovieArchetypePart.ref("kickBeater", "root"), [0, swing], { home: swing, drive: "follower" });
  controls.kickBeater = { joint: "kickBeater" };
  const rod = mul(b.beater.rod, bassDiameter);
  addUpright("body", "kickPostLeft", STEEL, rail, 0, [post, axle[2]], rail, axle[1], 7850);
  addUpright("body", "kickPostRight", STEEL, rail, 0, [neg(post), axle[2]], rail, axle[1], 7850);
  addRod("body", "kickAxle", STEEL, mul(b.beater.bar, rail), 0, mul(2, post), AutoMovieArchetypeLocalFrame.facing(axle, [1, 0, 0], [0, 1, 0]), 7850);
  addUpright("kickBeater", "beaterRod", STEEL, mul(b.beater.wire, rail), 0, [0, axle[2]], axle[1], sum(axle[1], rod), 7850);
  add("kickBeater", "beaterHead", FABRIC, { type: "sphere", radius: ball }, AutoMovieArchetypeLocalFrame.quaternion([0, sum(axle[1], rod), axle[2]], [0, 0, 0, 1]), 200);

  addSite("body", "seat", AutoMovieArchetypeContact.round({ frame: AutoMovieArchetypeLocalFrame.facing([0, throneHeight, throneAt[1]], [0, 1, 0], [1, 0, 0]), radius: mul(0.5, throneDiameter), material: "leather" }));
  addSite("body", "bassDrum", AutoMovieArchetypeContact.round({ frame: AutoMovieArchetypeLocalFrame.facing([0, bassAxis, 0], [0, 0, -1], [1, 0, 0]), radius: mul(0.5, bassDiameter), material: "plastic" }));
  addSite("body", "snare", AutoMovieArchetypeContact.round({ frame: AutoMovieArchetypeLocalFrame.facing([snareAt[0], snareHeight, snareAt[1]], [0, 1, 0], [1, 0, 0]), radius: mul(0.5, snareDiameter), material: "plastic" }));
  addSite("body", "tomHigh", AutoMovieArchetypeContact.round({ frame: AutoMovieArchetypeLocalFrame.facing([tomSide, tomHeight, tomFront], [0, 1, 0], [1, 0, 0]), radius: mul(0.5, tomDiameter), material: "plastic" }));
  addSite("body", "tomFloor", AutoMovieArchetypeContact.round({ frame: AutoMovieArchetypeLocalFrame.facing([floorTomAt[0], snareHeight, floorTomAt[1]], [0, 1, 0], [1, 0, 0]), radius: mul(0.5, floorTomDiameter), material: "plastic" }));
  addSite("hiHatRod", "hiHat", struckSite(hiHatAt, hiHatHeight, hiHatDiameter));
  addSite("kickPedal", "kickPlate", AutoMovieArchetypeContact.pad({ frame: AutoMovieArchetypeLocalFrame.facing([kickAt[0], sum(pedalHeight, mul(0.5, b.pedal.thickness, pedalLength)), sum(kickAt[1], mul(0.5, pedalLength))], [0, 1, 0], [1, 0, 0]), width: mul(b.pedal.plate, pedalLength), depth: pedalLength, material: "aluminium" }));
  addSite("hiHatPedal", "hiHatPlate", AutoMovieArchetypeContact.pad({ frame: AutoMovieArchetypeLocalFrame.facing([hiHatPedalAt[0], sum(pedalHeight, mul(0.5, b.pedal.thickness, pedalLength)), sum(hiHatPedalAt[1], mul(0.5, pedalLength))], [0, 1, 0], [1, 0, 0]), width: mul(b.pedal.plate, pedalLength), depth: pedalLength, material: "aluminium" }));
  addSite("kickBeater", "beaterFace", AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.facing([0, sum(axle[1], rod), 0], [0, 0, 1], [1, 0, 0]), material: "fabric" }));

  for (const [name, f] of Object.entries(frames)) uses[name] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(f.ports, f.sites));

  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses,
    joins,
    ports,
    sites,
    controls,
    rig: {
      couplings: [
        AutoMovieArchetypeCoupling.follow({ id: "kickBeaterFollows", leader: "kickPedal", follower: "kickBeater" }, b.beater.gearing),
        AutoMovieArchetypeCoupling.follow({ id: "hiHatRodFollows", leader: "hiHatPedal", follower: "hiHatRod" }, press),
      ],
      coordinates: hung.map(({ tilt }) => ({ coordinate: { of: tilt }, ...b.cymbal.felt })),
      loose: [{ type: "joints", id: "hungCymbals", joints: hung.map(({ tilt }) => tilt) }],
    },
    ...(kg === undefined ? {} : { totalKg: kg }),
  });
}
