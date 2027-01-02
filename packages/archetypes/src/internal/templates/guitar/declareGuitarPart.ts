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
import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeGuitar } from "../../../templates/music/AutoMovieArchetypeGuitar";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Point = readonly [Measure, Measure, Measure];
type Site = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>;

const IDENTITY_FRAME = AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], [0, 0, 0, 1]);
const ROSEWOOD = AutoMovieArchetypeMatter.weighed("rosewood");
const SPRUCE = AutoMovieArchetypeMatter.weighed("spruce");
const MAHOGANY = AutoMovieArchetypeMatter.weighed("mahogany");
const EBONY = AutoMovieArchetypeMatter.weighed("ebony");
const BONE = AutoMovieArchetypeMatter.weighed("bone");
const STEEL = AutoMovieArchetypeMatter.weighed("steel");
const STRINGS = [
  { id: "string1", across: 0.5, side: 1, post: 0 },
  { id: "string2", across: 0.3, side: 1, post: 1 },
  { id: "string3", across: 0.1, side: 1, post: 2 },
  { id: "string4", across: -0.1, side: -1, post: 2 },
  { id: "string5", across: -0.3, side: -1, post: 1 },
  { id: "string6", across: -0.5, side: -1, post: 0 },
] as const;

const stringLeft = (fret: Measure): Measure =>
  AutoMovieArchetypeMeasure.power(2, AutoMovieArchetypeMeasure.ratio(AutoMovieArchetypeMeasure.product([-1, fret]), 12));

/** A steel-string guitar lying on its back with neck along `+X` and body to `-X`. */
export function declareGuitarPart(params: AutoMovieArchetypeGuitar.IPartParams = {}): IAutoMoviePartAssembly {
  const b = {
    joint: params.build?.joint ?? 14,
    frets: params.build?.frets ?? 20,
    upperBout: params.build?.upperBout ?? 0.736,
    waist: params.build?.waist ?? 0.7,
    plate: params.build?.plate ?? 0.024,
    side: params.build?.side ?? 0.015,
    heel: params.build?.heel ?? 0.8,
    board: params.build?.board ?? 0.29,
    fret: params.build?.fret ?? 0.024,
    strings: params.build?.strings ?? { span: 0.857, gauges: [0.0069, 0.0091, 0.0137, 0.0183, 0.024, 0.0303] as const, nut: 0.036, saddle: 0.125 },
    bridge: params.build?.bridge ?? { long: 0.384, broad: 0.069, high: 0.07 },
    headstock: params.build?.headstock ?? { thick: 0.65, lean: 0.25 },
    pegs: params.build?.pegs ?? { along: [0.2, 0.5, 0.8] as const, across: 0.3 },
    heelFoot: params.build?.heelFoot ?? 0.01,
    heelMiddle: params.build?.heelMiddle ?? ([0.06, 0.6] as const),
    heelTop: params.build?.heelTop ?? 0.2,
    nutLength: params.build?.nutLength ?? 0.12,
    bridgeAhead: params.build?.bridgeAhead ?? 0.15,
    saddleSize: params.build?.saddleSize ?? ([0.07, 1.3] as const),
    strapButton: params.build?.strapButton ?? ([0.15, 0.22] as const),
    heelButtonUp: params.build?.heelButtonUp ?? 0.04,
    stringTail: params.build?.stringTail ?? ([0.3, 0.95] as const),
    postRadius: params.build?.postRadius ?? 0.07,
    postRise: params.build?.postRise ?? ([0.08, 0.2] as const),
    gear: params.build?.gear ?? ([0.35, 0.14, 0.3] as const),
    pegRadius: params.build?.pegRadius ?? 0.05,
    pegReach: params.build?.pegReach ?? ([0.3, 0.36] as const),
    pegHead: params.build?.pegHead ?? ([0.42, 0.15, 0.32] as const),
    lapContact: params.build?.lapContact ?? 0.2,
    lapStation: params.build?.lapStation ?? 0.615,
  };
  const bodyLength: Measure = params.bodyLength ?? 0.508;
  const bodyWidth: Measure = params.bodyWidth ?? 0.396875;
  const bodyDepth: Measure = params.bodyDepth ?? 0.123825;
  const neckThickness: Measure = params.neckThickness ?? 0.022;
  const head: Measure = params.head ?? 0.19;
  const headWidthRatio: Measure = params.headWidthRatio ?? 1.6;
  const scale: Measure = params.scale ?? 25.4 * AutoMovieArchetypeUnits.INCH;
  const nut: Measure = params.nut ?? 1.75 * AutoMovieArchetypeUnits.INCH;
  const saddle: Measure = params.saddle ?? (2 + 5 / 32) * AutoMovieArchetypeUnits.INCH;
  const high = params.handed === "left" ? -1 : 1;
  const kg: number | undefined = params.kg ?? (Object.keys(params).length === 0 ? 1.9277675725 : undefined);
  const w = (d: number) => (kg === undefined ? { type: "density" as const, kgPerM3: d } : { type: "allocated" as const, density: d });

  const nuts = (v: Measure): Measure => AutoMovieArchetypeMeasure.product([v, nut]);
  const long = (v: Measure): Measure => AutoMovieArchetypeMeasure.product([v, bodyLength]);
  const reach = AutoMovieArchetypeMeasure.product([scale, AutoMovieArchetypeMeasure.difference(1, stringLeft(b.joint))]);
  const boardLength = AutoMovieArchetypeMeasure.product([scale, AutoMovieArchetypeMeasure.difference(1, stringLeft(AutoMovieArchetypeMeasure.sum([b.frets, 1])))]);
  const board = AutoMovieArchetypeMeasure.product([b.board, neckThickness]);
  const neckT = AutoMovieArchetypeMeasure.difference(neckThickness, board);
  const face = AutoMovieArchetypeMeasure.sum([bodyDepth, board]);
  const fretR = nuts(b.fret);
  const span = nuts(b.strings.span);
  const low = nuts(b.strings.nut);
  const tall = nuts(b.strings.saddle);
  const bridgeX = AutoMovieArchetypeMeasure.difference(reach, scale);
  const bridgeHigh = AutoMovieArchetypeMeasure.product([b.bridge.high, bodyDepth]);
  const broad = (v: Measure): Measure => long(AutoMovieArchetypeMeasure.product([v, b.bridge.broad]));
  const headWidth = AutoMovieArchetypeMeasure.product([headWidthRatio, nut]);
  const thick = AutoMovieArchetypeMeasure.product([b.headstock.thick, neckThickness]);
  const headFace = (beyond: Measure): Measure => AutoMovieArchetypeMeasure.difference(bodyDepth, AutoMovieArchetypeMeasure.product([b.headstock.lean, beyond]));
  const underside = (below: Measure): Measure =>
    AutoMovieArchetypeMeasure.sum([face, low, AutoMovieArchetypeMeasure.product([AutoMovieArchetypeMeasure.ratio(AutoMovieArchetypeMeasure.difference(tall, low), scale), below])]);
  const heelHalf = AutoMovieArchetypeMeasure.product([0.5, b.heel, bodyDepth]);
  const heelAt: Point = [
    AutoMovieArchetypeMeasure.sum([long(AutoMovieArchetypeMeasure.product([-1, b.heelFoot])), AutoMovieArchetypeMeasure.product([b.heelButtonUp, reach])]),
    AutoMovieArchetypeMeasure.difference(bodyDepth, heelHalf),
    AutoMovieArchetypeMeasure.product([-0.5, high, nut]),
  ];
  const tailAt: Point = [long(-1), AutoMovieArchetypeMeasure.product([0.5, bodyDepth]), 0];
  const btnLen = nuts(b.strapButton[1]);
  const btnR = nuts(b.strapButton[0]);

  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {};
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};
  const bodyPorts: Record<string, IAutoMoviePartPort> = { base: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") };
  const bodySites: Record<string, Site> = {};
  const ports: Record<string, IAutoMoviePartRef> = { base: AutoMovieArchetypePart.ref("body", "base") };
  const sites: Record<string, IAutoMoviePartRef> = {};

  const add = (owner: string, mp: Record<string, IAutoMoviePartPort>, key: string, matter: ReturnType<typeof AutoMovieArchetypeMatter.weighed>, shape: IAutoMoviePartLeaf["element"]["shape"], frame: ReturnType<typeof AutoMovieArchetypeLocalFrame.quaternion> | ReturnType<typeof AutoMovieArchetypeLocalFrame.facing>, d: number): void => {
    uses[key] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: { ...matter, shape, weight: w(d) },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
    }));
    mp[`piece:${key}`] = AutoMovieArchetypeLocalFrame.port(frame, "support");
    joins[key] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(owner, `piece:${key}`), AutoMovieArchetypePart.ref(key, "origin"));
  };
  const addStrut = (owner: string, mp: Record<string, IAutoMoviePartPort>, key: string, r: Measure, from: Point, to: Point, matter: ReturnType<typeof AutoMovieArchetypeMatter.weighed>, d: number): void => {
    add(owner, mp, key, matter, { type: "strut", from: { part: null, offset: { x: from[0], y: from[1], z: from[2] } }, to: { part: null, offset: { x: to[0], y: to[1], z: to[2] } }, wall: { from: { outer: r, inner: 0 }, to: { outer: r, inner: 0 } } }, IDENTITY_FRAME, d);
  };

  add("body", bodyPorts, "bodyBlock", ROSEWOOD, { type: "box", width: bodyLength, height: bodyDepth, depth: bodyWidth }, AutoMovieArchetypeLocalFrame.quaternion([long(-0.5), AutoMovieArchetypeMeasure.product([0.5, bodyDepth]), 0], [0, 0, 0, 1]), 383);
  add("body", bodyPorts, "topPlate", SPRUCE, { type: "box", width: bodyLength, height: AutoMovieArchetypeMeasure.product([b.plate, bodyDepth]), depth: bodyWidth }, AutoMovieArchetypeLocalFrame.quaternion([long(-0.5), AutoMovieArchetypeMeasure.difference(bodyDepth, AutoMovieArchetypeMeasure.product([0.5, b.plate, bodyDepth])), 0], [0, 0, 0, 1]), 450);
  add("body", bodyPorts, "neck", MAHOGANY, { type: "box", width: reach, height: neckT, depth: nut }, AutoMovieArchetypeLocalFrame.quaternion([AutoMovieArchetypeMeasure.product([0.5, reach]), AutoMovieArchetypeMeasure.difference(bodyDepth, AutoMovieArchetypeMeasure.product([0.5, neckT])), 0], [0, 0, 0, 1]), 540);
  add("body", bodyPorts, "fingerboard", EBONY, { type: "box", width: boardLength, height: board, depth: nut }, AutoMovieArchetypeLocalFrame.quaternion([AutoMovieArchetypeMeasure.difference(reach, AutoMovieArchetypeMeasure.product([0.5, boardLength])), AutoMovieArchetypeMeasure.sum([bodyDepth, AutoMovieArchetypeMeasure.product([0.5, board])]), 0], [0, 0, 0, 1]), 1100);
  add("body", bodyPorts, "nut", BONE, { type: "box", width: nuts(b.nutLength), height: AutoMovieArchetypeMeasure.sum([board, low]), depth: nut }, AutoMovieArchetypeLocalFrame.quaternion([AutoMovieArchetypeMeasure.sum([reach, nuts(AutoMovieArchetypeMeasure.product([0.5, b.nutLength]))]), AutoMovieArchetypeMeasure.sum([bodyDepth, AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([board, low])])]), 0], [0, 0, 0, 1]), 1900);
  add("body", bodyPorts, "headstock", MAHOGANY, { type: "box", width: head, height: thick, depth: headWidth }, AutoMovieArchetypeLocalFrame.quaternion([AutoMovieArchetypeMeasure.sum([reach, AutoMovieArchetypeMeasure.product([0.5, head])]), AutoMovieArchetypeMeasure.difference(headFace(AutoMovieArchetypeMeasure.product([0.5, head])), AutoMovieArchetypeMeasure.product([0.5, thick])), 0], [0, 0, 0, 1]), 540);
  add("body", bodyPorts, "bridge", EBONY, { type: "box", width: broad(1), height: bridgeHigh, depth: AutoMovieArchetypeMeasure.product([b.bridge.long, bodyWidth]) }, AutoMovieArchetypeLocalFrame.quaternion([AutoMovieArchetypeMeasure.difference(bridgeX, broad(b.bridgeAhead)), AutoMovieArchetypeMeasure.sum([bodyDepth, AutoMovieArchetypeMeasure.product([0.5, bridgeHigh])]), 0], [0, 0, 0, 1]), 1100);
  add("body", bodyPorts, "saddle", BONE, { type: "box", width: broad(b.saddleSize[0]), height: AutoMovieArchetypeMeasure.sum([board, tall]), depth: AutoMovieArchetypeMeasure.product([b.saddleSize[1], saddle]) }, AutoMovieArchetypeLocalFrame.quaternion([bridgeX, AutoMovieArchetypeMeasure.sum([bodyDepth, AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([board, tall])])]), 0], [0, 0, 0, 1]), 1900);
  add("body", bodyPorts, "tailButton", BONE, { type: "tube", stations: [{ y: AutoMovieArchetypeMeasure.product([-0.5, btnLen]), outer: btnR, inner: 0 }, { y: AutoMovieArchetypeMeasure.product([0.5, btnLen]), outer: btnR, inner: 0 }] }, AutoMovieArchetypeLocalFrame.facing([AutoMovieArchetypeMeasure.difference(tailAt[0], AutoMovieArchetypeMeasure.product([0.5, btnLen])), tailAt[1], 0], [-1, 0, 0], [0, 1, 0]), 1900);
  add("body", bodyPorts, "heelButton", BONE, { type: "tube", stations: [{ y: AutoMovieArchetypeMeasure.product([-0.5, btnLen]), outer: btnR, inner: 0 }, { y: AutoMovieArchetypeMeasure.product([0.5, btnLen]), outer: btnR, inner: 0 }] }, AutoMovieArchetypeLocalFrame.facing([heelAt[0], heelAt[1], AutoMovieArchetypeMeasure.difference(heelAt[2], AutoMovieArchetypeMeasure.product([0.5, high, btnLen]))], [0, 0, -high], [0, 1, 0]), 1900);

  const addSite = (key: string, site: Site): void => {
    bodyPorts[key] = AutoMovieArchetypeLocalFrame.port(site.frame, "support");
    bodySites[key] = site;
    ports[key] = AutoMovieArchetypePart.ref("body", key);
    sites[key] = AutoMovieArchetypePart.ref("body", key);
  };
  addSite("lap", AutoMovieArchetypeContact.pad({ frame: AutoMovieArchetypeLocalFrame.facing([long(AutoMovieArchetypeMeasure.difference(b.lapStation, 1)), AutoMovieArchetypeMeasure.product([0.5, bodyDepth]), AutoMovieArchetypeMeasure.product([0.5, high, b.waist, bodyWidth])], [0, 0, high], [1, 0, 0]), width: long(b.lapContact), depth: bodyDepth, material: "wood" }));
  addSite("strapTail", AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.facing(tailAt, [-1, 0, 0], [0, 1, 0]), material: "ceramic" }));
  addSite("strapHeel", AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.facing(heelAt, [0, 0, -high], [1, 0, 0]), material: "ceramic" }));
  addSite("neck", AutoMovieArchetypeContact.grip({ frame: AutoMovieArchetypeLocalFrame.facing([AutoMovieArchetypeMeasure.product([0.5, reach]), face, 0], [0, 1, 0], [1, 0, 0]), length: reach, radius: neckThickness, material: "wood" }));
  addSite("body", AutoMovieArchetypeContact.pad({ frame: AutoMovieArchetypeLocalFrame.facing([AutoMovieArchetypeMeasure.product([0.5, bridgeX]), underside(AutoMovieArchetypeMeasure.difference(reach, AutoMovieArchetypeMeasure.product([0.5, bridgeX]))), 0], [0, 1, 0], [1, 0, 0]), width: AutoMovieArchetypeMeasure.product([-1, bridgeX]), depth: saddle, material: "steel" }));

  for (const [index, { id, across: share, side: own, post: place }] of STRINGS.entries()) {
    const r = nuts(AutoMovieArchetypeMeasure.product([0.5, b.strings.gauges[index]!]));
    const side = own === high ? 1 : -1;
    const beyond = AutoMovieArchetypeMeasure.product([b.pegs.along[place]!, head]);
    const px = AutoMovieArchetypeMeasure.sum([reach, beyond]);
    const postZ = AutoMovieArchetypeMeasure.product([side, b.pegs.across, headWidth]);
    const gearY = AutoMovieArchetypeMeasure.difference(headFace(beyond), AutoMovieArchetypeMeasure.sum([thick, nuts(b.postRadius)]));
    const atNut: Point = [reach, AutoMovieArchetypeMeasure.sum([face, low, r]), AutoMovieArchetypeMeasure.product([share, high, span])];
    const atSaddle: Point = [bridgeX, AutoMovieArchetypeMeasure.sum([face, tall, r]), AutoMovieArchetypeMeasure.product([share, high, saddle])];
    const peg = `${id}Peg`;
    const edgeZ = AutoMovieArchetypeMeasure.product([0.5, side, headWidth]);
    addStrut("body", bodyPorts, id, r, atSaddle, atNut, STEEL, 7850);
    addStrut("body", bodyPorts, `${id}Tail`, r, [AutoMovieArchetypeMeasure.difference(bridgeX, broad(b.stringTail[0])), AutoMovieArchetypeMeasure.sum([bodyDepth, AutoMovieArchetypeMeasure.product([b.stringTail[1], bridgeHigh])]), atSaddle[2]], atSaddle, STEEL, 7850);
    addStrut("body", bodyPorts, `${id}End`, r, atNut, [px, AutoMovieArchetypeMeasure.sum([headFace(beyond), nuts(b.postRise[0])]), AutoMovieArchetypeMeasure.difference(postZ, nuts(AutoMovieArchetypeMeasure.product([side, b.postRadius])))], STEEL, 7850);
    addStrut("body", bodyPorts, `${id}Post`, nuts(b.postRadius), [px, gearY, postZ], [px, AutoMovieArchetypeMeasure.sum([headFace(beyond), nuts(b.postRise[1])]), postZ], STEEL, 7850);
    add("body", bodyPorts, `${id}Gear`, STEEL, { type: "box", width: nuts(b.gear[0]), height: nuts(b.gear[1]), depth: nuts(b.gear[2]) }, AutoMovieArchetypeLocalFrame.quaternion([px, gearY, postZ], [0, 0, 0, 1]), 7850);

    const pegFrame = AutoMovieArchetypeLocalFrame.facing([px, gearY, postZ], [0, 0, side], [1, 0, 0]);
    bodyPorts[`joint:${peg}`] = AutoMovieArchetypeLocalFrame.port(pegFrame, "support");
    const pegPorts: Record<string, IAutoMoviePartPort> = { root: AutoMovieArchetypeLocalFrame.port(pegFrame, "base") };
    addStrut(peg, pegPorts, peg, nuts(b.pegRadius), [px, gearY, postZ], [px, gearY, AutoMovieArchetypeMeasure.sum([edgeZ, nuts(AutoMovieArchetypeMeasure.product([side, b.pegReach[0]]))])], STEEL, 7850);
    add(peg, pegPorts, `${id}PegHead`, STEEL, { type: "box", width: nuts(b.pegHead[0]), height: nuts(b.pegHead[1]), depth: nuts(b.pegHead[2]) }, AutoMovieArchetypeLocalFrame.quaternion([px, gearY, AutoMovieArchetypeMeasure.sum([edgeZ, nuts(AutoMovieArchetypeMeasure.product([side, b.pegReach[1]]))])], [0, 0, 0, 1]), 7850);
    uses[peg] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(pegPorts, {}));
    joins[peg] = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", `joint:${peg}`), AutoMovieArchetypePart.ref(peg, "root"), "endless");
    controls[peg] = { joint: peg };

    const sMid: Point = [
      AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([atSaddle[0], atNut[0]])]),
      AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([atSaddle[1], atNut[1]])]),
      AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([atSaddle[2], atNut[2]])]),
    ];
    addSite(id, AutoMovieArchetypeContact.grip({ frame: AutoMovieArchetypeLocalFrame.facing(sMid, [0, 1, 0], [1, 0, 0]), length: scale, radius: r, material: "steel" }));
  }

  const sounding = stringLeft(AutoMovieArchetypeMeasure.quantity("{fret}"));
  const previous = stringLeft(AutoMovieArchetypeMeasure.quantity("{fret.previous}"));
  const fingerX = AutoMovieArchetypeMeasure.sum([bridgeX, AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([previous, sounding]), scale])]);
  const below = AutoMovieArchetypeMeasure.difference(reach, fingerX);
  const across = AutoMovieArchetypeMeasure.sum([span, AutoMovieArchetypeMeasure.product([AutoMovieArchetypeMeasure.ratio(AutoMovieArchetypeMeasure.difference(saddle, span), scale), below])]);
  const fretSite: Site = AutoMovieArchetypeContact.grip({ frame: AutoMovieArchetypeLocalFrame.facing([fingerX, AutoMovieArchetypeMeasure.sum([face, fretR]), 0], [0, 1, 0], [0, 0, 1]), length: across, radius: fretR, material: "steel" });
  const fretChildSites: Record<string, Site> = { "fret{fret}": fretSite };
  const fretChildPorts: Record<string, IAutoMoviePartPort> = {
    "piece:fretWire{fret}": AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([AutoMovieArchetypeMeasure.sum([bridgeX, AutoMovieArchetypeMeasure.product([sounding, scale])]), face, 0], [0, 0, 1], [0, 1, 0]), "support"),
    "fret{fret}": AutoMovieArchetypeLocalFrame.port(fretSite.frame, "support"),
  };
  const fretExport: Record<string, IAutoMoviePartRef> = { "fret{fret}": AutoMovieArchetypePart.ref("body", "fret{fret}") };
  for (const { id, across: share } of STRINGS) {
    const k = `${id}Fret{fret}`;
    const s: Site = AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.facing([fingerX, underside(below), AutoMovieArchetypeMeasure.product([share, high, across])], [0, 1, 0], [0, 0, 1]), material: "steel" });
    fretChildSites[k] = s;
    fretChildPorts[k] = AutoMovieArchetypeLocalFrame.port(s.frame, "support");
    fretExport[k] = AutoMovieArchetypePart.ref("body", k);
  }

  uses.body = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(bodyPorts, bodySites));

  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses,
    joins,
    ports,
    sites,
    controls,
    groups: [
      {
        index: "fret",
        first: 1,
        count: { name: "frets", value: b.frets, least: 0, most: 0xffff_ffff, reason: "Each fret supplies a wire and its contacts." },
        each: {
          uses: {
            "fretWire{fret}": AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
              element: { ...STEEL, shape: { type: "tube", stations: [{ y: AutoMovieArchetypeMeasure.product([-0.5, nut]), outer: fretR, inner: 0 }, { y: AutoMovieArchetypeMeasure.product([0.5, nut]), outer: fretR, inner: 0 }] }, weight: w(7850) },
              ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
            })),
          },
          childPorts: { body: fretChildPorts },
          childSites: { body: fretChildSites },
          joins: {
            "fretWire{fret}": AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "piece:fretWire{fret}"), AutoMovieArchetypePart.ref("fretWire{fret}", "origin")),
          },
          ports: fretExport,
          sites: fretExport,
        },
      },
    ],
    ...(kg === undefined ? {} : { totalKg: kg }),
  });
}
