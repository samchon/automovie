import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelOutlinePoint,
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
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import { AutoMovieArchetypeFinish } from "../../../primitives/shapes/AutoMovieArchetypeFinish";
import type { AutoMovieArchetypeViolin } from "../../../templates/music/AutoMovieArchetypeViolin";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Point = readonly [Measure, Measure, Measure];
type Site = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>;

const IDENTITY_FRAME = AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], [0, 0, 0, 1]);
const MAPLE = AutoMovieArchetypeMatter.weighed("maple");
const SPRUCE = AutoMovieArchetypeMatter.weighed("spruce");
const EBONY = AutoMovieArchetypeMatter.weighed("ebony");
const STEEL = AutoMovieArchetypeMatter.weighed("steel");

const SIZES: Readonly<Record<AutoMovieArchetypeViolin.Size, Readonly<Record<Exclude<AutoMovieArchetypeViolin.Dimension, "mass">, number>>>> = {
  "1/4": { bodyLength: 0.285, upperBout: 0.133, waist: 0.091, lowerBout: 0.163, rib: 0.026, neck: 0.106, neckThickness: 0.0155, fingerboard: 0.02, nutSpacing: 0.013, bridgeSpacing: 0.026, bridgeHeight: 0.03, scale: 0.267 },
  "1/2": { bodyLength: 0.32, upperBout: 0.145, waist: 0.097, lowerBout: 0.182, rib: 0.028, neck: 0.114, neckThickness: 0.0165, fingerboard: 0.021, nutSpacing: 0.0135, bridgeSpacing: 0.028, bridgeHeight: 0.03, scale: 0.287 },
  "3/4": { bodyLength: 0.335, upperBout: 0.156, waist: 0.105, lowerBout: 0.195, rib: 0.029, neck: 0.122, neckThickness: 0.0175, fingerboard: 0.022, nutSpacing: 0.015, bridgeSpacing: 0.031, bridgeHeight: 0.032, scale: 0.307 },
  "7/8": { bodyLength: 0.345, upperBout: 0.162, waist: 0.109, lowerBout: 0.2, rib: 0.0295, neck: 0.126, neckThickness: 0.0185, fingerboard: 0.0235, nutSpacing: 0.0165, bridgeSpacing: 0.033, bridgeHeight: 0.032, scale: 0.317 },
  "4/4": { bodyLength: 0.355, upperBout: 0.168, waist: 0.116, lowerBout: 0.206, rib: 0.03, neck: 0.138, neckThickness: 0.0195, fingerboard: 0.0245, nutSpacing: 0.0165, bridgeSpacing: 0.034, bridgeHeight: 0.033, scale: 0.327 },
};

/** A violin lying on its back with neck along `+X` and `string1` on `+Z` (or `-Z` if left-handed). */
export function declareViolinPart(params: AutoMovieArchetypeViolin.IPartParams = {}): IAutoMoviePartAssembly {
  const sold: AutoMovieArchetypeViolin.Size = params.size ?? "4/4";
  const ref = SIZES[sold];
  const high = params.handed === "left" ? -1 : 1;
  const b = {
    stops: params.build?.stops ?? 24,
    plate: params.build?.plate ?? 0.105,
    ribs: params.build?.ribs ?? ([0.97, 0.94] as const),
    outline: {
      lower: params.build?.outline?.lower ?? 0.24,
      upper: params.build?.outline?.upper ?? 0.21,
      waist: params.build?.outline?.waist ?? ([
        { wide: 0.55, up: 0.46 },
        { wide: 0.5, up: 0.53 },
        { wide: 0.54, up: 0.61 },
      ] as const),
      lowerEnd: params.build?.outline?.lowerEnd ?? 45,
      upperEnd: params.build?.outline?.upperEnd ?? 35,
    },
    soundHole: {
      across: params.build?.soundHole?.across ?? 0.32,
      width: params.build?.soundHole?.width ?? 0.04,
      length: params.build?.soundHole?.length ?? 0.21,
    },
    soundHoleCorner: params.build?.soundHoleCorner ?? 0.45,
    pegboxLean: params.build?.pegboxLean ?? 0.2,
    string: params.build?.string ?? 0.07,
    neck: params.build?.neck ?? { board: 0.29, flare: 1.755, length: 0.826, projection: 0.818 },
    pegs: params.build?.pegs ?? { along: [0.27, 0.8, 0.48, 0.07] as const },
    endButton: params.build?.endButton ?? ([0.2, 0.03, 0.02] as const),
  };
  const bodyLength: Measure = params.bodyLength ?? ref.bodyLength;
  const upperBout: Measure = params.upperBout ?? ref.upperBout;
  const waist: Measure = params.waist ?? ref.waist;
  const lowerBout: Measure = params.lowerBout ?? ref.lowerBout;
  const scale: Measure = params.scale ?? ref.scale;
  const neck: Measure = params.neck ?? ref.neck;
  const neckThickness: Measure = params.neckThickness ?? ref.neckThickness;
  const fingerboard: Measure = params.fingerboard ?? ref.fingerboard;
  const nutSpacing: Measure = params.nutSpacing ?? ref.nutSpacing;
  const bridgeSpacing: Measure = params.bridgeSpacing ?? ref.bridgeSpacing;
  const bridgeHeight: Measure = params.bridgeHeight ?? ref.bridgeHeight;
  const rib: Measure = params.rib ?? ref.rib;
  const scroll: Measure = params.scroll ?? 0.09;
  const kg: number | undefined = params.kg ?? (sold === "4/4" && Object.keys(params).length === 0 ? 0.45 : undefined);
  const w = (d: number) => (kg === undefined ? { type: "density" as const, kgPerM3: d } : { type: "allocated" as const, density: d });

  const scaleMeasure = (k: number, m: Measure): Measure =>
    typeof m === "number" ? k * m : AutoMovieArchetypeMeasure.product([k, m]);
  const plateShare = b.plate;
  const ribShare = 1 - 2 * plateShare;
  const depth = scaleMeasure(1 / ribShare, rib);
  const plate = scaleMeasure(plateShare / ribShare, rib);
  const middle = scaleMeasure(0.5, depth);
  const pegboxLen = AutoMovieArchetypeMeasure.difference(scroll, fingerboard);
  const bridgeX = AutoMovieArchetypeMeasure.difference(neck, scale);
  const boardLen = AutoMovieArchetypeMeasure.product([b.neck.length, scale]);
  const strR = scaleMeasure(b.string / 6, bridgeSpacing);
  const bowX = AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([bridgeX, AutoMovieArchetypeMeasure.difference(neck, boardLen)])]);
  const bodyTop = depth;

  const bowedRing = (grow: number): readonly IAutoMovieModelDeclaration.IBind<IAutoMovieModelOutlinePoint, string>[] => {
    const upAt = (share: Measure): Measure =>
      AutoMovieArchetypeMeasure.product([
        AutoMovieArchetypeMeasure.sum([0.5, AutoMovieArchetypeMeasure.product([grow, AutoMovieArchetypeMeasure.difference(share, 0.5)])]),
        bodyLength,
      ]);
    const bout = (
      boutWidth: Measure,
      middleShare: Measure,
      halfShare: number,
      from: number,
      to: number,
    ): IAutoMovieModelDeclaration.IBind<IAutoMovieModelOutlinePoint, string> => ({
      center: { x: 0, y: upAt(middleShare) },
      radii: { x: AutoMovieArchetypeMeasure.product([0.5, grow, boutWidth]), y: AutoMovieArchetypeMeasure.product([halfShare, grow, bodyLength]) },
      from,
      to,
    });
    const waistPoints = (side: 1 | -1): IAutoMovieModelDeclaration.IBind<IAutoMovieModelOutlinePoint, string>[] =>
      b.outline.waist.map((pt) => ({
        x: AutoMovieArchetypeMeasure.product([side, grow, pt.wide, waist]),
        y: upAt(pt.up),
      }));
    return [
      bout(lowerBout, b.outline.lower, b.outline.lower, -180 - b.outline.lowerEnd, b.outline.lowerEnd),
      ...waistPoints(1),
      bout(upperBout, AutoMovieArchetypeMeasure.difference(1, b.outline.upper), b.outline.upper, -b.outline.upperEnd, 180 + b.outline.upperEnd),
      ...waistPoints(-1).reverse(),
    ];
  };
  const opening = (side: 1 | -1): readonly IAutoMovieModelDeclaration.IBind<IAutoMovieModelOutlinePoint, string>[] => {
    const wHole = scaleMeasure(b.soundHole.width, waist);
    const hHole = scaleMeasure(b.soundHole.length, bodyLength);
    const corner = AutoMovieArchetypeMeasure.product([b.soundHoleCorner, b.soundHole.width, waist]);
    const dx = AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.product([0.5, wHole]), corner);
    const dy = AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.product([0.5, hHole]), corner);
    const cx = AutoMovieArchetypeMeasure.product([side, b.soundHole.across, waist]);
    const cy = AutoMovieArchetypeMeasure.sum([bodyLength, bridgeX]);
    const arc = (right: 1 | -1, upDir: 1 | -1, from: number): IAutoMovieModelDeclaration.IBind<IAutoMovieModelOutlinePoint, string> => ({
      center: {
        x: AutoMovieArchetypeMeasure.sum([cx, AutoMovieArchetypeMeasure.product([right, dx])]),
        y: AutoMovieArchetypeMeasure.sum([cy, AutoMovieArchetypeMeasure.product([upDir, dy])]),
      },
      radii: { x: corner, y: corner },
      from,
      to: from + 90,
    });
    return [arc(1, 1, 0), arc(-1, 1, 90), arc(-1, -1, 180), arc(1, -1, 270)];
  };

  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {};
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};
  const bodyPorts: Record<string, IAutoMoviePartPort> = { base: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") };
  const bodySites: Record<string, Site> = {};
  const ports: Record<string, IAutoMoviePartRef> = { base: AutoMovieArchetypePart.ref("frame", "base") };
  const sites: Record<string, IAutoMoviePartRef> = {};

  const FINISH = AutoMovieArchetypeFinish.eased({ edge: 0.00005 });
  const add = (owner: string, mp: Record<string, IAutoMoviePartPort>, key: string, matter: ReturnType<typeof AutoMovieArchetypeMatter.weighed>, shape: IAutoMoviePartLeaf["element"]["shape"], frame: ReturnType<typeof AutoMovieArchetypeLocalFrame.quaternion> | ReturnType<typeof AutoMovieArchetypeLocalFrame.facing>, d: number, drawing?: IAutoMoviePartLeaf["drawing"]): void => {
    uses[key] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: { ...matter, shape, weight: w(d) },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
      ...(drawing === undefined ? {} : { drawing }),
    }));
    mp[`piece:${key}`] = AutoMovieArchetypeLocalFrame.port(frame, "support");
    joins[`mount:${key}`] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(owner, `piece:${key}`), AutoMovieArchetypePart.ref(key, "origin"));
  };
  const addStrut = (owner: string, mp: Record<string, IAutoMoviePartPort>, key: string, r: Measure, from: Point, to: Point, matter: ReturnType<typeof AutoMovieArchetypeMatter.weighed>, d: number): void => {
    add(owner, mp, key, matter, { type: "strut", from: { part: null, offset: { x: from[0], y: from[1], z: from[2] } }, to: { part: null, offset: { x: to[0], y: to[1], z: to[2] } }, wall: { from: { outer: r, inner: 0 }, to: { outer: r, inner: 0 } } }, IDENTITY_FRAME, d);
  };
  const addSite = (key: string, site: Site): void => {
    bodyPorts[key] = AutoMovieArchetypeLocalFrame.port(site.frame, "support");
    bodySites[key] = site;
    ports[key] = AutoMovieArchetypePart.ref("frame", key);
    sites[key] = AutoMovieArchetypePart.ref("frame", key);
  };

  const boardT = AutoMovieArchetypeMeasure.product([b.neck.board, fingerboard]);
  const negBody = AutoMovieArchetypeMeasure.product([-1, bodyLength]);
  const backY = scaleMeasure(0.5, plate);
  const bellyY = AutoMovieArchetypeMeasure.difference(bodyTop, scaleMeasure(0.5, plate));
  const nutLen: Measure = AutoMovieArchetypeMeasure.product([0.15, fingerboard]);
  const nutGapRaw: Measure = AutoMovieArchetypeMeasure.difference(bridgeSpacing, nutSpacing);
  const nutGap: Measure = AutoMovieArchetypeMeasure.greatest([nutGapRaw, AutoMovieArchetypeMeasure.product([-1, nutGapRaw])]);
  const nutLateral: Measure = AutoMovieArchetypeMeasure.product([0.5, nutGap]);
  const nutRise: Measure = AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.product([0.95, bridgeHeight]), boardT);
  const nutRatio = (lateral: Measure, rise: Measure): Measure => {
    const square: Measure = AutoMovieArchetypeMeasure.sum([
      AutoMovieArchetypeMeasure.product([rise, rise]),
      AutoMovieArchetypeMeasure.product([lateral, lateral]),
    ]);
    const positive: Measure = AutoMovieArchetypeMeasure.gt(square, 0);
    const safeSquare: Measure = AutoMovieArchetypeMeasure.sum([
      AutoMovieArchetypeMeasure.product([positive, square]),
      AutoMovieArchetypeMeasure.product([AutoMovieArchetypeMeasure.difference(1, positive), 1e-24]),
    ]);
    const span: Measure = AutoMovieArchetypeMeasure.sqrt(safeSquare);
    return AutoMovieArchetypeMeasure.sum([
      AutoMovieArchetypeMeasure.product([positive, AutoMovieArchetypeMeasure.ratio(lateral, span)]),
      AutoMovieArchetypeMeasure.difference(1, positive),
    ]);
  };
  const nutOuter: Measure = nutRatio(nutLateral, nutRise);
  const nutContact: Measure = AutoMovieArchetypeMeasure.product([
    strR,
    AutoMovieArchetypeMeasure.difference(1, nutOuter),
  ]);
  const nutDepth: Measure = AutoMovieArchetypeMeasure.sum([boardT, AutoMovieArchetypeMeasure.product([0.05, bridgeHeight]), nutContact]);
  const scrollR: Measure = AutoMovieArchetypeMeasure.product([0.5, fingerboard]);
  const scrollX: Measure = AutoMovieArchetypeMeasure.sum([neck, pegboxLen, AutoMovieArchetypeMeasure.product([0.35, fingerboard])]);
  add("frame", bodyPorts, "body", MAPLE, { type: "extrusion", outer: bowedRing(b.ribs[0]), holes: [bowedRing(b.ribs[1])], depth: rib }, AutoMovieArchetypeLocalFrame.facing([negBody, middle, 0], [1, 0, 0], [0, 0, 1]), 700, FINISH);
  add("frame", bodyPorts, "back", MAPLE, { type: "extrusion", outer: bowedRing(1), holes: [], depth: plate }, AutoMovieArchetypeLocalFrame.facing([negBody, backY, 0], [1, 0, 0], [0, 0, 1]), 700, FINISH);
  add("frame", bodyPorts, "belly", SPRUCE, { type: "extrusion", outer: bowedRing(1), holes: [opening(1), opening(-1)], depth: plate }, AutoMovieArchetypeLocalFrame.facing([negBody, bellyY, 0], [1, 0, 0], [0, 0, 1]), 450, FINISH);
  add("frame", bodyPorts, "neck", MAPLE, { type: "box", width: neck, height: AutoMovieArchetypeMeasure.difference(neckThickness, boardT), depth: fingerboard }, AutoMovieArchetypeLocalFrame.quaternion([AutoMovieArchetypeMeasure.product([0.5, neck]), middle, 0], [0, 0, 0, 1]), 700, FINISH);
  add("frame", bodyPorts, "fingerboard", EBONY, { type: "box", width: boardLen, height: boardT, depth: fingerboard }, AutoMovieArchetypeLocalFrame.quaternion([AutoMovieArchetypeMeasure.difference(neck, AutoMovieArchetypeMeasure.product([0.5, boardLen])), AutoMovieArchetypeMeasure.sum([bodyTop, AutoMovieArchetypeMeasure.product([0.5, boardT])]), 0], [0, 0, 0, 1]), 1100, FINISH);
  add("frame", bodyPorts, "nut", EBONY, { type: "box", width: nutLen, height: nutDepth, depth: fingerboard }, AutoMovieArchetypeLocalFrame.quaternion([AutoMovieArchetypeMeasure.sum([neck, AutoMovieArchetypeMeasure.product([0.5, nutLen])]), AutoMovieArchetypeMeasure.sum([bodyTop, AutoMovieArchetypeMeasure.product([0.5, nutDepth])]), 0], [0, 0, 0, 1]), 1100);
  add("frame", bodyPorts, "bridge", MAPLE, { type: "box", width: AutoMovieArchetypeMeasure.product([0.136, bridgeHeight]), height: bridgeHeight, depth: bridgeSpacing }, AutoMovieArchetypeLocalFrame.quaternion([bridgeX, AutoMovieArchetypeMeasure.sum([bodyTop, AutoMovieArchetypeMeasure.product([0.5, bridgeHeight])]), 0], [0, 0, 0, 1]), 700, FINISH);
  add("frame", bodyPorts, "pegbox", MAPLE, { type: "box", width: pegboxLen, height: fingerboard, depth: fingerboard }, AutoMovieArchetypeLocalFrame.quaternion([AutoMovieArchetypeMeasure.sum([neck, AutoMovieArchetypeMeasure.product([0.5, pegboxLen])]), AutoMovieArchetypeMeasure.difference(middle, AutoMovieArchetypeMeasure.product([0.5, b.pegboxLean, pegboxLen])), 0], [0, 0, 0, 1]), 700, FINISH);
  add("frame", bodyPorts, "scroll", MAPLE, { type: "box", width: AutoMovieArchetypeMeasure.product([2, scrollR]), height: AutoMovieArchetypeMeasure.product([2, scrollR]), depth: AutoMovieArchetypeMeasure.product([1.4, scrollR]) }, AutoMovieArchetypeLocalFrame.quaternion([scrollX, middle, 0], [0, 0, 0, 1]), 700, FINISH);
  add("frame", bodyPorts, "scrollEyes", EBONY, { type: "box", width: AutoMovieArchetypeMeasure.product([0.44, scrollR]), height: AutoMovieArchetypeMeasure.product([0.44, scrollR]), depth: fingerboard }, AutoMovieArchetypeLocalFrame.quaternion([scrollX, middle, 0], [0, 0, 0, 1]), 1100);
  const spacing: Measure = AutoMovieArchetypeMeasure.ratio(bridgeSpacing, 3);
  const tailLow: Measure = AutoMovieArchetypeMeasure.sum([negBody, AutoMovieArchetypeMeasure.product([0.05, bodyLength])]);
  const tailHigh: Measure = AutoMovieArchetypeMeasure.sum([negBody, AutoMovieArchetypeMeasure.product([0.3, bodyLength])]);
  const tailYLow: Measure = AutoMovieArchetypeMeasure.sum([bodyTop, AutoMovieArchetypeMeasure.product([0.15, bridgeHeight])]);
  const tailYHigh: Measure = AutoMovieArchetypeMeasure.sum([bodyTop, AutoMovieArchetypeMeasure.product([0.42, bridgeHeight])]);
  add("frame", bodyPorts, "tailpiece", MAPLE, {
    type: "box",
    width: AutoMovieArchetypeMeasure.difference(tailHigh, tailLow),
    height: AutoMovieArchetypeMeasure.difference(tailYHigh, tailYLow),
    depth: AutoMovieArchetypeMeasure.product([2.2, spacing]),
  }, AutoMovieArchetypeLocalFrame.quaternion([
    AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([tailLow, tailHigh])]),
    AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([tailYLow, tailYHigh])]),
    0,
  ], [0, 0, 0, 1]), 685, FINISH);
  addStrut("frame", bodyPorts, "endButton", AutoMovieArchetypeMeasure.product([b.endButton[0], bridgeSpacing]), [AutoMovieArchetypeMeasure.product([-1, AutoMovieArchetypeMeasure.sum([1, b.endButton[1]]), bodyLength]), middle, 0], [AutoMovieArchetypeMeasure.product([AutoMovieArchetypeMeasure.difference(b.endButton[2], 1), bodyLength]), middle, 0], EBONY, 1100);

  addSite("neck", AutoMovieArchetypeContact.grip({ frame: AutoMovieArchetypeLocalFrame.facing([AutoMovieArchetypeMeasure.product([0.5, neck]), AutoMovieArchetypeMeasure.sum([bodyTop, AutoMovieArchetypeMeasure.product([0.5, boardT])]), 0], [0, 1, 0], [1, 0, 0]), length: neck, radius: AutoMovieArchetypeMeasure.product([0.5, neckThickness]), material: "wood" }));

  const shares = [0.5, 1 / 6, -1 / 6, -0.5] as const;
  for (let i = 0; i < 4; i++) {
    const id = `string${i + 1}`;
    const sh = shares[i]!;
    const side = i < 2 ? 1 : -1;
    const stringLateral: Measure = AutoMovieArchetypeMeasure.product([sh < 0 ? -sh : sh, nutGap]);
    const drop0: Measure = AutoMovieArchetypeMeasure.product([strR, AutoMovieArchetypeMeasure.difference(nutOuter, nutRatio(stringLateral, nutRise))]);
    const drop1: Measure = AutoMovieArchetypeMeasure.product([strR, AutoMovieArchetypeMeasure.difference(nutOuter, nutRatio(stringLateral, AutoMovieArchetypeMeasure.sum([nutRise, drop0])))]);
    const drop: Measure = AutoMovieArchetypeMeasure.product([strR, AutoMovieArchetypeMeasure.difference(nutOuter, nutRatio(stringLateral, AutoMovieArchetypeMeasure.sum([nutRise, drop1])))]);
    const atNut: Point = [neck, AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.sum([bodyTop, boardT, AutoMovieArchetypeMeasure.product([0.05, bridgeHeight]), strR]), drop), AutoMovieArchetypeMeasure.product([sh, high, nutSpacing])];
    const atBridge: Point = [bridgeX, AutoMovieArchetypeMeasure.sum([bodyTop, bridgeHeight, strR]), AutoMovieArchetypeMeasure.product([sh, high, bridgeSpacing])];
    addStrut("frame", bodyPorts, id, strR, atBridge, atNut, STEEL, 7850);
    const mid: Point = [
      AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([atBridge[0], atNut[0]])]),
      AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([atBridge[1], atNut[1]])]),
      AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([atBridge[2], atNut[2]])]),
    ];
    const wayX: Measure = AutoMovieArchetypeMeasure.difference(atNut[0], atBridge[0]);
    const wayY: Measure = AutoMovieArchetypeMeasure.difference(atNut[1], atBridge[1]);
    const wayZ: Measure = AutoMovieArchetypeMeasure.difference(atNut[2], atBridge[2]);
    const wayLen: Measure = AutoMovieArchetypeMeasure.sqrt(AutoMovieArchetypeMeasure.sum([
      AutoMovieArchetypeMeasure.product([wayX, wayX]),
      AutoMovieArchetypeMeasure.product([wayY, wayY]),
      AutoMovieArchetypeMeasure.product([wayZ, wayZ]),
    ]));
    const along: Point = [
      AutoMovieArchetypeMeasure.ratio(wayX, wayLen),
      AutoMovieArchetypeMeasure.ratio(wayY, wayLen),
      AutoMovieArchetypeMeasure.ratio(wayZ, wayLen),
    ];
    const out: Point = [
      AutoMovieArchetypeMeasure.ratio(AutoMovieArchetypeMeasure.product([-1, wayY]), wayLen),
      AutoMovieArchetypeMeasure.ratio(wayX, wayLen),
      0,
    ];
    addSite(id, AutoMovieArchetypeContact.grip({ frame: AutoMovieArchetypeLocalFrame.facing(mid, out, along), length: wayLen, radius: strR, material: "steel" }));
    const fBow: Measure = AutoMovieArchetypeMeasure.ratio(AutoMovieArchetypeMeasure.difference(bowX, atBridge[0]), wayX);
    const atBow: Point = [
      AutoMovieArchetypeMeasure.sum([atBridge[0], AutoMovieArchetypeMeasure.product([fBow, wayX])]),
      AutoMovieArchetypeMeasure.sum([atBridge[1], AutoMovieArchetypeMeasure.product([fBow, wayY])]),
      AutoMovieArchetypeMeasure.sum([atBridge[2], AutoMovieArchetypeMeasure.product([fBow, wayZ])]),
    ];
    addSite(`${id}Bow`, AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.facing(atBow, out, along), material: "steel" }));
    for (let s = 1; s <= b.stops; s++) {
      const f = AutoMovieArchetypeMeasure.power(2, AutoMovieArchetypeMeasure.ratio(-s, 12));
      const at: Point = [
        AutoMovieArchetypeMeasure.sum([atBridge[0], AutoMovieArchetypeMeasure.product([f, wayX])]),
        AutoMovieArchetypeMeasure.sum([atBridge[1], AutoMovieArchetypeMeasure.product([f, wayY])]),
        AutoMovieArchetypeMeasure.sum([atBridge[2], AutoMovieArchetypeMeasure.product([f, wayZ])]),
      ];
      addSite(`${id}Stop${s}`, AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.facing(at, out, along), material: "steel" }));
    }
    const peg = `${id}Peg`;
    const px = AutoMovieArchetypeMeasure.sum([neck, AutoMovieArchetypeMeasure.product([b.pegs.along[i]!, pegboxLen])]);
    const pf = AutoMovieArchetypeLocalFrame.facing([px, middle, 0], [0, 0, side * high], [1, 0, 0]);
    bodyPorts[`joint:${peg}`] = AutoMovieArchetypeLocalFrame.port(pf, "support");
    const pegPorts: Record<string, IAutoMoviePartPort> = { root: AutoMovieArchetypeLocalFrame.port(pf, "base") };
    addStrut(peg, pegPorts, `${peg}Stick`, AutoMovieArchetypeMeasure.product([0.08, fingerboard]), [px, middle, AutoMovieArchetypeMeasure.product([-0.6, side, high, fingerboard])], [px, middle, AutoMovieArchetypeMeasure.product([1.2, side, high, fingerboard])], EBONY, 1100);
    uses[peg] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(pegPorts, {}));
    joins[peg] = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("frame", `joint:${peg}`), AutoMovieArchetypePart.ref(peg, "root"), "endless");
    controls[peg] = { joint: peg };
  }

  uses.frame = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(bodyPorts, bodySites));
  const violinFixed: Partial<Record<AutoMovieArchetypeViolin.Dimension, number>> = {};
  for (const [key, value] of Object.entries({ bodyLength, upperBout, waist, lowerBout, scale, neck, neckThickness, fingerboard, nutSpacing, bridgeSpacing, bridgeHeight, rib, mass: kg })) {
    if (typeof value === "number") violinFixed[key as AutoMovieArchetypeViolin.Dimension] = value;
  }
  const violinUnits: Record<AutoMovieArchetypeViolin.Dimension, "m" | "kg"> = {
    bodyLength: "m", bridgeHeight: "m", bridgeSpacing: "m", fingerboard: "m", lowerBout: "m",
    mass: "kg", neck: "m", neckThickness: "m", nutSpacing: "m", rib: "m", scale: "m", upperBout: "m", waist: "m",
  };
  return AutoMovieArchetypePart.assemble({
    draw: AutoMovieArchetypeDraw.draw<AutoMovieArchetypeViolin.Dimension>({
      family: "violin",
      units: violinUnits,
      fixed: violinFixed,
    }),
    base: "frame",
    uses,
    joins,
    ports,
    sites,
    controls,
    ...(kg === undefined ? {} : { totalKg: kg }),
  });
}
