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
import { AutoMovieArchetypeKeyField } from "../../../templates/mechanisms/AutoMovieArchetypeKeyField";
import type { AutoMovieArchetypeUprightPiano } from "../../../templates/music/AutoMovieArchetypeUprightPiano";
import { declarePianoKeyPart } from "./declarePianoKeyPart";
import { listPianoKeys } from "./listPianoKeys";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Point = readonly [Measure, Measure, Measure];
type Site = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>;

const IDENTITY_FRAME = AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], [0, 0, 0, 1]);
const WOOD = AutoMovieArchetypeMatter.weighed("wood");
const STEEL = AutoMovieArchetypeMatter.weighed("steel");

/** An upright piano with its back at `Z = 0`, keyboard toward `+Z`, bass at `-X`. */
export function declareUprightPianoPart(params: AutoMovieArchetypeUprightPiano.IPartParams = {}): IAutoMoviePartAssembly {
  const b: AutoMovieArchetypeUprightPiano.IBuild = {
    panel: params.build?.panel ?? 0.02,
    back: params.build?.back ?? 0.12,
    keys: params.build?.keys ?? 88,
    lowest: params.build?.lowest ?? 21,
    keyBlocks: params.build?.keyBlocks ?? true,
    fall: params.build?.fall ?? 90,
    open: params.build?.open ?? 90,
    pedals: params.build?.pedals ?? 2,
    neck: params.build?.neck ?? 0.5,
    play: params.build?.play ?? 0.003,
  };
  const width: Measure = params.width ?? 1.53;
  const height: Measure = params.height ?? 1.21;
  const depth: Measure = params.depth ?? 0.61;
  const keyHeight: Measure = params.keyHeight ?? 0.7112;
  const octave: Measure = params.octave ?? 0.165;
  const keyLength: Measure = params.keyLength ?? 0.15;
  const blackLength: Measure = params.blackLength ?? 0.095;
  const dip: Measure = params.dip ?? 0.01;
  const blackRise: Measure = params.blackRise ?? 0.0127;
  const white: Measure = params.white ?? 0.02;
  const blackWidth: Measure = params.blackWidth ?? 0.0137;
  const gap: Measure = params.gap ?? 0.001;
  const cheek: Measure = params.cheek ?? 0.06;
  const fallboard: Measure = params.fallboard ?? 0.015;
  const bedThickness: Measure = params.bedThickness ?? 0.04;
  const p = {
    right: params.pedal?.right ?? 0.09,
    restHeight: params.pedal?.restHeight ?? 0.067,
    projection: params.pedal?.projection ?? 0.095,
    width: params.pedal?.width ?? 0.047,
    depth: params.pedal?.depth ?? 0.115,
    thickness: params.pedal?.thickness ?? 0.012,
    travel: params.pedal?.travel ?? 7.256747307537,
  };
  const kg: number = params.kg ?? 228;
  const w = (d: number) => ({ type: "allocated" as const, density: d });

  const sum = (...t: Measure[]): Measure => (t.length === 1 ? t[0]! : AutoMovieArchetypeMeasure.sum([t[0]!, t[1]!, ...t.slice(2)]));
  const sub = (a: Measure, c: Measure): Measure => AutoMovieArchetypeMeasure.difference(a, c);
  const mul = (...f: Measure[]): Measure => (f.length === 1 ? f[0]! : AutoMovieArchetypeMeasure.product([f[0]!, f[1]!, ...f.slice(2)]));
  const half = (v: Measure): Measure => mul(0.5, v);
  const mid = (a: Measure, c: Measure): Measure => half(sum(a, c));

  const body = sub(depth, keyLength);
  const between = sub(width, 2 * b.panel);
  const wall = sub(height, b.panel);
  const sill = sub(keyHeight, white);
  const bed = sub(sill, dip);
  const crest = sum(keyHeight, blackRise);
  const hinge = sum(crest, fallboard);
  const step = AutoMovieArchetypeMeasure.ratio(octave, 7);
  const side = half(between);
  const front = sub(body, b.panel);
  const inner = sub(half(width), cheek);
  const keysMiddle = sum(body, half(keyLength));
  const slotFoot = sub(sub(p.restHeight, p.thickness), b.play);
  const slotHead = sum(p.restHeight, b.play);
  const neck = mul(b.neck, p.width);
  const slot = sum(half(neck), b.play);
  const bass = mul(-1, side);

  const keys = listPianoKeys(b.keys, b.lowest);
  const keyboard = mul(keys.whites, step);
  const halfKb = half(keyboard);
  const keySizes = { step, gap, dip, white, keyLength, blackLength, blackWidth, blackRise };

  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {};
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};
  const ports: Record<string, IAutoMoviePartRef> = { base: AutoMovieArchetypePart.ref("body", "base") };
  const sites: Record<string, IAutoMoviePartRef> = {};
  const frames: Record<string, { ports: Record<string, IAutoMoviePartPort>; sites: Record<string, Site> }> = {
    body: { ports: { base: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") }, sites: {} },
  };
  const ensure = (n: string) => (frames[n] ??= { ports: {}, sites: {} });
  const addBoard = (owner: string, key: string, lo: Point, hi: Point): void => {
    uses[key] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: { ...WOOD, shape: { type: "box", width: sub(hi[0], lo[0]), height: sub(hi[1], lo[1]), depth: sub(hi[2], lo[2]) }, weight: w(700) },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
    }));
    ensure(owner).ports[`piece:${key}`] = AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([mid(lo[0], hi[0]), mid(lo[1], hi[1]), mid(lo[2], hi[2])], [0, 0, 0, 1]), "support");
    joins[key] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(owner, `piece:${key}`), AutoMovieArchetypePart.ref(key, "origin"));
  };
  const addPair = (name: string, [x0, x1]: readonly [Measure, Measure], [y0, y1]: readonly [Measure, Measure], [z0, z1]: readonly [Measure, Measure]): void => {
    addBoard("body", `left${name}`, [x0, y0, z0], [x1, y1, z1]);
    addBoard("body", `right${name}`, [mul(-1, x1), y0, z0], [mul(-1, x0), y1, z1]);
  };

  addBoard("body", "back", [bass, 0, 0], [side, wall, b.back]);
  addPair("Side", [side, half(width)], [0, wall], [0, body]);
  addBoard("body", "floor", [bass, 0, b.back], [side, b.panel, front]);
  addBoard("body", "lowerPanelFoot", [bass, 0, front], [side, slotFoot, body]);
  addBoard("body", "lowerPanel", [bass, slotHead, front], [side, sill, body]);
  addBoard("body", "upperPanel", [bass, sill, front], [side, wall, body]);
  addPair("Cheek", [inner, half(width)], [0, crest], [body, depth]);
  addBoard("body", "keyBed", [mul(-1, inner), sub(bed, bedThickness), body], [inner, bed, depth]);
  if (b.keyBlocks) addPair("KeyBlock", [halfKb, inner], [bed, crest], [body, depth]);

  const lidFrame = AutoMovieArchetypeLocalFrame.facing([0, hinge, body], [1, 0, 0], [0, 0, 1]);
  ensure("body").ports["joint:lid"] = AutoMovieArchetypeLocalFrame.port(lidFrame, "support");
  ensure("lid").ports.root = AutoMovieArchetypeLocalFrame.port(lidFrame, "base");
  joins.lid = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", "joint:lid"), AutoMovieArchetypePart.ref("lid", "root"), [0, b.fall]);
  controls.lid = { joint: "lid" };
  addBoard("lid", "fallboard", [mul(-1, halfKb), hinge, body], [halfKb, sum(hinge, keyLength), sum(body, fallboard)]);

  const topLidFrame = AutoMovieArchetypeLocalFrame.facing([0, height, 0], [-1, 0, 0], [0, 0, 1]);
  ensure("body").ports["joint:topLid"] = AutoMovieArchetypeLocalFrame.port(topLidFrame, "support");
  ensure("topLid").ports.root = AutoMovieArchetypeLocalFrame.port(topLidFrame, "base");
  joins.topLid = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", "joint:topLid"), AutoMovieArchetypePart.ref("topLid", "root"), [0, b.open]);
  controls.topLid = { joint: "topLid" };
  addBoard("topLid", "topLidBoard", [mul(-0.5, width), wall, 0], [half(width), height, body]);

  const softX = mul(-1, p.right);
  const left = sub(p.right, slot);
  const right = sum(p.right, slot);
  if (b.pedals === 1) {
    addBoard("body", "lowerPanelStile1", [bass, slotFoot, front], [left, slotHead, body]);
    addBoard("body", "lowerPanelStile2", [right, slotFoot, front], [side, slotHead, body]);
  } else if (b.pedals === 2) {
    addBoard("body", "lowerPanelStile1", [bass, slotFoot, front], [sub(softX, slot), slotHead, body]);
    addBoard("body", "lowerPanelStile2", [sum(softX, slot), slotFoot, front], [left, slotHead, body]);
    addBoard("body", "lowerPanelStile3", [right, slotFoot, front], [side, slotHead, body]);
  } else {
    addBoard("body", "lowerPanelStile1", [bass, slotFoot, front], [sub(softX, slot), slotHead, body]);
    addBoard("body", "lowerPanelStile2", [sum(softX, slot), slotFoot, front], [mul(-1, slot), slotHead, body]);
    addBoard("body", "lowerPanelStile3", [slot, slotFoot, front], [left, slotHead, body]);
    addBoard("body", "lowerPanelStile4", [right, slotFoot, front], [side, slotHead, body]);
  }

  const pedalList = b.pedals === 1
    ? [{ name: "damper", s: 1 }]
    : b.pedals === 2
      ? [{ name: "soft", s: -1 }, { name: "damper", s: 1 }]
      : [{ name: "soft", s: -1 }, { name: "middle", s: 0 }, { name: "damper", s: 1 }];
  for (const pd of pedalList) {
    const px = mul(pd.s, p.right);
    const on = `${pd.name}PedalHinge`;
    const plateBack = sub(p.projection, half(p.depth));
    const py = sub(p.restHeight, half(p.thickness));
    const pLen = sum(plateBack, p.thickness);
    const pf = AutoMovieArchetypeLocalFrame.facing([px, p.restHeight, body], [1, 0, 0], [0, 0, 1]);
    ensure("body").ports[`joint:${on}`] = AutoMovieArchetypeLocalFrame.port(pf, "support");
    ensure(on).ports.root = AutoMovieArchetypeLocalFrame.port(pf, "base");
    joins[on] = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", `joint:${on}`), AutoMovieArchetypePart.ref(on, "root"), [0, p.travel]);
    controls[on] = { joint: on };
    uses[`${pd.name}PedalLever`] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: { ...STEEL, shape: { type: "box", width: neck, height: p.thickness, depth: pLen }, weight: w(7850) },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
    }));
    uses[`${pd.name}PedalPlate`] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: { ...STEEL, shape: { type: "box", width: p.width, height: p.thickness, depth: p.depth }, weight: w(7850) },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
    }));
    ensure(on).ports[`piece:${pd.name}PedalLever`] = AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([px, py, sum(body, sub(plateBack, half(pLen)))], [0, 0, 0, 1]), "support");
    ensure(on).ports[`piece:${pd.name}PedalPlate`] = AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([px, py, sum(body, p.projection)], [0, 0, 0, 1]), "support");
    joins[`${pd.name}PedalLever`] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(on, `piece:${pd.name}PedalLever`), AutoMovieArchetypePart.ref(`${pd.name}PedalLever`, "origin"));
    joins[`${pd.name}PedalPlate`] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(on, `piece:${pd.name}PedalPlate`), AutoMovieArchetypePart.ref(`${pd.name}PedalPlate`, "origin"));
    const pSite = AutoMovieArchetypeContact.pad({ frame: AutoMovieArchetypeLocalFrame.facing([px, p.restHeight, sum(body, p.projection)], [0, 1, 0], [1, 0, 0]), width: p.width, depth: p.depth, material: "steel" });
    ensure(on).ports[`${pd.name}Pedal`] = AutoMovieArchetypeLocalFrame.port(pSite.frame, "support");
    ensure(on).sites[`${pd.name}Pedal`] = pSite;
    ports[`${pd.name}Pedal`] = AutoMovieArchetypePart.ref(on, `${pd.name}Pedal`);
    sites[`${pd.name}Pedal`] = AutoMovieArchetypePart.ref(on, `${pd.name}Pedal`);
  }

  const keybedSite: Site = AutoMovieArchetypeContact.pad({ frame: AutoMovieArchetypeLocalFrame.facing([0, keyHeight, keysMiddle], [0, 1, 0], [1, 0, 0]), width: keyboard, depth: keyLength, material: "plastic" });
  const lidGripSite: Site = AutoMovieArchetypeContact.grip({ frame: AutoMovieArchetypeLocalFrame.facing([0, sum(hinge, keyLength), sum(body, half(fallboard))], [0, 1, 0], [1, 0, 0]), length: keyboard, radius: half(fallboard), material: "wood" });
  const topLidGripSite: Site = AutoMovieArchetypeContact.grip({ frame: AutoMovieArchetypeLocalFrame.facing([0, sub(height, half(b.panel)), body], [0, 0, 1], [1, 0, 0]), length: width, radius: half(b.panel), material: "wood" });
  ensure("body").ports.keybed = AutoMovieArchetypeLocalFrame.port(keybedSite.frame, "support");
  ensure("body").sites.keybed = keybedSite;
  ensure("lid").ports.lidGrip = AutoMovieArchetypeLocalFrame.port(lidGripSite.frame, "support");
  ensure("lid").sites.lidGrip = lidGripSite;
  ensure("topLid").ports.topLidGrip = AutoMovieArchetypeLocalFrame.port(topLidGripSite.frame, "support");
  ensure("topLid").sites.topLidGrip = topLidGripSite;
  ports.keybed = AutoMovieArchetypePart.ref("body", "keybed");
  sites.keybed = AutoMovieArchetypePart.ref("body", "keybed");
  ports.lidGrip = AutoMovieArchetypePart.ref("lid", "lidGrip");
  sites.lidGrip = AutoMovieArchetypePart.ref("lid", "lidGrip");
  ports.topLidGrip = AutoMovieArchetypePart.ref("topLid", "topLidGrip");
  sites.topLidGrip = AutoMovieArchetypePart.ref("topLid", "topLidGrip");

  ensure("body").ports.keyFieldMount = AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([0, sill, body], [0, 0, 0, 1]), "support");
  const banks: IAutoMoviePartAssembly.IGroup[] = keys.shapes.map(({ id, selection, cut }) => ({
    ...selection,
    each: {
      uses: {
        [id]: AutoMovieArchetypePart.use(AutoMovieArchetypeKeyField.part({
          base: "bed",
          body: AutoMovieArchetypePart.frame(
            {
              base: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base"),
              "slot:key{key}": AutoMovieArchetypeLocalFrame.port(
                AutoMovieArchetypeLocalFrame.quaternion([mul(keys.offset, step), 0, 0], [0, 0, 0, 1]),
                "support",
              ),
            },
            {},
          ),
          keys: {
            keys: {
              type: "pressed",
              part: declarePianoKeyPart(keySizes, cut),
              copies: [{
                key: "key{key}",
                site: "key{key}",
                at: AutoMovieArchetypePart.ref("bed", "slot:key{key}"),
              }],
            },
          },
          publish: { ports: { base: AutoMovieArchetypePart.ref("bed", "base") } },
        })),
      },
      joins: {
        [id]: AutoMovieArchetypePart.fixed(
          AutoMovieArchetypePart.ref("body", "keyFieldMount"),
          AutoMovieArchetypePart.ref(id, "base"),
        ),
      },
      sites: { "key{key}": AutoMovieArchetypePart.ref(id, "key{key}") },
      controls: { "key{key}": AutoMovieArchetypePart.ref(id, "key{key}") },
      relationThings: { 0: [id], 1: [id] },
      relationFrom: { 0: [id] },
    },
  }));

  for (const [name, f] of Object.entries(frames)) uses[name] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(f.ports, f.sites));

  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses,
    joins,
    ports,
    sites,
    controls,
    relations: [
      { type: "apart", things: [], from: [] },
      { type: "apart", things: [], from: ["keyBed"] },
    ],
    groups: [{ count: keys.count, index: "key", first: 1, each: { groups: banks } }],
    totalKg: kg,
  });
}
