import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelLimit,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartFixed,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeCoupling } from "../../../primitives/physics/AutoMovieArchetypeCoupling";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import type { AutoMovieArchetypeMicrophone } from "../../../templates/music/AutoMovieArchetypeMicrophone";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Point = readonly [Measure, Measure, Measure];
type Site = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>;

const IDENTITY_FRAME = AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], [0, 0, 0, 1]);
const STEEL = AutoMovieArchetypeMatter.weighed("steel");
const IRON = AutoMovieArchetypeMatter.weighed("iron");
const PLASTIC = AutoMovieArchetypeMatter.weighed("plastic");
const RUBBER = AutoMovieArchetypeMatter.weighed("rubber");
const FOAM = AutoMovieArchetypeMatter.weighed("foam");

const MIC_KIND_KEYS: Readonly<Record<AutoMovieArchetypeMicrophone.Kind, readonly Exclude<AutoMovieArchetypeMicrophone.Dimension, "mass">[]>> = {
  handheld: ["length", "head", "tail"],
  boomStand: ["lower", "upper", "leg", "hub", "overlap", "clip", "clipWidth", "tilt", "minHeight", "maxHeight", "boom", "spread", "baseDiameter", "baseHeight"],
  straightStand: ["lower", "upper", "leg", "hub", "overlap", "clip", "clipWidth", "tilt", "minHeight", "maxHeight", "boom", "spread", "baseDiameter", "baseHeight"],
  lavalier: ["capsuleLength", "capsuleDiameter", "windscreenDiameter", "mountLength", "clipWidth", "clipHeight", "clipThickness", "jawGap", "cableLength", "cableDiameter"],
  deskStand: ["baseDiameter", "topDiameter", "baseHeight", "baseMass", "rubberThickness", "neckReach", "neckRise", "neckDiameter", "capsuleLength", "capsuleDiameter", "grilleDiameter", "grilleLength", "muteDiameter", "muteHeight", "muteReach", "muteTravel"],
};

const MIC_UNITS: Readonly<Record<Exclude<AutoMovieArchetypeMicrophone.Dimension, "mass">, AutoMovieModelUnit>> = {
  length: "m", head: "m", tail: "m", minHeight: "m", maxHeight: "m", boom: "m", spread: "m",
  lower: "m", upper: "m", leg: "m", hub: "m", overlap: "m", clip: "m", tilt: "degrees",
  capsuleLength: "m", capsuleDiameter: "m", windscreenDiameter: "m", mountLength: "m",
  clipWidth: "m", clipHeight: "m", clipThickness: "m", jawGap: "m", cableLength: "m", cableDiameter: "m",
  baseDiameter: "m", topDiameter: "m", baseHeight: "m", baseMass: "kg", rubberThickness: "m",
  neckReach: "m", neckRise: "m", neckDiameter: "m", grilleDiameter: "m", grilleLength: "m",
  muteDiameter: "m", muteHeight: "m", muteReach: "m", muteTravel: "m",
};

function microphoneDraw(params: AutoMovieArchetypeMicrophone.IPartParams): IAutoMovieModelDraw<string> | undefined {
  const fixed: Record<string, number> = {};
  for (const [key, value] of Object.entries(params)) {
    if (key in MIC_UNITS && typeof value === "number") fixed[key] = value;
  }
  const hasForeign = Object.keys(fixed).some((key) => !MIC_KIND_KEYS[params.kind].includes(key as Exclude<AutoMovieArchetypeMicrophone.Dimension, "mass">));
  if (!hasForeign) return undefined;
  const options = Object.fromEntries(
    (Object.keys(MIC_KIND_KEYS) as AutoMovieArchetypeMicrophone.Kind[]).map((kind) => [
      kind,
      {
        limits: Object.fromEntries(
          MIC_KIND_KEYS[kind].map((dim): [string, IAutoMovieModelLimit<string>] => [
            dim,
            AutoMovieArchetypeDraw.limitRange(MIC_UNITS[dim], 0, null, `A ${kind} has a ${dim}.`, { open: "minimum" }),
          ]),
        ),
      },
    ]),
  );
  return AutoMovieArchetypeDraw.draw<keyof typeof MIC_UNITS>({
    family: "microphone",
    units: MIC_UNITS,
    fixed,
    choices: { kind: { value: params.kind, options } },
  });
}

/** Declare a microphone or microphone stand as a composable part. */
export function declareMicrophonePart(
  params: AutoMovieArchetypeMicrophone.IPartParams = { kind: "handheld" },
): IAutoMoviePartAssembly {
  const assembly = (() => {
    switch (params.kind) {
      case "handheld": return declareHandheld(params);
      case "boomStand":
      case "straightStand": return declareStand(params);
      case "lavalier": return declareLavalier(params);
      case "deskStand": return declareDeskStand(params);
    }
  })();
  const draw = microphoneDraw(params);
  return draw === undefined ? assembly : { ...assembly, draw };
}

function declareHandheld(params: AutoMovieArchetypeMicrophone.IPartParams<"handheld">): IAutoMoviePartAssembly {
  const length: Measure = params.length ?? 0.1805;
  const head: Measure = params.head ?? 0.0492;
  const tail: Measure = params.tail ?? 0.02508;
  const kg: number | undefined = params.kg ?? (params.length === undefined && params.head === undefined && params.tail === undefined ? 0.33 : undefined);
  const w = (d: number) => (kg === undefined ? { type: "density" as const, kgPerM3: d } : { type: "allocated" as const, density: d });
  const axis = AutoMovieArchetypeMeasure.product([0.5, head]);
  const handle = AutoMovieArchetypeMeasure.product([0.5, tail]);
  const neck = AutoMovieArchetypeMeasure.difference(length, head);
  const mid: Point = [AutoMovieArchetypeMeasure.product([0.5, neck]), axis, 0];
  const gripSite: Site = AutoMovieArchetypeContact.grip({ frame: AutoMovieArchetypeLocalFrame.facing(mid, [0, 1, 0], [1, 0, 0]), length: neck, radius: handle, material: "steel" });
  const headSite: Site = AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.facing([length, axis, 0], [1, 0, 0], [0, 0, 1]), material: "steel" });
  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses: {
      body: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
        base: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base"),
        "piece:handle": AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing(mid, [1, 0, 0], [0, 1, 0]), "support"),
        "piece:grille": AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([AutoMovieArchetypeMeasure.difference(length, axis), axis, 0], [0, 0, 0, 1]), "support"),
        grip: AutoMovieArchetypeLocalFrame.port(gripSite.frame, "support"),
        head: AutoMovieArchetypeLocalFrame.port(headSite.frame, "support"),
      }, { grip: gripSite, head: headSite })),
      handle: AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
        element: { ...STEEL, shape: { type: "tube", stations: [{ y: AutoMovieArchetypeMeasure.product([-0.5, neck]), outer: handle, inner: 0 }, { y: AutoMovieArchetypeMeasure.product([0.5, neck]), outer: handle, inner: 0 }] }, weight: w(3934) },
        ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
      })),
      grille: AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
        element: { ...STEEL, shape: { type: "sphere", radius: axis }, weight: w(1200) },
        ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
      })),
    },
    joins: {
      handle: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "piece:handle"), AutoMovieArchetypePart.ref("handle", "origin")),
      grille: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "piece:grille"), AutoMovieArchetypePart.ref("grille", "origin")),
    },
    ports: { base: AutoMovieArchetypePart.ref("body", "base"), grip: AutoMovieArchetypePart.ref("body", "grip"), head: AutoMovieArchetypePart.ref("body", "head") },
    sites: { grip: AutoMovieArchetypePart.ref("body", "grip"), head: AutoMovieArchetypePart.ref("body", "head") },
    ...(kg === undefined ? {} : { totalKg: kg }),
  });
}

function declareStand(params: AutoMovieArchetypeMicrophone.IPartParams<AutoMovieArchetypeMicrophone.StandKind>): IAutoMoviePartAssembly {
  const isBoomKind = params.kind === "boomStand";
  const boomed = (params.top ?? (isBoomKind ? "boom" : "clip")) === "boom";
  const legged = (params.foot ?? (isBoomKind ? "legs" : "base")) === "legs";
  const clutch = params.build?.clutch ?? { thick: 1.4, long: 1.2, turn: 90 };
  const knob = params.build?.knob ?? { thick: 1.2, reach: 1.5, turn: 180 };
  const boomRatio = params.build?.boom ?? 1;
  const clipRatio = params.build?.clip ?? 1;

  const minHeight: Measure = params.minHeight ?? (isBoomKind ? 0.914 : 0.87);
  const maxHeight: Measure = params.maxHeight ?? (isBoomKind ? 1.6 : 1.575);
  const boomLen: Measure = params.boom ?? 0.8;
  const spread: Measure = params.spread ?? 0.65;
  const lower: Measure = params.lower ?? 0.025;
  const upper: Measure = params.upper ?? 0.019;
  const legD: Measure = params.leg ?? 0.016;
  const hubY: Measure = params.hub ?? 0.25;
  const overlap: Measure = params.overlap ?? (isBoomKind ? 0.1 : 0.08);
  const clipH: Measure = params.clip ?? 0.04;
  const clipW: Measure = params.clipWidth ?? 0.03;
  const tiltDeg: Measure = params.tilt ?? 60;
  const baseD: Measure = params.baseDiameter ?? 0.25;
  const baseH: Measure = params.baseHeight ?? 0.03;
  const authoredSize =
    params.minHeight !== undefined || params.maxHeight !== undefined ||
    params.boom !== undefined || params.spread !== undefined ||
    params.lower !== undefined || params.upper !== undefined ||
    params.leg !== undefined || params.hub !== undefined ||
    params.overlap !== undefined || params.clip !== undefined ||
    params.clipWidth !== undefined || params.tilt !== undefined ||
    params.baseDiameter !== undefined || params.baseHeight !== undefined;
  const kg: number | undefined = params.kg ?? (authoredSize ? undefined : (isBoomKind ? 2 : 3.6));
  const w = (d: number) => (kg === undefined ? { type: "density" as const, kgPerM3: d } : { type: "allocated" as const, density: d });

  const outer = AutoMovieArchetypeMeasure.product([0.5, lower]);
  const inner = AutoMovieArchetypeMeasure.product([0.5, upper]);
  const travel = AutoMovieArchetypeMeasure.difference(maxHeight, minHeight);
  const footTop = legged ? hubY : baseH;
  const sleeve = AutoMovieArchetypeMeasure.difference(minHeight, overlap);
  const collar = AutoMovieArchetypeMeasure.product([clutch.long, lower]);
  const deep = AutoMovieArchetypeMeasure.difference(sleeve, AutoMovieArchetypeMeasure.sum([overlap, travel]));

  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {};
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};
  const frames: Record<string, { ports: Record<string, IAutoMoviePartPort>; sites: Record<string, Site> }> = {
    body: { ports: { base: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") }, sites: {} },
  };
  const ensure = (n: string) => (frames[n] ??= { ports: {}, sites: {} });
  const add = (owner: string, key: string, matter: ReturnType<typeof AutoMovieArchetypeMatter.weighed>, shape: IAutoMoviePartLeaf["element"]["shape"], frame: ReturnType<typeof AutoMovieArchetypeLocalFrame.quaternion> | ReturnType<typeof AutoMovieArchetypeLocalFrame.facing>, d: number): void => {
    uses[key] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: { ...matter, shape, weight: w(d) },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
    }));
    ensure(owner).ports[`piece:${key}`] = AutoMovieArchetypeLocalFrame.port(frame, "support");
    joins[key] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(owner, `piece:${key}`), AutoMovieArchetypePart.ref(key, "origin"));
  };
  const addUpright = (owner: string, key: string, matter: ReturnType<typeof AutoMovieArchetypeMatter.weighed>, r: Measure, bore: Measure, from: Measure, to: Measure, d: number): void => {
    const h = AutoMovieArchetypeMeasure.difference(to, from);
    add(owner, key, matter, { type: "tube", stations: [{ y: AutoMovieArchetypeMeasure.product([-0.5, h]), outer: r, inner: bore }, { y: AutoMovieArchetypeMeasure.product([0.5, h]), outer: r, inner: bore }] }, AutoMovieArchetypeLocalFrame.quaternion([0, AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([from, to])]), 0], [0, 0, 0, 1]), d);
  };

  if (legged) {
    const legR = AutoMovieArchetypeMeasure.product([0.5, legD]);
    const reach = AutoMovieArchetypeMeasure.product([0.5, spread]);
    for (const [idx, heading] of [0, 120, -120].entries()) {
      const bName = `standBearing${idx}`;
      ensure("body").ports[`mount:${bName}`] = AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.turns([0, 0, 0], [{ axis: "y", degrees: heading }]), "support");
      ensure(bName).ports.root = AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base");
      joins[bName] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", `mount:${bName}`), AutoMovieArchetypePart.ref(bName, "root"));
      add(bName, `standLeg${idx}`, STEEL, { type: "strut", from: { part: null, offset: { x: 0, y: legR, z: reach } }, to: { part: null, offset: { x: 0, y: footTop, z: 0 } }, wall: { from: { outer: legR, inner: 0 }, to: { outer: legR, inner: 0 } } }, IDENTITY_FRAME, 2383);
      add(bName, `standFoot${idx}`, RUBBER, { type: "sphere", radius: legR }, AutoMovieArchetypeLocalFrame.quaternion([0, legR, reach], [0, 0, 0, 1]), 1200);
    }
  } else {
    addUpright("body", "base", IRON, AutoMovieArchetypeMeasure.product([0.5, baseD]), outer, 0, footTop, 1890);
  }
  addUpright("body", "lower-tube", STEEL, outer, AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([outer, inner])]), AutoMovieArchetypeMeasure.least([footTop, deep]), sleeve, 2383);

  const heightFrame = AutoMovieArchetypeLocalFrame.facing([0, minHeight, 0], [0, 1, 0], [1, 0, 0]);
  ensure("body").ports["joint:height"] = AutoMovieArchetypeLocalFrame.port(heightFrame, "support");
  ensure("height").ports.root = AutoMovieArchetypeLocalFrame.port(heightFrame, "base");
  joins.height = AutoMovieArchetypePart.slide(AutoMovieArchetypePart.ref("body", "joint:height"), AutoMovieArchetypePart.ref("height", "root"), [0, travel]);
  controls.height = { joint: "height" };
  addUpright("height", "upper-tube", STEEL, inner, 0, deep, minHeight, 2383);

  const clutchFrame = AutoMovieArchetypeLocalFrame.facing([0, sleeve, 0], [0, 1, 0], [1, 0, 0]);
  ensure("body").ports["joint:heightClutch"] = AutoMovieArchetypeLocalFrame.port(clutchFrame, "support");
  ensure("heightClutch").ports.root = AutoMovieArchetypeLocalFrame.port(clutchFrame, "base");
  joins.heightClutch = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", "joint:heightClutch"), AutoMovieArchetypePart.ref("heightClutch", "root"), [0, clutch.turn]);
  controls.heightClutch = { joint: "heightClutch" };
  addUpright("heightClutch", "heightClutchSleeve", PLASTIC, AutoMovieArchetypeMeasure.product([clutch.thick, outer]), outer, AutoMovieArchetypeMeasure.difference(sleeve, collar), sleeve, 1200);

  const mountOwner = boomed ? "tilt" : "height";
  const mountZ: Measure = boomed ? boomLen : 0;
  const couplings: NonNullable<NonNullable<IAutoMoviePartAssembly["rig"]>["couplings"]>[number][] = [
    AutoMovieArchetypeCoupling.brake({ id: "heightLock", leader: "heightClutch", follower: "height" }, { least: clutch.turn, most: clutch.turn }),
  ];

  if (boomed) {
    const reach = AutoMovieArchetypeMeasure.product([knob.reach, upper]);
    const tiltFrame = AutoMovieArchetypeLocalFrame.facing([0, minHeight, 0], [-1, 0, 0], [0, 0, 1]);
    ensure("height").ports["joint:tilt"] = AutoMovieArchetypeLocalFrame.port(tiltFrame, "support");
    ensure("tilt").ports.root = AutoMovieArchetypeLocalFrame.port(tiltFrame, "base");
    joins.tilt = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("height", "joint:tilt"), AutoMovieArchetypePart.ref("tilt", "root"), [AutoMovieArchetypeMeasure.product([-1, tiltDeg]), tiltDeg]);
    controls.tilt = { joint: "tilt" };
    add("tilt", "boom", STEEL, { type: "tube", stations: [{ y: AutoMovieArchetypeMeasure.product([-0.5, boomLen]), outer: AutoMovieArchetypeMeasure.product([boomRatio, inner]), inner: 0 }, { y: AutoMovieArchetypeMeasure.product([0.5, boomLen]), outer: AutoMovieArchetypeMeasure.product([boomRatio, inner]), inner: 0 }] }, AutoMovieArchetypeLocalFrame.facing([0, minHeight, AutoMovieArchetypeMeasure.product([0.5, boomLen])], [0, 0, 1], [1, 0, 0]), 2383);

    const knobFrame = AutoMovieArchetypeLocalFrame.facing([reach, minHeight, 0], [1, 0, 0], [0, 0, 1]);
    ensure("height").ports["joint:tiltKnob"] = AutoMovieArchetypeLocalFrame.port(knobFrame, "support");
    ensure("tiltKnob").ports.root = AutoMovieArchetypeLocalFrame.port(knobFrame, "base");
    joins.tiltKnob = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("height", "joint:tiltKnob"), AutoMovieArchetypePart.ref("tiltKnob", "root"), [0, knob.turn]);
    controls.tiltKnob = { joint: "tiltKnob" };
    add("tiltKnob", "tiltKnobCap", PLASTIC, { type: "tube", stations: [{ y: AutoMovieArchetypeMeasure.product([-0.5, reach]), outer: AutoMovieArchetypeMeasure.product([knob.thick, inner]), inner: 0 }, { y: AutoMovieArchetypeMeasure.product([0.5, reach]), outer: AutoMovieArchetypeMeasure.product([knob.thick, inner]), inner: 0 }] }, AutoMovieArchetypeLocalFrame.facing([AutoMovieArchetypeMeasure.product([0.5, reach]), minHeight, 0], [1, 0, 0], [0, 0, 1]), 1200);
    couplings.push(AutoMovieArchetypeCoupling.brake({ id: "tiltLock", leader: "tiltKnob", follower: "tilt" }, { least: knob.turn, most: knob.turn }));
  }

  add(mountOwner, "clip", PLASTIC, { type: "box", width: clipW, height: clipH, depth: AutoMovieArchetypeMeasure.product([clipRatio, clipW]) }, AutoMovieArchetypeLocalFrame.quaternion([0, AutoMovieArchetypeMeasure.sum([minHeight, AutoMovieArchetypeMeasure.product([0.5, clipH])]), mountZ], [0, 0, 0, 1]), 1200);
  const mountSite: Site = AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.facing([0, minHeight, mountZ], [0, 1, 0], [1, 0, 0]), material: "plastic" });
  const shaftSite: Site = AutoMovieArchetypeContact.grip({ frame: AutoMovieArchetypeLocalFrame.facing([0, AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([footTop, sleeve])]), 0], [0, 0, -1], [0, 1, 0]), length: AutoMovieArchetypeMeasure.difference(sleeve, footTop), radius: outer, material: "steel" });
  ensure(mountOwner).ports.mount = AutoMovieArchetypeLocalFrame.port(mountSite.frame, "support");
  ensure(mountOwner).sites.mount = mountSite;
  ensure("body").ports.shaftGrip = AutoMovieArchetypeLocalFrame.port(shaftSite.frame, "support");
  ensure("body").sites.shaftGrip = shaftSite;
  for (const [name, f] of Object.entries(frames)) uses[name] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(f.ports, f.sites));

  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses,
    joins,
    ports: {
      base: AutoMovieArchetypePart.ref("body", "base"),
      mount: AutoMovieArchetypePart.ref(mountOwner, "mount"),
      shaftGrip: AutoMovieArchetypePart.ref("body", "shaftGrip"),
    },
    sites: {
      mount: AutoMovieArchetypePart.ref(mountOwner, "mount"),
      shaftGrip: AutoMovieArchetypePart.ref("body", "shaftGrip"),
    },
    controls,
    rig: { couplings },
    ...(kg === undefined ? {} : { totalKg: kg }),
  });
}

function declareLavalier(params: AutoMovieArchetypeMicrophone.IPartParams<"lavalier">): IAutoMoviePartAssembly {
  const b = { foam: 0.8, bend: 0.25, lever: 0.25, mount: 2, ...params.build };
  const foamR = b.foam ?? 0.8;
  const bendR = b.bend ?? 0.25;
  const leverR = b.lever ?? 0.25;
  const mountR = b.mount ?? 2;
  const capsuleLength: Measure = params.capsuleLength ?? 0.018;
  const capsuleDiameter: Measure = params.capsuleDiameter ?? 0.006;
  const windR: Measure = AutoMovieArchetypeMeasure.product([0.5, params.windscreenDiameter ?? 0.014]);
  const mountLength: Measure = params.mountLength ?? 0.009;
  const clipWidth: Measure = params.clipWidth ?? 0.016;
  const clipHeight: Measure = params.clipHeight ?? 0.022;
  const clipThickness: Measure = params.clipThickness ?? 0.0015;
  const jawGap: Measure = params.jawGap ?? 0.002;
  const cableLength: Measure = params.cableLength ?? 0.09;
  const cableR: Measure = AutoMovieArchetypeMeasure.product([0.5, params.cableDiameter ?? 0.002]);
  const authoredSize =
    params.capsuleLength !== undefined || params.capsuleDiameter !== undefined ||
    params.windscreenDiameter !== undefined || params.mountLength !== undefined ||
    params.clipWidth !== undefined || params.clipHeight !== undefined ||
    params.clipThickness !== undefined || params.jawGap !== undefined ||
    params.cableLength !== undefined || params.cableDiameter !== undefined;
  const kg: number | undefined = params.kg ?? (authoredSize ? undefined : 0.012);
  const w = (d: number) => (kg === undefined ? { type: "density" as const, kgPerM3: d } : { type: "allocated" as const, density: d });

  const capsuleZ = AutoMovieArchetypeMeasure.sum([clipThickness, mountLength]);
  const bottom = AutoMovieArchetypeMeasure.product([-0.5, capsuleLength]);
  const cableEnd = AutoMovieArchetypeMeasure.product([-1, cableLength]);
  const tip = AutoMovieArchetypeMeasure.product([0.5, clipHeight]);
  const low = AutoMovieArchetypeMeasure.product([-1, tip]);
  const bend = AutoMovieArchetypeMeasure.product([bendR, clipHeight]);
  const inner = AutoMovieArchetypeMeasure.product([-1, jawGap]);
  const leverInner = AutoMovieArchetypeMeasure.difference(inner, AutoMovieArchetypeMeasure.product([leverR, clipHeight]));
  const leverOuter = AutoMovieArchetypeMeasure.difference(leverInner, clipThickness);
  const pin: Point = [0, AutoMovieArchetypeMeasure.product([-1, bend]), AutoMovieArchetypeMeasure.product([-0.5, jawGap])];
  const jawFrame = AutoMovieArchetypeLocalFrame.facing(pin, [-1, 0, 0], [0, 0, 1]);

  const cableEndSite: Site = AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.facing([0, AutoMovieArchetypeMeasure.difference(bottom, cableLength), capsuleZ], [0, -1, 0], [1, 0, 0]), material: "rubber" });
  const cableRootSite: Site = AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.facing([0, bottom, capsuleZ], [0, -1, 0], [1, 0, 0]), material: "steel" });
  const mountSite: Site = AutoMovieArchetypeContact.grip({
    frame: AutoMovieArchetypeLocalFrame.facing([0, low, AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([leverOuter, clipThickness])])], [0, 0, -1], [1, 0, 0]),
    length: clipWidth,
    radius: AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.difference(clipThickness, leverOuter)]),
    material: "steel",
  });
  const leverSite: Site = AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.facing([0, low, leverOuter], [0, 0, -1], [1, 0, 0]), material: "steel" });
  const wearSite: Site = AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.facing([0, bend, AutoMovieArchetypeMeasure.product([-0.5, jawGap])], [0, 0, 1], [1, 0, 0]), material: "steel" });

  const uses: Record<string, IAutoMoviePartUse> = {
    body: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
      base: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base"),
      "piece:capsule": AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([0, 0, capsuleZ], [0, 0, 0, 1]), "support"),
      "piece:windscreen": AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([0, AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.product([0.5, capsuleLength]), AutoMovieArchetypeMeasure.product([foamR, windR])]), capsuleZ], [0, 0, 0, 1]), "support"),
      "piece:mount": AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, 0, AutoMovieArchetypeMeasure.sum([clipThickness, AutoMovieArchetypeMeasure.product([0.5, mountLength])])], [0, 0, 1], [1, 0, 0]), "support"),
      "piece:jawFront": AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, 0, AutoMovieArchetypeMeasure.product([0.5, clipThickness])], [0, 1, 0], [0, 0, 1]), "support"),
      "piece:clipSpring": AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing(pin, [1, 0, 0], [0, 1, 0]), "support"),
      "piece:cable": AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, bottom, capsuleZ], [0, -1, 0], [1, 0, 0]), "support"),
      "joint:jaw": AutoMovieArchetypeLocalFrame.port(jawFrame, "support"),
      "stop:plane": AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 0, -1], [1, 0, 0]), "support"),
      cableRoot: AutoMovieArchetypeLocalFrame.port(cableRootSite.frame, "support"),
      cableEnd: AutoMovieArchetypeLocalFrame.port(cableEndSite.frame, "support"),
      mount: AutoMovieArchetypeLocalFrame.port(mountSite.frame, "support"),
      wear: AutoMovieArchetypeLocalFrame.port(wearSite.frame, "support"),
    }, { cableRoot: cableRootSite, cableEnd: cableEndSite, mount: mountSite, wear: wearSite })),
    jaw: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
      root: AutoMovieArchetypeLocalFrame.port(jawFrame, "base"),
      "piece:jawBack": AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 1, 0], [0, 0, 1]), "support"),
      "stop:point": AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([0, low, leverInner], [0, 0, 0, 1]), "support"),
      lever: AutoMovieArchetypeLocalFrame.port(leverSite.frame, "support"),
    }, { lever: leverSite })),
    capsule: AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: { ...STEEL, shape: { type: "tube", stations: [{ y: AutoMovieArchetypeMeasure.product([-0.5, capsuleLength]), outer: AutoMovieArchetypeMeasure.product([0.5, capsuleDiameter]), inner: 0 }, { y: AutoMovieArchetypeMeasure.product([0.5, capsuleLength]), outer: AutoMovieArchetypeMeasure.product([0.5, capsuleDiameter]), inner: 0 }] }, weight: w(4700) },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
    })),
    windscreen: AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: { ...FOAM, shape: { type: "ellipsoid", radii: { x: windR, y: AutoMovieArchetypeMeasure.product([foamR, windR]), z: windR } }, weight: w(40) },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
    })),
    mount: AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: { ...STEEL, shape: { type: "tube", stations: [{ y: AutoMovieArchetypeMeasure.product([-0.5, mountLength]), outer: AutoMovieArchetypeMeasure.product([0.5, mountR, clipThickness]), inner: 0 }, { y: AutoMovieArchetypeMeasure.product([0.5, mountLength]), outer: AutoMovieArchetypeMeasure.product([0.5, mountR, clipThickness]), inner: 0 }] }, weight: w(7850) },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
    })),
    jawFront: AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: { ...STEEL, shape: { type: "box", width: clipThickness, height: clipHeight, depth: clipWidth }, weight: w(7850) },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
    })),
    jawBack: AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: {
        ...STEEL,
        shape: {
          type: "extrusion",
          outer: [
            { x: 0, y: tip }, { x: AutoMovieArchetypeMeasure.difference(0, clipThickness), y: tip },
            { x: AutoMovieArchetypeMeasure.difference(inner, clipThickness), y: bend },
            { x: AutoMovieArchetypeMeasure.difference(inner, clipThickness), y: AutoMovieArchetypeMeasure.product([-1, bend]) },
            { x: leverOuter, y: low }, { x: leverInner, y: low },
            { x: inner, y: AutoMovieArchetypeMeasure.product([-1, bend]) }, { x: inner, y: bend },
          ],
          depth: clipWidth,
        },
        weight: w(7850),
      },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
    })),
    clipSpring: AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: { ...STEEL, shape: { type: "tube", stations: [{ y: AutoMovieArchetypeMeasure.product([-0.5, clipWidth]), outer: AutoMovieArchetypeMeasure.product([0.5, jawGap]), inner: 0 }, { y: AutoMovieArchetypeMeasure.product([0.5, clipWidth]), outer: AutoMovieArchetypeMeasure.product([0.5, jawGap]), inner: 0 }] }, weight: w(7850) },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
    })),
    cable: AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: {
        ...RUBBER,
        shape: { type: "strut", from: { part: null, offset: { x: 0, y: 0, z: 0 } }, to: { part: null, offset: { x: 0, y: cableEnd, z: 0 } }, radius: cableR },
        weight: w(1200),
      },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, -1, 0], [1, 0, 0]), "base") },
      ...(params.cable === undefined ? {} : { yields: { type: "cord", matter: params.cable } }),
    })),
  };
  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses,
    joins: {
      capsule: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "piece:capsule"), AutoMovieArchetypePart.ref("capsule", "origin")),
      windscreen: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "piece:windscreen"), AutoMovieArchetypePart.ref("windscreen", "origin")),
      mount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "piece:mount"), AutoMovieArchetypePart.ref("mount", "origin")),
      jawFront: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "piece:jawFront"), AutoMovieArchetypePart.ref("jawFront", "origin")),
      jawBack: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("jaw", "piece:jawBack"), AutoMovieArchetypePart.ref("jawBack", "origin")),
      clipSpring: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "piece:clipSpring"), AutoMovieArchetypePart.ref("clipSpring", "origin")),
      cable: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "piece:cable"), AutoMovieArchetypePart.ref("cable", "origin")),
      jaw: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", "joint:jaw"), AutoMovieArchetypePart.ref("jaw", "root"), [0, 180], {
        stops: [{ point: AutoMovieArchetypePart.ref("jaw", "stop:point"), plane: AutoMovieArchetypePart.ref("body", "stop:plane") }],
      }),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("body", "base"),
      cableRoot: AutoMovieArchetypePart.ref("body", "cableRoot"),
      cableEnd: AutoMovieArchetypePart.ref("body", "cableEnd"),
      mount: AutoMovieArchetypePart.ref("body", "mount"),
      wear: AutoMovieArchetypePart.ref("body", "wear"),
      lever: AutoMovieArchetypePart.ref("jaw", "lever"),
    },
    sites: {
      cableRoot: AutoMovieArchetypePart.ref("body", "cableRoot"),
      mount: AutoMovieArchetypePart.ref("body", "mount"),
      wear: AutoMovieArchetypePart.ref("body", "wear"),
      lever: AutoMovieArchetypePart.ref("jaw", "lever"),
      cableEnd: AutoMovieArchetypePart.ref("body", "cableEnd"),
    },
    controls: { jaw: { joint: "jaw" } },
    ...(kg === undefined ? {} : { totalKg: kg }),
  });
}

function declareDeskStand(params: AutoMovieArchetypeMicrophone.IPartParams<"deskStand">): IAutoMoviePartAssembly {
  const b = {
    grille: [{ at: 0.25, radius: 1 }, { at: 0.75, radius: 1 }, { at: 1, radius: 0.8 }],
    band: 0.12, bandPlace: 0.5,
    button: [{ at: 0, radius: 1 }, { at: 0.75, radius: 1 }, { at: 1, radius: 0.8 }],
    ...params.build,
  };
  const baseHeight: Measure = params.baseHeight ?? 0.022;
  const rubberThickness: Measure = params.rubberThickness ?? 0.003;
  const neckReach: Measure = params.neckReach ?? 0.07;
  const neckRise: Measure = params.neckRise ?? 0.18;
  const capsuleLength: Measure = params.capsuleLength ?? 0.045;
  const grilleLength: Measure = params.grilleLength ?? 0.026;
  const muteHeight: Measure = params.muteHeight ?? 0.0035;
  const muteReach: Measure = params.muteReach ?? 0.0392;
  const muteTravel: Measure = params.muteTravel ?? 0.002;
  const foot = AutoMovieArchetypeMeasure.product([0.5, params.baseDiameter ?? 0.14]);
  const crown = AutoMovieArchetypeMeasure.product([0.5, params.topDiameter ?? 0.1316]);
  const wire = AutoMovieArchetypeMeasure.product([0.5, params.neckDiameter ?? 0.009]);
  const can = AutoMovieArchetypeMeasure.product([0.5, params.capsuleDiameter ?? 0.024]);
  const basket = AutoMovieArchetypeMeasure.product([0.5, params.grilleDiameter ?? 0.032]);
  const buttonR = AutoMovieArchetypeMeasure.product([0.5, params.muteDiameter ?? 0.014]);
  const neckTop = AutoMovieArchetypeMeasure.sum([baseHeight, neckRise]);
  const grilleZ = AutoMovieArchetypeMeasure.sum([neckReach, capsuleLength]);
  const authoredSize =
    params.baseDiameter !== undefined || params.topDiameter !== undefined ||
    params.baseHeight !== undefined || params.baseMass !== undefined ||
    params.rubberThickness !== undefined || params.neckReach !== undefined ||
    params.neckRise !== undefined || params.neckDiameter !== undefined ||
    params.capsuleLength !== undefined || params.capsuleDiameter !== undefined ||
    params.grilleDiameter !== undefined || params.grilleLength !== undefined ||
    params.muteDiameter !== undefined || params.muteHeight !== undefined ||
    params.muteReach !== undefined || params.muteTravel !== undefined;
  const kg: number | undefined = params.kg ?? (authoredSize ? undefined : 0.85);
  const w = (d: number) => (kg === undefined ? { type: "density" as const, kgPerM3: d } : { type: "allocated" as const, density: d });

  const LINKS = 8;
  const BEND = 90;
  const limit: Measure = AutoMovieArchetypeMeasure.ratio(BEND, LINKS - 1);
  const negLimit: Measure = AutoMovieArchetypeMeasure.product([-1, limit]);
  const linkAngle = (idx: number): Measure => AutoMovieArchetypeMeasure.ratio(AutoMovieArchetypeMeasure.product([90, idx]), LINKS);
  const hingePos = (idx: number): Point => {
    const deg = linkAngle(idx);
    return [
      0,
      AutoMovieArchetypeMeasure.sum([baseHeight, AutoMovieArchetypeMeasure.product([AutoMovieArchetypeMeasure.sin(deg), neckRise])]),
      AutoMovieArchetypeMeasure.difference(neckReach, AutoMovieArchetypeMeasure.product([AutoMovieArchetypeMeasure.cos(deg), neckReach])),
    ];
  };

  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {};
  const couplings: NonNullable<NonNullable<IAutoMoviePartAssembly["rig"]>["couplings"]>[number][] = [];
  const frames: Record<string, { ports: Record<string, IAutoMoviePartPort>; sites: Record<string, Site> }> = {
    body: { ports: { base: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") }, sites: {} },
  };
  const ensure = (n: string) => (frames[n] ??= { ports: {}, sites: {} });
  const add = (owner: string, key: string, matter: ReturnType<typeof AutoMovieArchetypeMatter.weighed>, shape: IAutoMoviePartLeaf["element"]["shape"], frame: ReturnType<typeof AutoMovieArchetypeLocalFrame.quaternion> | ReturnType<typeof AutoMovieArchetypeLocalFrame.facing>, weight: IAutoMoviePartLeaf["element"]["weight"]): void => {
    uses[key] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: { ...matter, shape, weight },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
    }));
    ensure(owner).ports[`piece:${key}`] = AutoMovieArchetypeLocalFrame.port(frame, "support");
    joins[key] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(owner, `piece:${key}`), AutoMovieArchetypePart.ref(key, "origin"));
  };

  add("body", "rubber", RUBBER, { type: "tube", stations: [{ y: AutoMovieArchetypeMeasure.product([-0.5, rubberThickness]), outer: foot, inner: 0 }, { y: AutoMovieArchetypeMeasure.product([0.5, rubberThickness]), outer: foot, inner: 0 }] }, AutoMovieArchetypeLocalFrame.quaternion([0, AutoMovieArchetypeMeasure.product([0.5, rubberThickness]), 0], [0, 0, 0, 1]), w(300));
  add("body", "base", IRON, { type: "tube", stations: [{ y: rubberThickness, outer: foot, inner: 0 }, { y: baseHeight, outer: crown, inner: 0 }] }, IDENTITY_FRAME, { type: "measured", kg: params.baseMass ?? 0.78 });
  add("body", "gooseneck0", STEEL, { type: "path", radius: wire, points: [{ center: { x: neckReach, y: baseHeight }, radii: { x: neckReach, y: neckRise }, from: 180, to: AutoMovieArchetypeMeasure.difference(180, linkAngle(1)) }] }, AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 1, 0], [0, 0, 1]), w(2000));

  let prev = "body";
  for (let i = 1; i < LINKS; i++) {
    const jName = i === 1 ? "neck" : `neck${i}`;
    const jf = AutoMovieArchetypeLocalFrame.facing(hingePos(i), [-1, 0, 0], [0, 0, 1]);
    ensure(prev).ports[`joint:${jName}`] = AutoMovieArchetypeLocalFrame.port(jf, "support");
    ensure(jName).ports.root = AutoMovieArchetypeLocalFrame.port(jf, "base");
    joins[jName] = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref(prev, `joint:${jName}`), AutoMovieArchetypePart.ref(jName, "root"), [negLimit, limit], i === 1 ? undefined : { drive: "follower" });
    if (i > 1) couplings.push(AutoMovieArchetypeCoupling.follow({ id: `neck/${jName}`, leader: "neck", follower: jName }));
    add(jName, `gooseneck${i}`, STEEL, { type: "path", radius: wire, points: [{ center: { x: neckReach, y: baseHeight }, radii: { x: neckReach, y: neckRise }, from: AutoMovieArchetypeMeasure.difference(180, linkAngle(i)), to: AutoMovieArchetypeMeasure.difference(180, linkAngle(i + 1)) }] }, AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 1, 0], [0, 0, 1]), w(2000));
    prev = jName;
  }

  add(prev, "capsule", STEEL, { type: "tube", stations: [{ y: 0, outer: wire, inner: 0 }, { y: AutoMovieArchetypeMeasure.difference(can, wire), outer: can, inner: 0 }, { y: capsuleLength, outer: can, inner: 0 }] }, AutoMovieArchetypeLocalFrame.facing([0, neckTop, neckReach], [0, 0, 1], [1, 0, 0]), w(1000));
  const grilleStations = [{ y: 0, outer: can, inner: 0 }, ...(b.grille ?? []).map((r) => ({ y: AutoMovieArchetypeMeasure.product([r.at, grilleLength]), outer: AutoMovieArchetypeMeasure.product([r.radius, basket]), inner: 0 }))];
  add(prev, "grille", STEEL, { type: "tube", stations: grilleStations }, AutoMovieArchetypeLocalFrame.facing([0, neckTop, grilleZ], [0, 0, 1], [1, 0, 0]), w(500));
  add(prev, "grilleBand", STEEL, { type: "torus", radius: basket, tube: AutoMovieArchetypeMeasure.product([b.band ?? 0.12, basket]) }, AutoMovieArchetypeLocalFrame.facing([0, neckTop, AutoMovieArchetypeMeasure.sum([grilleZ, AutoMovieArchetypeMeasure.product([b.bandPlace ?? 0.5, grilleLength])])], [0, 0, 1], [1, 0, 0]), w(500));
  const headSite: Site = AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.facing([0, neckTop, AutoMovieArchetypeMeasure.sum([grilleZ, grilleLength])], [0, 0, 1], [1, 0, 0]), material: "steel" });
  ensure(prev).ports.head = AutoMovieArchetypeLocalFrame.port(headSite.frame, "support");
  ensure(prev).sites.head = headSite;

  const muteFrame = AutoMovieArchetypeLocalFrame.facing([0, AutoMovieArchetypeMeasure.sum([baseHeight, muteHeight]), muteReach], [0, -1, 0], [1, 0, 0]);
  ensure("body").ports["joint:muteButton"] = AutoMovieArchetypeLocalFrame.port(muteFrame, "support");
  ensure("muteButton").ports.root = AutoMovieArchetypeLocalFrame.port(muteFrame, "base");
  joins.muteButton = AutoMovieArchetypePart.slide(AutoMovieArchetypePart.ref("body", "joint:muteButton"), AutoMovieArchetypePart.ref("muteButton", "root"), [0, muteTravel]);
  const btnStations = (b.button ?? []).map((r) => ({ y: AutoMovieArchetypeMeasure.product([r.at, muteHeight]), outer: AutoMovieArchetypeMeasure.product([r.radius, buttonR]), inner: 0 }));
  add("muteButton", "muteButtonCap", PLASTIC, { type: "tube", stations: btnStations }, AutoMovieArchetypeLocalFrame.quaternion([0, baseHeight, muteReach], [0, 0, 0, 1]), w(1200));
  const muteSite: Site = AutoMovieArchetypeContact.round({ frame: AutoMovieArchetypeLocalFrame.facing([0, AutoMovieArchetypeMeasure.sum([baseHeight, muteHeight]), muteReach], [0, 1, 0], [1, 0, 0]), radius: AutoMovieArchetypeMeasure.product([0.8, buttonR]), material: "plastic" });
  ensure("muteButton").ports.muteButton = AutoMovieArchetypeLocalFrame.port(muteSite.frame, "support");
  ensure("muteButton").sites.muteButton = muteSite;
  const restSite: Site = AutoMovieArchetypeContact.round({ frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, -1, 0], [1, 0, 0]), radius: foot, material: "rubber" });
  ensure("body").ports.rest = AutoMovieArchetypeLocalFrame.port(restSite.frame, "support");
  ensure("body").sites.rest = restSite;

  for (const [name, f] of Object.entries(frames)) uses[name] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(f.ports, f.sites));
  const ports: Record<string, IAutoMoviePartRef> = {
    base: AutoMovieArchetypePart.ref("body", "base"),
    rest: AutoMovieArchetypePart.ref("body", "rest"),
    muteButton: AutoMovieArchetypePart.ref("muteButton", "muteButton"),
    head: AutoMovieArchetypePart.ref(prev, "head"),
  };
  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses,
    joins,
    ports,
    sites: { rest: ports.rest!, muteButton: ports.muteButton!, head: ports.head! },
    controls: { neck: { joint: "neck" }, muteButton: { joint: "muteButton" } },
    rig: { couplings },
    ...(kg === undefined ? {} : { totalKg: kg }),
  });
}
