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
import { AutoMovieArchetypeCoupling } from "../../../primitives/physics/AutoMovieArchetypeCoupling";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import { AutoMovieArchetypeFinish } from "../../../primitives/shapes/AutoMovieArchetypeFinish";
import type { AutoMovieArchetypeCello } from "../../../templates/music/AutoMovieArchetypeCello";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Point = readonly [Measure, Measure, Measure];
type Site = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>;

const IDENTITY_FRAME = AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], [0, 0, 0, 1]);
const MAPLE = AutoMovieArchetypeMatter.weighed("maple");
const SPRUCE = AutoMovieArchetypeMatter.weighed("spruce");
const EBONY = AutoMovieArchetypeMatter.weighed("ebony");
const STEEL = AutoMovieArchetypeMatter.weighed("steel");
const WOOD = AutoMovieArchetypeMatter.weighed("wood");
const FABRIC = AutoMovieArchetypeMatter.weighed("fabric");

const CELLO_KIND_KEYS: Readonly<Record<AutoMovieArchetypeCello.Kind, readonly Exclude<AutoMovieArchetypeCello.Dimension, "mass">[]>> = {
  cello: ["bodyLength", "lowerBout", "waist", "upperBout", "bodyDepth", "bodyStop", "neckLength", "neckWidth", "endpinLength", "boardLength", "projection", "bridgeHeight", "stringSpacing"],
  bow: ["length", "stickDiameter", "hairDrop", "frogLength"],
};

function withCelloKindCheck(
  params: AutoMovieArchetypeCello.IPartParams,
  assembly: IAutoMoviePartAssembly,
): IAutoMoviePartAssembly {
  const own = new Set<string>(CELLO_KIND_KEYS[params.kind]);
  const foreign: Record<string, number> = {};
  for (const [key, value] of Object.entries(params)) {
    if (typeof value === "number" && key !== "kg" && !own.has(key) && (CELLO_KIND_KEYS.cello.includes(key as never) || CELLO_KIND_KEYS.bow.includes(key as never))) {
      foreign[key] = value;
    }
  }
  if (Object.keys(foreign).length === 0) return assembly;
  const units = Object.fromEntries([...CELLO_KIND_KEYS.cello, ...CELLO_KIND_KEYS.bow].map((k) => [k, "m" as const]));
  const options = Object.fromEntries(
    (["cello", "bow"] as const).map((kind) => [
      kind,
      {
        limits: Object.fromEntries(
          CELLO_KIND_KEYS[kind].map((dim) => [
            dim,
            AutoMovieArchetypeDraw.limitRange("m", 0, null, `A ${kind} has a ${dim}.`, { open: "minimum" /* absent dimensions stay optional */ }),
          ]),
        ),
      },
    ]),
  );
  const prev = assembly.draw;
  return {
    ...assembly,
    draw: AutoMovieArchetypeDraw.draw<string>({
      family: prev?.family ?? "cello",
      units: { ...units, ...prev?.units },
      fixed: { ...prev?.fixed, ...foreign },
      choices: { ...prev?.choices, kind: { value: params.kind, options } },
      ...(prev?.constraints === undefined ? {} : { constraints: prev.constraints }),
    }),
  };
}

/** Declare a seated cello standing on its endpin, or a cello bow lying along `X`. */
export function declareCelloPart(
  params: AutoMovieArchetypeCello.IPartParams = { kind: "cello" },
): IAutoMoviePartAssembly {
  const assembly = params.kind === "bow" ? declareCelloBow(params) : declareSeatedCello(params);
  return withCelloKindCheck(params, assembly);
}

const DEFAULT_OUTLINE: AutoMovieArchetypeCello.IOutline = {
  lower: 0.24,
  upper: 0.21,
  waist: [
    { wide: 0.55, up: 0.46 },
    { wide: 0.5, up: 0.53 },
    { wide: 0.54, up: 0.61 },
  ],
  lowerEnd: 45,
  upperEnd: 35,
};
const DEFAULT_SOUND_HOLE: AutoMovieArchetypeCello.ISoundHole = {
  across: 0.32,
  width: 0.04,
  length: 0.17,
};

function declareSeatedCello(params: AutoMovieArchetypeCello.ICelloPartParams): IAutoMoviePartAssembly {
  const bodyLength: Measure = params.bodyLength ?? 0.755;
  const lowerBout: Measure = params.lowerBout ?? 0.44;
  const waist: Measure = params.waist ?? 0.23;
  const upperBout: Measure = params.upperBout ?? 0.34;
  const bodyDepth: Measure = params.bodyDepth ?? 0.12;
  const bodyStop: Measure = params.bodyStop ?? 0.4;
  const neckLength: Measure = params.neckLength ?? 0.29;
  const neckWidth: Measure = params.neckWidth ?? 0.045;
  const pinLength: Measure = params.endpinLength ?? 0.3;
  const boardLength: Measure = params.boardLength ?? 0.58;
  const bridgeHeight: Measure = params.bridgeHeight ?? 0.09;
  const spacing: Measure = params.stringSpacing ?? 0.012;
  const ribs: readonly [number, number] = params.build?.ribs ?? [0.97, 0.94];
  const plateShare: number = params.build?.plate ?? 0.05;
  const outline: AutoMovieArchetypeCello.IOutline = {
    lower: params.build?.outline?.lower ?? DEFAULT_OUTLINE.lower,
    upper: params.build?.outline?.upper ?? DEFAULT_OUTLINE.upper,
    waist: params.build?.outline?.waist ?? DEFAULT_OUTLINE.waist,
    lowerEnd: params.build?.outline?.lowerEnd ?? DEFAULT_OUTLINE.lowerEnd,
    upperEnd: params.build?.outline?.upperEnd ?? DEFAULT_OUTLINE.upperEnd,
  };
  const soundHole: AutoMovieArchetypeCello.ISoundHole = {
    across: params.build?.soundHole?.across ?? DEFAULT_SOUND_HOLE.across,
    width: params.build?.soundHole?.width ?? DEFAULT_SOUND_HOLE.width,
    length: params.build?.soundHole?.length ?? DEFAULT_SOUND_HOLE.length,
  };
  const soundHoleCorner: number = params.build?.soundHoleCorner ?? 0.45;
  const kneeContact: number = params.build?.kneeContact ?? 0.15;
  const overridden: boolean = Object.entries(params).some(([key, value]) =>
    key !== "kind" && value !== undefined);
  const kg: number | undefined = params.kg ?? (overridden ? undefined : 4);
  const w = (d: number) => (kg === undefined ? { type: "density" as const, kgPerM3: d } : { type: "allocated" as const, density: d });
  const FINISH = AutoMovieArchetypeFinish.eased({ edge: 0.0005 });

  const sum = (...t: Measure[]): Measure => (t.length === 1 ? t[0]! : AutoMovieArchetypeMeasure.sum([t[0]!, t[1]!, ...t.slice(2)]));
  const sub = (a: Measure, c: Measure): Measure => AutoMovieArchetypeMeasure.difference(a, c);
  const mul = (...f: Measure[]): Measure => (f.length === 1 ? f[0]! : AutoMovieArchetypeMeasure.product([f[0]!, f[1]!, ...f.slice(2)]));
  const scale = (k: Measure, m: Measure): Measure => mul(k, m);
  const half = (v: Measure): Measure => mul(0.5, v);
  const up = (s: Measure): Measure => sum(pinLength, mul(s, bodyLength));

  const bodyTopY = sum(pinLength, bodyLength);
  const bellyZ = half(bodyDepth);
  const scaleDepth = (k: number, m: Measure): Measure =>
    typeof m === "number" ? k * m : mul(k, m);
  const plate = scaleDepth(plateShare, bodyDepth);
  const ribDepth = scaleDepth(1 - 2 * plateShare, bodyDepth);
  const backZ = scale(mul(0.5, sub(plateShare, 1)), bodyDepth);
  const bellyPlateZ = scale(mul(0.5, sub(1, plateShare)), bodyDepth);
  const boardT = mul(0.2, neckWidth);
  const neckD = mul(0.6, neckWidth);
  const strR = mul(0.08, spacing);
  const bridgeY = sub(bodyTopY, bodyStop);
  const nutY = sum(bodyTopY, neckLength);
  const bowY = mul(0.5, sum(bridgeY, sub(nutY, boardLength)));
  const screwR = mul(0.175, spacing);
  const screwEndX = mul(-2, spacing);
  const screwAtY = up(-0.015);
  const wing = mul(0.5, spacing);
  const screwTurn = 180;
  const drawMax = mul(0.9, pinLength);

  const bowedRing = (grow: number): readonly IAutoMovieModelDeclaration.IBind<IAutoMovieModelOutlinePoint, string>[] => {
    const upAt = (share: Measure): Measure => mul(sum(0.5, mul(grow, sub(share, 0.5))), bodyLength);
    const bout = (
      boutWidth: Measure,
      middle: Measure,
      halfShare: number,
      from: number,
      to: number,
    ): IAutoMovieModelDeclaration.IBind<IAutoMovieModelOutlinePoint, string> => ({
      center: { x: 0, y: upAt(middle) },
      radii: { x: mul(0.5, grow, boutWidth), y: mul(halfShare, grow, bodyLength) },
      from,
      to,
    });
    const waistPoints = (side: 1 | -1): IAutoMovieModelDeclaration.IBind<IAutoMovieModelOutlinePoint, string>[] =>
      outline.waist.map((pt) => ({
        x: mul(side, grow, pt.wide, waist),
        y: upAt(pt.up),
      }));
    const lowerEnd = outline.lowerEnd ?? 45;
    const upperEnd = outline.upperEnd ?? 35;
    return [
      bout(lowerBout, outline.lower, outline.lower, -180 - lowerEnd, lowerEnd),
      ...waistPoints(1),
      bout(upperBout, sub(1, outline.upper), outline.upper, -upperEnd, 180 + upperEnd),
      ...waistPoints(-1).reverse(),
    ];
  };
  const opening = (side: 1 | -1): readonly IAutoMovieModelDeclaration.IBind<IAutoMovieModelOutlinePoint, string>[] => {
    const wHole = mul(soundHole.width, waist);
    const hHole = mul(soundHole.length, bodyLength);
    const corner = mul(soundHoleCorner, soundHole.width, waist);
    const dx = sub(mul(0.5, wHole), corner);
    const dy = sub(mul(0.5, hHole), corner);
    const cx = mul(side, soundHole.across, waist);
    const cy = sub(bodyLength, bodyStop);
    const arc = (right: 1 | -1, upDir: 1 | -1, from: number): IAutoMovieModelDeclaration.IBind<IAutoMovieModelOutlinePoint, string> => ({
      center: { x: sum(cx, mul(right, dx)), y: sum(cy, mul(upDir, dy)) },
      radii: { x: corner, y: corner },
      from,
      to: from + 90,
    });
    return [arc(1, 1, 0), arc(-1, 1, 90), arc(-1, -1, 180), arc(1, -1, 270)];
  };

  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {};
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};
  const ports: Record<string, IAutoMoviePartRef> = { base: AutoMovieArchetypePart.ref("frame", "base") };
  const sites: Record<string, IAutoMoviePartRef> = {};
  const frames: Record<string, { ports: Record<string, IAutoMoviePartPort>; sites: Record<string, Site> }> = {
    frame: { ports: { base: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") }, sites: {} },
  };
  const ensure = (n: string) => (frames[n] ??= { ports: {}, sites: {} });
  const add = (owner: string, key: string, matter: ReturnType<typeof AutoMovieArchetypeMatter.weighed>, shape: IAutoMoviePartLeaf["element"]["shape"], frame: ReturnType<typeof AutoMovieArchetypeLocalFrame.quaternion> | ReturnType<typeof AutoMovieArchetypeLocalFrame.facing>, d: number, drawing?: IAutoMoviePartLeaf["drawing"]): void => {
    uses[key] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: { ...matter, shape, weight: w(d) },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
      ...(drawing === undefined ? {} : { drawing }),
    }));
    ensure(owner).ports[`piece:${key}`] = AutoMovieArchetypeLocalFrame.port(frame, "support");
    joins[`mount:${key}`] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(owner, `piece:${key}`), AutoMovieArchetypePart.ref(key, "origin"));
  };
  const addStrut = (owner: string, key: string, r: Measure, from: Point, to: Point, matter: ReturnType<typeof AutoMovieArchetypeMatter.weighed>, d: number): void => {
    add(owner, key, matter, { type: "strut", from: { part: null, offset: { x: from[0], y: from[1], z: from[2] } }, to: { part: null, offset: { x: to[0], y: to[1], z: to[2] } }, wall: { from: { outer: r, inner: 0 }, to: { outer: r, inner: 0 } } }, IDENTITY_FRAME, d);
  };
  const addSite = (owner: string, key: string, site: Site): void => {
    ensure(owner).ports[key] = AutoMovieArchetypeLocalFrame.port(site.frame, "support");
    ensure(owner).sites[key] = site;
    ports[key] = AutoMovieArchetypePart.ref(owner, key);
    sites[key] = AutoMovieArchetypePart.ref(owner, key);
  };

  const nutDepth: Measure = sum(boardT, mul(0.05, bridgeHeight));
  const nutLen = mul(0.15, neckWidth);
  const pegboxLength: Measure = mul(0.4, neckLength);
  const neckZ0: Measure = sub(bellyZ, half(neckD));
  const pegboxZ: Measure = sub(neckZ0, mul(0.25, pegboxLength));
  const pegboxEndY: Measure = sum(bodyTopY, neckLength, pegboxLength);
  const scrollY: Measure = sum(pegboxEndY, mul(0.35, neckWidth));
  const scrollR: Measure = half(neckWidth);
  const tailLow: Measure = up(0.05);
  const tailHigh: Measure = up(0.3);
  const tailZLow: Measure = sum(bellyZ, mul(0.15, bridgeHeight));
  const tailZHigh: Measure = sum(bellyZ, mul(0.42, bridgeHeight));
  const plank: Measure = scale(plateShare, bodyDepth);

  add("frame", "body", MAPLE, { type: "extrusion", outer: bowedRing(ribs[0]), holes: [bowedRing(ribs[1])], depth: ribDepth }, AutoMovieArchetypeLocalFrame.quaternion([0, pinLength, 0], [0, 0, 0, 1]), 976, FINISH);
  add("frame", "back", MAPLE, { type: "extrusion", outer: bowedRing(1), holes: [], depth: plate }, AutoMovieArchetypeLocalFrame.quaternion([0, pinLength, backZ], [0, 0, 0, 1]), 685, FINISH);
  add("frame", "belly", SPRUCE, { type: "extrusion", outer: bowedRing(1), holes: [opening(1), opening(-1)], depth: plate }, AutoMovieArchetypeLocalFrame.quaternion([0, pinLength, bellyPlateZ], [0, 0, 0, 1]), 450, FINISH);
  add("frame", "neck", MAPLE, { type: "box", width: neckWidth, height: neckLength, depth: neckD }, AutoMovieArchetypeLocalFrame.quaternion([0, sum(bodyTopY, half(neckLength)), sub(bellyZ, half(neckD))], [0, 0, 0, 1]), 685, FINISH);
  add("frame", "fingerboard", EBONY, { type: "box", width: neckWidth, height: boardLength, depth: boardT }, AutoMovieArchetypeLocalFrame.quaternion([0, sub(nutY, half(boardLength)), sum(bellyZ, half(boardT))], [0, 0, 0, 1]), 1220, FINISH);
  add("frame", "nut", EBONY, { type: "box", width: neckWidth, height: nutLen, depth: nutDepth }, AutoMovieArchetypeLocalFrame.quaternion([0, sum(nutY, half(nutLen)), sum(bellyZ, half(nutDepth))], [0, 0, 0, 1]), 1220);
  add("frame", "bridge", MAPLE, { type: "box", width: mul(4, spacing), height: mul(0.06, bridgeHeight), depth: bridgeHeight }, AutoMovieArchetypeLocalFrame.quaternion([0, bridgeY, sum(bellyZ, half(bridgeHeight))], [0, 0, 0, 1]), 685, FINISH);
  add("frame", "pegbox", MAPLE, { type: "box", width: mul(0.9, neckWidth), height: pegboxLength, depth: neckD }, AutoMovieArchetypeLocalFrame.quaternion([0, sum(bodyTopY, neckLength, half(pegboxLength)), sum(neckZ0, half(sub(pegboxZ, neckZ0)))], [0, 0, 0, 1]), 685, FINISH);
  add("frame", "scroll", MAPLE, { type: "box", width: mul(0.7, neckWidth), height: mul(2, scrollR), depth: mul(2, scrollR) }, AutoMovieArchetypeLocalFrame.quaternion([0, scrollY, pegboxZ], [0, 0, 0, 1]), 685, FINISH);
  add("frame", "scrollEyes", EBONY, { type: "box", width: mul(0.22, neckWidth), height: mul(0.4, neckWidth), depth: mul(0.4, neckWidth) }, AutoMovieArchetypeLocalFrame.quaternion([0, scrollY, pegboxZ], [0, 0, 0, 1]), 1220);
  add("frame", "tailpiece", EBONY, { type: "box", width: mul(4.4, spacing), height: sub(tailHigh, tailLow), depth: mul(2, plank) }, AutoMovieArchetypeLocalFrame.quaternion([0, half(sum(tailLow, tailHigh)), half(sum(tailZLow, tailZHigh))], [0, 0, 0, 1]), 1220, FINISH);
  add("frame", "tailGut", WOOD, { type: "box", width: mul(0.2, spacing), height: mul(0.06, bodyLength), depth: mul(0.2, spacing) }, AutoMovieArchetypeLocalFrame.quaternion([0, up(0.02), tailZLow], [0, 0, 0, 1]), 1200);
  add("frame", "endButton", EBONY, { type: "tube", stations: [{ y: mul(-0.015, bodyLength), outer: spacing, inner: mul(0.21, spacing) }, { y: mul(0.015, bodyLength), outer: spacing, inner: mul(0.21, spacing) }] }, AutoMovieArchetypeLocalFrame.quaternion([0, screwAtY, 0], [0, 0, 0, 1]), 1220);

  ensure("frame").ports["joint:endpinDraw"] = AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "support");
  ensure("endpinDraw").ports.root = AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base");
  joins.endpinDraw = AutoMovieArchetypePart.slide(AutoMovieArchetypePart.ref("frame", "joint:endpinDraw"), AutoMovieArchetypePart.ref("endpinDraw", "root"), [0, drawMax]);
  controls.endpinDraw = { joint: "endpinDraw" };
  addStrut("endpinDraw", "endpin", mul(0.2, spacing), [0, 0, 0], [0, up(0.03), 0], STEEL, 7850);
  addSite("endpinDraw", "endpin", AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, -1, 0], [1, 0, 0]), material: "steel" }));

  const screwFrame = AutoMovieArchetypeLocalFrame.facing([screwEndX, screwAtY, 0], [-1, 0, 0], [0, 1, 0]);
  ensure("frame").ports["joint:endpinScrew"] = AutoMovieArchetypeLocalFrame.port(screwFrame, "support");
  ensure("endpinScrewCarrier").ports.root = AutoMovieArchetypeLocalFrame.port(screwFrame, "base");
  joins.endpinScrew = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("frame", "joint:endpinScrew"), AutoMovieArchetypePart.ref("endpinScrewCarrier", "root"), [0, screwTurn]);
  controls.endpinScrew = { joint: "endpinScrew" };
  addStrut("endpinScrewCarrier", "endpinScrew", screwR, [mul(-1, spacing), screwAtY, 0], [screwEndX, screwAtY, 0], STEEL, 7850);
  addStrut("endpinScrewCarrier", "endpinWing", screwR, [screwEndX, sub(screwAtY, wing), 0], [screwEndX, sum(screwAtY, wing), 0], STEEL, 7850);

  for (const [key, side] of [["leftUpperBout", 1], ["rightUpperBout", -1]] as const) {
    addSite("frame", key, AutoMovieArchetypeContact.pad({ frame: AutoMovieArchetypeLocalFrame.facing([mul(0.5, side, upperBout), up(sub(1, outline.upper)), 0], [side, 0, 0], [0, 1, 0]), width: mul(kneeContact, bodyLength), depth: bodyDepth, material: "wood" }));
  }
  addSite("frame", "chestContact", AutoMovieArchetypeContact.pad({ frame: AutoMovieArchetypeLocalFrame.facing([0, up(0.9), mul(-0.5, bodyDepth)], [0, 0, -1], [1, 0, 0]), width: mul(0.8, upperBout), depth: mul(kneeContact, bodyLength), material: "wood" }));
  addSite("frame", "neck", AutoMovieArchetypeContact.grip({ frame: AutoMovieArchetypeLocalFrame.facing([0, sum(bodyTopY, half(neckLength)), sub(bellyZ, half(neckD))], [0, 0, -1], [0, 1, 0]), length: mul(0.7, neckLength), radius: mul(0.4, neckWidth), material: "wood" }));
  addSite("frame", "fingerboard", AutoMovieArchetypeContact.pad({ frame: AutoMovieArchetypeLocalFrame.facing([0, sum(bodyTopY, half(neckLength)), sum(bellyZ, boardT)], [0, 0, 1], [1, 0, 0]), width: neckWidth, depth: neckLength, material: "wood" }));
  addSite("frame", "bridge", AutoMovieArchetypeContact.pad({ frame: AutoMovieArchetypeLocalFrame.facing([0, bridgeY, sum(bellyZ, bridgeHeight)], [0, 0, 1], [1, 0, 0]), width: mul(4, spacing), depth: mul(0.06, bridgeHeight), material: "wood" }));

  const shares = [1.5, 0.5, -0.5, -1.5] as const;
  const pegAlong = [0.32, 0.16, 0.08, 0.24] as const;
  for (let i = 0; i < 4; i++) {
    const id = `string${i + 1}`;
    const sh = shares[i]!;
    const side = i < 2 ? 1 : -1;
    const atBridge: Point = [mul(sh, spacing), bridgeY, sum(bellyZ, bridgeHeight, strR)];
    const atNut: Point = [mul(0.65, sh, spacing), nutY, sum(bellyZ, boardT, mul(0.05, bridgeHeight), strR)];
    addStrut("frame", id, strR, atBridge, atNut, STEEL, 7850);
    const mid: Point = [half(sum(atBridge[0], atNut[0])), half(sum(atBridge[1], atNut[1])), half(sum(atBridge[2], atNut[2]))];
    const wayX: Measure = sub(atNut[0], atBridge[0]);
    const wayY: Measure = sub(atNut[1], atBridge[1]);
    const wayZ: Measure = sub(atNut[2], atBridge[2]);
    const wayLen: Measure = AutoMovieArchetypeMeasure.sqrt(sum(mul(wayX, wayX), mul(wayY, wayY), mul(wayZ, wayZ)));
    const along: Point = [AutoMovieArchetypeMeasure.ratio(wayX, wayLen), AutoMovieArchetypeMeasure.ratio(wayY, wayLen), AutoMovieArchetypeMeasure.ratio(wayZ, wayLen)];
    const out: Point = [0, AutoMovieArchetypeMeasure.ratio(sub(0, wayZ), wayLen), AutoMovieArchetypeMeasure.ratio(wayY, wayLen)];
    addSite("frame", id, AutoMovieArchetypeContact.grip({ frame: AutoMovieArchetypeLocalFrame.facing(mid, out, along), length: wayLen, radius: strR, material: "steel" }));
    const fBow: Measure = AutoMovieArchetypeMeasure.ratio(sub(bowY, atBridge[1]), wayY);
    const atBow: Point = [sum(atBridge[0], mul(fBow, wayX)), sum(atBridge[1], mul(fBow, wayY)), sum(atBridge[2], mul(fBow, wayZ))];
    addSite("frame", `${id}Bow`, AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.facing(atBow, out, along), material: "steel" }));
    for (let s = 1; s <= 24; s++) {
      const f = AutoMovieArchetypeMeasure.power(2, AutoMovieArchetypeMeasure.ratio(-s, 12));
      const at: Point = [
        sum(atBridge[0], mul(f, wayX)),
        sum(atBridge[1], mul(f, wayY)),
        sum(atBridge[2], mul(f, wayZ)),
      ];
      addSite("frame", `${id}Stop${s}`, AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.facing(at, out, along), material: "steel" }));
    }
    const peg = `${id}Peg`;
    const pegCarrier = `${peg}Carrier`;
    const py = sum(nutY, mul(pegAlong[i]!, neckLength));
    const pf = AutoMovieArchetypeLocalFrame.facing([0, py, bellyZ], [side, 0, 0], [0, 1, 0]);
    ensure("frame").ports[`joint:${peg}`] = AutoMovieArchetypeLocalFrame.port(pf, "support");
    ensure(pegCarrier).ports.root = AutoMovieArchetypeLocalFrame.port(pf, "base");
    joins[peg] = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("frame", `joint:${peg}`), AutoMovieArchetypePart.ref(pegCarrier, "root"), "endless");
    controls[peg] = { joint: peg };
    addStrut(pegCarrier, peg, mul(0.08, neckWidth), [mul(-0.6, side, neckWidth), py, bellyZ], [mul(1.2, side, neckWidth), py, bellyZ], EBONY, 1220);
  }

  const celloFixed: Partial<Record<"upperBout" | "lowerBout" | "waist" | "neckWidth" | "stringSpacing", number>> = {};
  if (typeof upperBout === "number") celloFixed.upperBout = upperBout;
  if (typeof lowerBout === "number") celloFixed.lowerBout = lowerBout;
  if (typeof waist === "number") celloFixed.waist = waist;
  if (typeof neckWidth === "number") celloFixed.neckWidth = neckWidth;
  if (typeof spacing === "number") celloFixed.stringSpacing = spacing;
  const upperEnd = outline.upperEnd ?? 35;
  const lowerEnd = outline.lowerEnd ?? 45;
  for (const [n, f] of Object.entries(frames)) uses[n] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(f.ports, f.sites));
  return AutoMovieArchetypePart.assemble({
    ...(Object.keys(celloFixed).length === 5
      ? {
          draw: AutoMovieArchetypeDraw.draw<"upperBout" | "lowerBout" | "waist" | "neckWidth" | "stringSpacing">({
            family: "cello",
            units: { upperBout: "m", lowerBout: "m", waist: "m", neckWidth: "m", stringSpacing: "m" },
            fixed: celloFixed,
            constraints: [
              AutoMovieArchetypeDraw.constraint({
                terms: {
                  upperBout: AutoMovieArchetypeMeasure.ratio(AutoMovieArchetypeMeasure.cos(upperEnd), 2),
                  waist: -outline.waist[outline.waist.length - 1]!.wide,
                },
                minimum: 0,
                reason: "The waist is narrower than the upper bout.",
              }),
              AutoMovieArchetypeDraw.constraint({
                terms: {
                  lowerBout: AutoMovieArchetypeMeasure.ratio(AutoMovieArchetypeMeasure.cos(lowerEnd), 2),
                  waist: -outline.waist[0]!.wide,
                },
                minimum: 0,
                reason: "The waist is narrower than the lower bout.",
              }),
              AutoMovieArchetypeDraw.constraint({
                terms: { neckWidth: 1, stringSpacing: -3 * 0.65 - 0.16 },
                minimum: 0,
                reason: "Four strings fit over the neck.",
              }),
              AutoMovieArchetypeDraw.constraint({
                terms: {
                  waist: soundHole.across - 0.5 * soundHole.width,
                  stringSpacing: -0.5 * 7.5,
                },
                minimum: 0,
                reason: "The bridge stands between the sound holes.",
              }),
            ],
          }),
        }
      : {}),
    base: "frame",
    uses,
    joins,
    ports,
    sites,
    controls,
    rig: {
      couplings: [
        AutoMovieArchetypeCoupling.brake({ id: "endpinClamp", leader: "endpinScrew", follower: "endpinDraw" }, { least: screwTurn, most: screwTurn }),
      ],
    },
    ...(kg === undefined ? {} : { totalKg: kg }),
  });
}

function declareCelloBow(params: AutoMovieArchetypeCello.IBowPartParams): IAutoMoviePartAssembly {
  const length: Measure = params.length ?? 0.71;
  const stickD: Measure = params.stickDiameter ?? 0.009;
  const hairDrop: Measure = params.hairDrop ?? 0.02;
  const frogLen: Measure = params.frogLength ?? 0.055;
  const screwLen: number = params.build?.screw?.length ?? 0.25;
  const screwTurn: number = params.build?.screw?.turn ?? 360;
  const taper: number = params.build?.taper ?? 0.72;
  const windingThick: number = params.build?.winding?.thick ?? 1.16;
  const windingLen: number = params.build?.winding?.length ?? 1.5;
  const windingBore: number = params.build?.windingBore ?? 0.96;
  const hairThick: number = params.build?.hair?.thick ?? 0.2;
  const hairWide: number = params.build?.hair?.wide ?? 0.9;
  const head: number = params.build?.head ?? 1.2;
  const screwRadius: number = params.build?.screwRadius ?? 0.45;
  const frogWidth: number = params.build?.frogWidth ?? 1.2;
  const tipOver: number = params.build?.tipOver ?? 0.3;
  const overridden: boolean = Object.entries(params).some(([key, value]) =>
    key !== "kind" && value !== undefined);
  const kg: number | undefined = params.kg ?? (overridden ? undefined : 0.08);
  const w = (d: number) => (kg === undefined ? { type: "density" as const, kgPerM3: d } : { type: "allocated" as const, density: d });
  const FINISH = AutoMovieArchetypeFinish.eased({ edge: 0.0002 });

  const sum = (...t: Measure[]): Measure => (t.length === 1 ? t[0]! : AutoMovieArchetypeMeasure.sum([t[0]!, t[1]!, ...t.slice(2)]));
  const sub = (a: Measure, c: Measure): Measure => AutoMovieArchetypeMeasure.difference(a, c);
  const mul = (...f: Measure[]): Measure => (f.length === 1 ? f[0]! : AutoMovieArchetypeMeasure.product([f[0]!, f[1]!, ...f.slice(2)]));
  const thick = (s: Measure): Measure => mul(s, stickD);

  const front = mul(0.5, length);
  const back = mul(-0.5, length);
  const screw = mul(screwLen, frogLen);
  const frogX = sum(back, screw);
  const hairX = sum(frogX, frogLen);
  const headW = thick(head);
  const hairLen = sub(sub(front, headW), hairX);
  const winding = mul(windingLen, frogLen);
  const axisY = sum(hairDrop, thick(0.5));
  const headH = sum(hairDrop, thick(tipOver));

  const gripSite: Site = AutoMovieArchetypeContact.grip({ frame: AutoMovieArchetypeLocalFrame.facing([sum(frogX, mul(0.5, frogLen)), mul(0.5, hairDrop), 0], [0, 1, 0], [1, 0, 0]), length: frogLen, radius: mul(0.5, sum(hairDrop, stickD)), material: "wood" });
  const hairSite: Site = AutoMovieArchetypeContact.pad({ frame: AutoMovieArchetypeLocalFrame.facing([sum(hairX, mul(0.5, hairLen)), 0, 0], [0, -1, 0], [1, 0, 0]), width: hairLen, depth: thick(hairWide), material: "fabric" });
  const hairFrog: Site = AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.facing([hairX, 0, 0], [0, -1, 0], [1, 0, 0]), material: "fabric", holds: { turnY: { type: "open" } } });
  const hairTip: Site = AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.facing([sum(hairX, hairLen), 0, 0], [0, -1, 0], [1, 0, 0]), material: "fabric", holds: { turnY: { type: "open" } } });
  const tipSite: Site = AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.facing([front, mul(0.5, headH), 0], [1, 0, 0], [0, 0, 1]), material: "wood" });
  const screwFrame = AutoMovieArchetypeLocalFrame.facing([back, axisY, 0], [-1, 0, 0], [0, 1, 0]);

  const bowFixed: Partial<Record<"length" | "frogLength" | "stickDiameter", number>> = {};
  if (typeof length === "number") bowFixed.length = length;
  if (typeof frogLen === "number") bowFixed.frogLength = frogLen;
  if (typeof stickD === "number") bowFixed.stickDiameter = stickD;
  return AutoMovieArchetypePart.assemble({
    ...(Object.keys(bowFixed).length === 3
      ? {
          draw: AutoMovieArchetypeDraw.draw<"length" | "frogLength" | "stickDiameter">({
            family: "cello",
            units: { length: "m", frogLength: "m", stickDiameter: "m" },
            fixed: bowFixed,
            constraints: [
              AutoMovieArchetypeDraw.constraint({
                terms: { length: 1, frogLength: -(1 + screwLen + windingLen), stickDiameter: -head },
                minimum: 0,
                reason: "The winding ahead of the frog ends before the tip's head.",
              }),
            ],
          }),
        }
      : {}),
    base: "body",
    uses: {
      body: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
        base: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base"),
        "piece:stick": AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([frogX, axisY, 0], [1, 0, 0], [0, 1, 0]), "support"),
        "piece:winding": AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([sum(hairX, mul(0.5, winding)), axisY, 0], [1, 0, 0], [0, 1, 0]), "support"),
        "piece:hair": AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([sum(hairX, mul(0.5, hairLen)), thick(mul(0.5, hairThick)), 0], [0, 0, 0, 1]), "support"),
        "piece:frog": AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([sum(frogX, mul(0.5, frogLen)), mul(0.5, hairDrop), 0], [0, 0, 0, 1]), "support"),
        "piece:tipHead": AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([sub(front, mul(0.5, headW)), mul(0.5, headH), 0], [0, 0, 0, 1]), "support"),
        "joint:screwTurn": AutoMovieArchetypeLocalFrame.port(screwFrame, "support"),
        grip: AutoMovieArchetypeLocalFrame.port(gripSite.frame, "support"),
        hair: AutoMovieArchetypeLocalFrame.port(hairSite.frame, "support"),
        hairFrog: AutoMovieArchetypeLocalFrame.port(hairFrog.frame, "support"),
        hairTip: AutoMovieArchetypeLocalFrame.port(hairTip.frame, "support"),
        tip: AutoMovieArchetypeLocalFrame.port(tipSite.frame, "support"),
      }, { grip: gripSite, hair: hairSite, hairFrog, hairTip, tip: tipSite })),
      screwTurn: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
        root: AutoMovieArchetypeLocalFrame.port(screwFrame, "base"),
        "piece:screw": AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([sum(back, mul(0.5, screw)), axisY, 0], [1, 0, 0], [0, 1, 0]), "support"),
      }, {})),
      stick: AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
        element: { ...WOOD, shape: { type: "tube", stations: [{ y: 0, outer: thick(0.5), inner: 0 }, { y: sub(length, screw), outer: thick(mul(0.5, taper)), inner: 0 }] }, weight: w(1064) },
        ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
      })),
      screw: AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
        element: { ...STEEL, shape: { type: "tube", stations: [{ y: mul(-0.5, screw), outer: thick(screwRadius), inner: 0 }, { y: mul(0.5, screw), outer: thick(screwRadius), inner: 0 }] }, weight: w(7850) },
        ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
      })),
      winding: AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
        element: { ...STEEL, shape: { type: "tube", stations: [{ y: mul(-0.5, winding), outer: thick(mul(0.5, windingThick)), inner: thick(mul(0.5, windingBore)) }, { y: mul(0.5, winding), outer: thick(mul(0.5, windingThick)), inner: thick(mul(0.5, windingBore)) }] }, weight: w(7850) },
        ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
      })),
      hair: AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
        element: { ...FABRIC, shape: { type: "box", width: hairLen, height: thick(hairThick), depth: thick(hairWide) }, weight: w(540) },
        ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
        drawing: FINISH,
      })),
      frog: AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
        element: { ...EBONY, shape: { type: "box", width: frogLen, height: hairDrop, depth: thick(frogWidth) }, weight: w(1220) },
        ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
        drawing: FINISH,
      })),
      tipHead: AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
        element: { ...WOOD, shape: { type: "box", width: headW, height: headH, depth: stickD }, weight: w(1064) },
        ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
        drawing: FINISH,
      })),
    },
    fits: [
      {
        enabled: AutoMovieArchetypeMeasure.gt<string>(1, windingBore),
        parts: ["stick", "winding"],
        depth: mul(sub(1, windingBore), thick(0.5)),
      },
      { parts: ["stick", "tipHead"], depth: thick(tipOver) },
    ],
    joins: {
      stick: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "piece:stick"), AutoMovieArchetypePart.ref("stick", "origin")),
      screw: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("screwTurn", "piece:screw"), AutoMovieArchetypePart.ref("screw", "origin")),
      winding: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "piece:winding"), AutoMovieArchetypePart.ref("winding", "origin")),
      hair: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "piece:hair"), AutoMovieArchetypePart.ref("hair", "origin")),
      frog: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "piece:frog"), AutoMovieArchetypePart.ref("frog", "origin")),
      tipHead: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "piece:tipHead"), AutoMovieArchetypePart.ref("tipHead", "origin")),
      screwTurn: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", "joint:screwTurn"), AutoMovieArchetypePart.ref("screwTurn", "root"), [-screwTurn, screwTurn]),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("body", "base"),
      grip: AutoMovieArchetypePart.ref("body", "grip"),
      hair: AutoMovieArchetypePart.ref("body", "hair"),
      hairFrog: AutoMovieArchetypePart.ref("body", "hairFrog"),
      hairTip: AutoMovieArchetypePart.ref("body", "hairTip"),
      tip: AutoMovieArchetypePart.ref("body", "tip"),
    },
    sites: {
      grip: AutoMovieArchetypePart.ref("body", "grip"),
      hair: AutoMovieArchetypePart.ref("body", "hair"),
      hairFrog: AutoMovieArchetypePart.ref("body", "hairFrog"),
      hairTip: AutoMovieArchetypePart.ref("body", "hairTip"),
      tip: AutoMovieArchetypePart.ref("body", "tip"),
    },
    controls: { screwTurn: { joint: "screwTurn" } },
    ...(kg === undefined ? {} : { totalKg: kg }),
  });
}
