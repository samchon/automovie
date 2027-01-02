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
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import type { AutoMovieArchetypeDjDeck } from "../../../templates/music/AutoMovieArchetypeDjDeck";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Site = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>;

const IDENTITY_FRAME = AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], [0, 0, 0, 1]);
const PLASTIC = AutoMovieArchetypeMatter.weighed("plastic");
const STEEL = AutoMovieArchetypeMatter.weighed("steel");
const RUBBER = AutoMovieArchetypeMatter.weighed("rubber");
const SIDES = [{ side: "Left", sign: -1, spin: "leftPlatter" }, { side: "Right", sign: 1, spin: "rightPlatter" }] as const;
const BANDS = ["High", "Mid", "Low"] as const;

/** A two-platter DJ controller standing on its feet, its operator at `+Z`. */
export function declareDjDeckPart(params: AutoMovieArchetypeDjDeck.IPartParams = {}): IAutoMoviePartAssembly {
  const b: AutoMovieArchetypeDjDeck.IBuild = {
    layout: params.build?.layout ?? { platter: { x: 0.32, z: -0.1 }, mixer: 0.06, knobs: [-0.36, -0.24, -0.12], channel: 0.15, crossfader: 0.38 },
    deck: params.build?.deck ?? 0.1,
    rim: params.build?.rim ?? 1.06,
    fingers: params.build?.fingers ?? 0.7,
    cap: params.build?.cap ?? { length: 0.6, height: 0.5 },
    footHeight: params.build?.footHeight ?? 0.08,
    footRadius: params.build?.footRadius ?? 0.02,
    footPlace: params.build?.footPlace ?? [0.44, 0.4],
    consoleBevel: params.build?.consoleBevel ?? 0.1,
    plate: params.build?.plate ?? [0.98, 0.96],
    plateCorner: params.build?.plateCorner ?? 0.02,
    spindleHeight: params.build?.spindleHeight ?? 0.12,
    spindleRadius: params.build?.spindleRadius ?? 0.1,
    rimHeight: params.build?.rimHeight ?? 0.6,
    platterMark: params.build?.platterMark ?? [0.02, 0.05, 0.2],
    platterMarkBehind: params.build?.platterMarkBehind ?? 0.36,
    knobGap: params.build?.knobGap ?? 0.06,
    knobHeight: params.build?.knobHeight ?? 0.9,
    knobSkirt: params.build?.knobSkirt ?? 0.2,
    knobTop: params.build?.knobTop ?? 0.42,
    knobShaft: params.build?.knobShaft ?? 0.2,
    knobMark: params.build?.knobMark ?? [0.08, 0.04, 0.3],
    knobMarkBehind: params.build?.knobMarkBehind ?? 0.24,
    capGap: params.build?.capGap ?? 0.06,
    capBevel: params.build?.capBevel ?? 0.08,
    stem: params.build?.stem ?? [0.15, 0.3],
    slot: params.build?.slot ?? [0.25, 0.4],
    slotCorner: params.build?.slotCorner ?? 0.1,
    faderMark: params.build?.faderMark ?? [0.8, 0.02, 0.064],
    cueRise: params.build?.cueRise ?? 1.5,
    cueOpening: params.build?.cueOpening ?? 1.1,
    cueBevel: params.build?.cueBevel ?? 0.4,
  };
  const width: Measure = params.width ?? 0.66;
  const depth: Measure = params.depth ?? 0.33;
  const height: Measure = params.height ?? 0.055;
  const platterDiameter: Measure = params.platterDiameter ?? 0.2;
  const platterHeight: Measure = params.platterHeight ?? 0.018;
  const faderTravel: Measure = params.faderTravel ?? 0.06;
  const knobDiameter: Measure = params.knobDiameter ?? 0.02;
  const knobTravel: Measure = params.knobTravel ?? 135;
  const buttonSize: Measure = params.buttonSize ?? 0.022;
  const buttonTravel: Measure = params.buttonTravel ?? 0.002;
  const kg: number | undefined = params.kg ?? (Object.keys(params).length === 0 ? 5 : undefined);
  const w = (density: number) => (kg === undefined ? { type: "density" as const, kgPerM3: density } : { type: "allocated" as const, density });

  const wide = (s: Measure): Measure => AutoMovieArchetypeMeasure.product([s, width]);
  const long = (s: Measure): Measure => AutoMovieArchetypeMeasure.product([s, depth]);
  const over = (r: Measure): Measure => AutoMovieArchetypeMeasure.sum([height, r]);
  const knob = (s: Measure): Measure => AutoMovieArchetypeMeasure.product([s, knobDiameter]);
  const btn = (s: Measure): Measure => AutoMovieArchetypeMeasure.product([s, buttonSize]);

  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {};
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};
  const ports: Record<string, IAutoMoviePartRef> = { base: AutoMovieArchetypePart.ref("body", "base") };
  const sites: Record<string, IAutoMoviePartRef> = {};
  const frames: Record<string, { ports: Record<string, IAutoMoviePartPort>; sites: Record<string, Site> }> = {
    body: { ports: { base: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") }, sites: {} },
  };
  const ensure = (n: string) => (frames[n] ??= { ports: {}, sites: {} });
  const add = (owner: string, key: string, matter: ReturnType<typeof AutoMovieArchetypeMatter.weighed>, shape: IAutoMoviePartLeaf["element"]["shape"], at: readonly [Measure, Measure, Measure], weight: IAutoMoviePartLeaf["element"]["weight"]): void => {
    uses[key] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: { ...matter, shape, weight },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
    }));
    ensure(owner).ports[`piece:${key}`] = AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion(at, [0, 0, 0, 1]), "support");
    joins[key] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(owner, `piece:${key}`), AutoMovieArchetypePart.ref(key, "origin"));
  };
  const addDisc = (owner: string, key: string, matter: ReturnType<typeof AutoMovieArchetypeMatter.weighed>, r: Measure, inner: Measure, h: Measure, x: Measure, fromY: Measure, z: Measure, weight: IAutoMoviePartLeaf["element"]["weight"]): void => {
    add(owner, key, matter, { type: "tube", stations: [{ y: AutoMovieArchetypeMeasure.product([-0.5, h]), outer: r, inner }, { y: AutoMovieArchetypeMeasure.product([0.5, h]), outer: r, inner }] }, [x, AutoMovieArchetypeMeasure.sum([fromY, AutoMovieArchetypeMeasure.product([0.5, h])]), z], weight);
  };
  const addBox = (owner: string, key: string, matter: ReturnType<typeof AutoMovieArchetypeMatter.weighed>, wx: Measure, hz: Measure, dy: Measure, x: Measure, fromY: Measure, z: Measure, weight: IAutoMoviePartLeaf["element"]["weight"]): void => {
    add(owner, key, matter, { type: "box", width: wx, height: dy, depth: hz }, [x, AutoMovieArchetypeMeasure.sum([fromY, AutoMovieArchetypeMeasure.product([0.5, dy])]), z], weight);
  };
  const addSite = (owner: string, key: string, site: Site): void => {
    ensure(owner).ports[key] = AutoMovieArchetypeLocalFrame.port(site.frame, "support");
    ensure(owner).sites[key] = site;
    ports[key] = AutoMovieArchetypePart.ref(owner, key);
    sites[key] = AutoMovieArchetypePart.ref(owner, key);
  };
  const addHinge = (name: string, at: readonly [Measure, Measure, Measure], range: "endless" | readonly [Measure, Measure]): void => {
    const f = AutoMovieArchetypeLocalFrame.facing(at, [0, 1, 0], [1, 0, 0]);
    ensure("body").ports[`joint:${name}`] = AutoMovieArchetypeLocalFrame.port(f, "support");
    ensure(name).ports.root = AutoMovieArchetypeLocalFrame.port(f, "base");
    joins[name] = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", `joint:${name}`), AutoMovieArchetypePart.ref(name, "root"), range);
    controls[name] = { joint: name };
  };
  const addSlide = (name: string, at: readonly [Measure, Measure, Measure], out: readonly [number, number, number], range: readonly [Measure, Measure]): void => {
    const f = AutoMovieArchetypeLocalFrame.facing(at, out, out[1] === 0 ? [0, 1, 0] : [1, 0, 0]);
    ensure("body").ports[`joint:${name}`] = AutoMovieArchetypeLocalFrame.port(f, "support");
    ensure(name).ports.root = AutoMovieArchetypeLocalFrame.port(f, "base");
    joins[name] = AutoMovieArchetypePart.slide(AutoMovieArchetypePart.ref("body", `joint:${name}`), AutoMovieArchetypePart.ref(name, "root"), range);
    controls[name] = { joint: name };
  };

  const foot: Measure = AutoMovieArchetypeMeasure.product([b.footHeight, height]);
  const thick: Measure = AutoMovieArchetypeMeasure.product([b.deck, height]);
  const bottom: Measure = AutoMovieArchetypeMeasure.difference(height, thick);
  for (const [name, sx, sz] of [["footLeftBack", -1, -1], ["footLeftFront", -1, 1], ["footRightBack", 1, -1], ["footRightFront", 1, 1]] as const) {
    addDisc("body", name, RUBBER, wide(b.footRadius), 0, foot, wide(AutoMovieArchetypeMeasure.product([b.footPlace[0], sx])), 0, long(AutoMovieArchetypeMeasure.product([b.footPlace[1], sz])), w(1200));
  }
  addBox("body", "console", PLASTIC, width, depth, AutoMovieArchetypeMeasure.difference(bottom, foot), 0, foot, 0, w(279.5));
  addBox("body", "deck", PLASTIC, wide(b.plate[0]), long(b.plate[1]), thick, 0, bottom, 0, w(1200));

  for (const { side, sign, spin } of SIDES) {
    const px = wide(AutoMovieArchetypeMeasure.product([b.layout.platter.x, sign]));
    const pz = long(b.layout.platter.z);
    const spindleH = AutoMovieArchetypeMeasure.product([b.spindleHeight, platterHeight]);
    const fromY = over(spindleH);
    const topY = AutoMovieArchetypeMeasure.sum([fromY, platterHeight]);
    const pR = AutoMovieArchetypeMeasure.product([0.5, platterDiameter]);
    addDisc("body", `spindle${side}`, STEEL, AutoMovieArchetypeMeasure.product([b.spindleRadius, platterDiameter]), 0, spindleH, px, height, pz, w(7850));
    addHinge(spin, [px, topY, pz], "endless");
    addDisc(spin, `platter${side}`, PLASTIC, pR, 0, platterHeight, px, fromY, pz, w(1200));
    addDisc(spin, `platterRim${side}`, PLASTIC, AutoMovieArchetypeMeasure.product([0.5, b.rim, platterDiameter]), pR, AutoMovieArchetypeMeasure.product([b.rimHeight, platterHeight]), px, fromY, pz, w(1200));
    addBox(spin, `platterMark${side}`, PLASTIC, AutoMovieArchetypeMeasure.product([b.platterMark[0], platterDiameter]), AutoMovieArchetypeMeasure.product([b.platterMark[2], platterDiameter]), AutoMovieArchetypeMeasure.product([b.platterMark[1], platterHeight]), px, topY, AutoMovieArchetypeMeasure.difference(pz, AutoMovieArchetypeMeasure.product([b.platterMarkBehind, platterDiameter])), { type: "drawing" });
    addSite(spin, spin, AutoMovieArchetypeContact.round({ frame: AutoMovieArchetypeLocalFrame.facing([px, topY, pz], [0, 1, 0], [1, 0, 0]), radius: pR, material: "plastic" }));
  }

  const knobFoot: Measure = over(knob(b.knobGap));
  const knobTop: Measure = AutoMovieArchetypeMeasure.sum([knobFoot, knob(b.knobHeight)]);
  for (const { side, sign } of SIDES) {
    for (const [row, band] of BANDS.entries()) {
      const id = `eq${band}${side}`;
      const kx = wide(AutoMovieArchetypeMeasure.product([b.layout.mixer, sign]));
      const kz = long(b.layout.knobs[row]!);
      addDisc("body", `${id}Shaft`, STEEL, knob(b.knobShaft), 0, knob(b.knobGap), kx, height, kz, w(7850));
      addHinge(id, [kx, knobTop, kz], [AutoMovieArchetypeMeasure.product([-1, knobTravel]), knobTravel]);
      add(id, `${id}Knob`, PLASTIC, {
        type: "tube",
        stations: [
          { y: 0, outer: knob(0.5), inner: 0 },
          { y: knob(b.knobSkirt), outer: knob(0.5), inner: 0 },
          { y: knob(b.knobHeight), outer: knob(b.knobTop), inner: 0 },
        ],
      }, [kx, knobFoot, kz], w(1200));
      addBox(id, `${id}Mark`, PLASTIC, knob(b.knobMark[0]), knob(b.knobMark[2]), knob(b.knobMark[1]), kx, knobTop, AutoMovieArchetypeMeasure.difference(kz, knob(b.knobMarkBehind)), { type: "drawing" });
      addSite(id, id, AutoMovieArchetypeContact.round({ frame: AutoMovieArchetypeLocalFrame.facing([kx, knobTop, kz], [0, 1, 0], [1, 0, 0]), radius: knob(b.knobTop), material: "plastic" }));
    }
  }

  const capFoot: Measure = over(btn(b.capGap));
  const capH: Measure = btn(b.cap.height);
  const capTop: Measure = AutoMovieArchetypeMeasure.sum([capFoot, capH]);
  const halfTravel: Measure = AutoMovieArchetypeMeasure.product([0.5, faderTravel]);
  for (const { id, fx, fz, sideways } of [
    ...SIDES.map(({ side, sign }) => ({ id: `channelFader${side}`, fx: wide(AutoMovieArchetypeMeasure.product([b.layout.mixer, sign])), fz: long(b.layout.channel), sideways: false })),
    { id: "crossfader", fx: 0 as Measure, fz: long(b.layout.crossfader), sideways: true },
  ]) {
    const capW = sideways ? btn(b.cap.length) : buttonSize;
    const capD = sideways ? buttonSize : btn(b.cap.length);
    addSlide(id, [fx, capTop, fz], sideways ? [1, 0, 0] : [0, 0, -1], [AutoMovieArchetypeMeasure.product([-1, halfTravel]), halfTravel]);
    addBox(id, `${id}Stem`, STEEL, sideways ? btn(b.stem[1]) : btn(b.stem[0]), sideways ? btn(b.stem[0]) : btn(b.stem[1]), AutoMovieArchetypeMeasure.sum([btn(b.capGap), AutoMovieArchetypeMeasure.product([0.5, thick])]), fx, AutoMovieArchetypeMeasure.difference(capFoot, AutoMovieArchetypeMeasure.sum([btn(b.capGap), AutoMovieArchetypeMeasure.product([0.5, thick])])), fz, w(7850));
    addBox(id, `${id}Cap`, PLASTIC, capW, capD, capH, fx, capFoot, fz, w(1200));
    addBox(id, `${id}Mark`, PLASTIC, sideways ? btn(b.faderMark[2]) : btn(b.faderMark[0]), sideways ? btn(b.faderMark[0]) : btn(b.faderMark[2]), btn(b.faderMark[1]), fx, capTop, fz, { type: "drawing" });
    addSite(id, id, AutoMovieArchetypeContact.pad({ frame: AutoMovieArchetypeLocalFrame.facing([fx, capTop, fz], [0, 1, 0], [1, 0, 0]), width: capW, depth: capD, material: "plastic" }));
  }

  const cueZ: Measure = AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.product([0.5, depth]), buttonSize);
  const cueTop: Measure = over(AutoMovieArchetypeMeasure.product([b.cueRise, buttonTravel]));
  const cueFoot: Measure = AutoMovieArchetypeMeasure.sum([bottom, buttonTravel]);
  for (const { side, sign } of SIDES) {
    const id = `cue${side}`;
    const cx = wide(AutoMovieArchetypeMeasure.product([b.layout.platter.x, sign]));
    addSlide(id, [cx, cueTop, cueZ], [0, -1, 0], [0, buttonTravel]);
    addBox(id, `${id}Cap`, PLASTIC, buttonSize, buttonSize, AutoMovieArchetypeMeasure.difference(cueTop, cueFoot), cx, cueFoot, cueZ, w(1200));
    addSite(id, id, AutoMovieArchetypeContact.pad({ frame: AutoMovieArchetypeLocalFrame.facing([cx, cueTop, cueZ], [0, 1, 0], [1, 0, 0]), width: buttonSize, depth: buttonSize, material: "plastic" }));
  }

  const [highest, , lowest] = b.layout.knobs;
  addSite("body", "eqKnobs", AutoMovieArchetypeContact.pad({
    frame: AutoMovieArchetypeLocalFrame.facing([0, knobTop, long(AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([highest, lowest])]))], [0, 1, 0], [1, 0, 0]),
    width: AutoMovieArchetypeMeasure.sum([wide(AutoMovieArchetypeMeasure.product([2, b.layout.mixer])), knobDiameter]),
    depth: AutoMovieArchetypeMeasure.sum([long(AutoMovieArchetypeMeasure.difference(lowest, highest)), knobDiameter]),
    material: "plastic",
  }));
  addSite("body", "cueButtons", AutoMovieArchetypeContact.pad({
    frame: AutoMovieArchetypeLocalFrame.facing([0, cueTop, cueZ], [0, 1, 0], [1, 0, 0]),
    width: AutoMovieArchetypeMeasure.sum([wide(AutoMovieArchetypeMeasure.product([2, b.layout.platter.x])), buttonSize]),
    depth: buttonSize,
    material: "plastic",
  }));

  for (const [name, f] of Object.entries(frames)) uses[name] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(f.ports, f.sites));

  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses,
    joins,
    ports,
    sites,
    controls,
    rig: {
      symmetries: [
        AutoMovieArchetypeLocalFrame.mirrorSides({
          id: "mirror",
          across: "x",
          pairs: [
            ["leftPlatter", "rightPlatter"],
            ["channelFaderLeft", "channelFaderRight"],
            ["cueLeft", "cueRight"],
            ...BANDS.map((band) => [`eq${band}Left`, `eq${band}Right`] as const),
          ],
          opposed: [
            ...SIDES.map(({ spin }) => spin),
            ...SIDES.flatMap(({ side }) => BANDS.map((band) => `eq${band}${side}`)),
            "crossfader",
          ],
        }),
      ],
    },
    ...(kg === undefined ? {} : { totalKg: kg }),
  });
}
