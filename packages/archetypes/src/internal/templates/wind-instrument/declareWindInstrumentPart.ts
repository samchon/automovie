import { WIND_INSTRUMENT_COLORS } from "./WIND_INSTRUMENT_COLORS";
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

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import type { AutoMovieArchetypeWindInstrument } from "../../../templates/music/AutoMovieArchetypeWindInstrument";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Site = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>;

const IDENTITY_FRAME = AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], [0, 0, 0, 1]);
const STEEL = AutoMovieArchetypeMatter.weighed("steel");
const BRASS = { ...AutoMovieArchetypeMatter.weighed("brass"), color: "#d4af37" };
const PLASTIC = AutoMovieArchetypeMatter.weighed("plastic");
const RUBBER = AutoMovieArchetypeMatter.weighed("rubber");

const FLUTE_KEYS: readonly (readonly [string, number, boolean])[] = [
  ["leftKey1", 0.13, true], ["leftKey2", 0.06, true], ["leftKey3", -0.01, true],
  ["leftLittleKey1", -0.055, false], ["rightKey1", -0.14, true], ["rightTrillKey1", -0.175, false],
  ["rightKey2", -0.21, true], ["rightTrillKey2", -0.245, false], ["rightKey3", -0.28, true],
  ["rightLittleKey1", -0.37, false], ["rightLittleKey2", -0.41, false], ["rightLittleKey3", -0.45, false],
];
const SAX_KEYS: readonly (readonly [string, number])[] = [
  ["leftKey1", 0.91], ["leftKey2", 0.84], ["leftKey3", 0.77],
  ["rightKey1", 0.66], ["rightKey2", 0.59], ["rightKey3", 0.52],
];

const WIND_KIND_KEYS: Readonly<Record<AutoMovieArchetypeWindInstrument.Kind, readonly Exclude<AutoMovieArchetypeWindInstrument.Dimension, "mass">[]>> = {
  flute: ["length", "diameter", "keyDiameter", "keyTravel"],
  saxophone: ["bodyLength", "bodyDiameter", "neckDiameter", "neckLength", "bellDiameter", "bellLength", "keyDiameter", "keyTravel"],
  trumpet: ["length", "tubeDiameter", "bellDiameter", "bellLength", "valveDiameter", "valveHeight", "valveSpacing", "valveTravel"],
};

function withWindKindCheck(
  params: AutoMovieArchetypeWindInstrument.IPartParams,
  assembly: IAutoMoviePartAssembly,
): IAutoMoviePartAssembly {
  const allKeys = [...new Set([...WIND_KIND_KEYS.flute, ...WIND_KIND_KEYS.saxophone, ...WIND_KIND_KEYS.trumpet])];
  const own = new Set<string>(WIND_KIND_KEYS[params.kind]);
  const foreign: Record<string, number> = {};
  for (const [key, value] of Object.entries(params)) {
    if (typeof value === "number" && key !== "kg" && !own.has(key) && allKeys.includes(key as never)) {
      foreign[key] = value;
    }
  }
  if (Object.keys(foreign).length === 0) return assembly;
  const units = Object.fromEntries(allKeys.map((k) => [k, "m" as const]));
  const options = Object.fromEntries(
    (["flute", "saxophone", "trumpet"] as const).map((kind) => [
      kind,
      {
        limits: Object.fromEntries(
          WIND_KIND_KEYS[kind].map((dim) => [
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
      family: prev?.family ?? "windInstrument",
      units: { ...units, ...prev?.units },
      fixed: { ...prev?.fixed, ...foreign },
      choices: { ...prev?.choices, kind: { value: params.kind, options } },
      ...(prev?.constraints === undefined ? {} : { constraints: prev.constraints }),
    }),
  };
}

/** Declare a flute, saxophone or trumpet as a composable part. */
export function declareWindInstrumentPart(
  params: AutoMovieArchetypeWindInstrument.IPartParams = { kind: "flute" },
): IAutoMoviePartAssembly {
  const defaults: AutoMovieArchetypeWindInstrument.IColors = WIND_INSTRUMENT_COLORS;
  const assembly = (() => {
    switch (params.kind) {
      case "flute": return declareFlute(params, { ...defaults.flute, ...params.colors?.flute });
      case "saxophone": return declareSaxophone(params, { ...defaults.saxophone, ...params.colors?.saxophone });
      case "trumpet": return declareTrumpet(params, { ...defaults.trumpet, ...params.colors?.trumpet });
    }
  })();
  return withWindKindCheck(params, assembly);
}

function declareFlute(
  params: AutoMovieArchetypeWindInstrument.IPartParams<"flute">,
  colors: AutoMovieArchetypeWindInstrument.IColors["flute"],
): IAutoMoviePartAssembly {
  const b = params.build?.flute;
  const keyOverrides = b?.keys;
  const padTShare = b?.pad?.thickness ?? 0.25;
  const padDepthShare = b?.pad?.depth ?? 0.26;
  const padRimShare = b?.pad?.rim ?? 0.06;
  const postsOverShare = b?.posts?.over ?? 0.12;
  const thumbAtShare = b?.thumb?.at ?? 0.095;
  const thumbWidthShare = b?.thumb?.width ?? 0.7;
  const lipAt = b?.lip?.at ?? 0.3;
  const lipWidth = b?.lip?.width ?? 1.2;
  const lipHeight = b?.lip?.height ?? 0.15;
  const lipHole = b?.lip?.hole ?? 0.4;
  const lipDepth = b?.lip?.depth ?? 0.03;
  const length: Measure = params.length ?? 0.66;
  const diameter: Measure = params.diameter ?? 0.019;
  const keyD: Measure = params.keyDiameter ?? 0.017;
  const keyTravel: Measure = params.keyTravel ?? 0.003;
  const overridden: boolean = Object.entries(params).some(([key, value]) =>
    key !== "kind" && key !== "colors" && value !== undefined);
  const kg: number | undefined = params.kg ?? (overridden ? undefined : 0.4);
  const w = (d: number) => (kg === undefined ? { type: "density" as const, kgPerM3: d } : { type: "allocated" as const, density: d });
  const sumM = (first: Measure, second: Measure, ...rest: Measure[]): Measure => AutoMovieArchetypeMeasure.sum([first, second, ...rest]);
  const subM = (a: Measure, c: Measure): Measure => AutoMovieArchetypeMeasure.difference(a, c);
  const mulM = (first: Measure, second: Measure, ...rest: Measure[]): Measure => AutoMovieArchetypeMeasure.product([first, second, ...rest]);
  const divM = (a: Measure, c: Measure): Measure => AutoMovieArchetypeMeasure.ratio(a, c);
  const sqrtM = (v: Measure): Measure => AutoMovieArchetypeMeasure.sqrt(v);
  const sinM = (v: Measure): Measure => AutoMovieArchetypeMeasure.sin(v);
  const cosM = (v: Measure): Measure => AutoMovieArchetypeMeasure.cos(v);
  const asinM = (v: Measure): Measure => AutoMovieArchetypeMeasure.asin(v);
  const atanM = (v: Measure): Measure => AutoMovieArchetypeMeasure.atan(v);
  const along = (s: Measure): Measure => mulM(s, length);
  const wide = (s: Measure): Measure => mulM(s, diameter);
  const axisY = wide(0.56);
  const topY = wide(1.06);
  const padT = wide(padTShare);
  const reach = 0.6;
  const drop = wide(subM(postsOverShare, padRimShare));
  const holeDepth = wide(padDepthShare);
  const middle = mulM(reach, keyD);

  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {};
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};
  const ports: Record<string, IAutoMoviePartRef> = { base: AutoMovieArchetypePart.ref("body", "base") };
  const sites: Record<string, IAutoMoviePartRef> = {};
  const frames: Record<string, { ports: Record<string, IAutoMoviePartPort>; sites: Record<string, Site> }> = {
    body: { ports: { base: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") }, sites: {} },
  };
  const ensure = (n: string) => (frames[n] ??= { ports: {}, sites: {} });
  const addRod = (owner: string, key: string, matter: ReturnType<typeof AutoMovieArchetypeMatter.weighed>, r: Measure, inner: Measure, len: Measure, frame: ReturnType<typeof AutoMovieArchetypeLocalFrame.quaternion> | ReturnType<typeof AutoMovieArchetypeLocalFrame.facing>, d: number): void => {
    uses[key] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: { ...matter, shape: { type: "tube", stations: [{ y: mulM(-0.5, len), outer: r, inner }, { y: mulM(0.5, len), outer: r, inner }] }, weight: w(d) },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
    }));
    ensure(owner).ports[`piece:${key}`] = AutoMovieArchetypeLocalFrame.port(frame, "support");
    joins[`mount:${key}`] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(owner, `piece:${key}`), AutoMovieArchetypePart.ref(key, "origin"));
  };
  const addSite = (owner: string, key: string, site: Site): void => {
    ensure(owner).ports[key] = AutoMovieArchetypeLocalFrame.port(site.frame, "support");
    ensure(owner).sites[key] = site;
    ports[key] = AutoMovieArchetypePart.ref(owner, key);
    sites[key] = AutoMovieArchetypePart.ref(owner, key);
  };

  addRod("body", "tube", { ...STEEL, color: colors.tube }, wide(0.5), wide(0.45), length, AutoMovieArchetypeLocalFrame.facing([0, axisY, 0], [1, 0, 0], [0, 1, 0]), 7412);
  for (const [key, at] of [["headRing", 0.18], ["footRing", -0.33], ["crown", 0.48]] as const) {
    addRod("body", key, { ...STEEL, color: colors.tube }, wide(0.56), wide(0.5), along(0.02), AutoMovieArchetypeLocalFrame.facing([along(sumM(at, 0.01)), axisY, 0], [1, 0, 0], [0, 1, 0]), 7412);
  }
  addRod("body", "lipPlate", { ...STEEL, color: colors.tube }, wide(mulM(0.5, lipWidth)), wide(mulM(0.5, lipHole)), wide(lipHeight), AutoMovieArchetypeLocalFrame.quaternion([along(lipAt), sumM(topY, wide(mulM(0.5, lipHeight))), 0], [0, 0, 0, 1]), 7412);
  addRod("body", "embouchureHole", { ...RUBBER, color: colors.hole }, wide(mulM(0.5, lipHole)), 0, wide(lipDepth), AutoMovieArchetypeLocalFrame.quaternion([along(lipAt), sumM(topY, wide(mulM(0.5, lipDepth))), 0], [0, 0, 0, 1]), 1200);
  addSite("body", "embouchure", AutoMovieArchetypeContact.round({ frame: AutoMovieArchetypeLocalFrame.facing([along(lipAt), sumM(topY, wide(lipHeight)), 0], [0, 1, 0], [1, 0, 0]), radius: wide(mulM(0.5, lipHole)), material: "steel" }));

  const fingerTurn = (() => {
    const edge = mulM(sumM(reach, 0.5), keyD);
    const height = subM(keyTravel, drop);
    const radius = sqrtM(sumM(mulM(edge, edge), mulM(drop, drop)));
    return sumM(atanM(divM(drop, edge)), asinM(divM(height, radius)));
  })();
  const thumbWidth = mulM(thumbWidthShare, keyD);
  const thumbTurn = (() => {
    const edge = mulM(sumM(reach, 0.5), thumbWidthShare, keyD);
    const height = subM(keyTravel, drop);
    const radius = sqrtM(sumM(mulM(edge, edge), mulM(drop, drop)));
    return sumM(atanM(divM(drop, edge)), asinM(divM(height, radius)));
  })();

  const padIds: string[] = [];
  const addKey = (
    kName: string,
    at: readonly [Measure, Measure, Measure],
    rodOut: readonly [number, number, number],
    rodAlong: readonly [number, number, number],
    rodAcross: readonly [number, number, number],
    keyRadius: Measure,
    keyMiddle: Measure,
    turn: Measure,
    covers: boolean,
  ): void => {
    const hName = `${kName}Hinge`;
    const cosT = cosM(turn);
    const sinT = sinM(turn);
    const hingeFrame = AutoMovieArchetypeLocalFrame.facing(at, [-rodAlong[0], -rodAlong[1], -rodAlong[2]], rodOut);
    ensure("body").ports[`joint:${hName}`] = AutoMovieArchetypeLocalFrame.port(hingeFrame, "support");
    ensure(hName).ports.root = AutoMovieArchetypeLocalFrame.port(hingeFrame, "base");
    joins[hName] = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", `joint:${hName}`), AutoMovieArchetypePart.ref(hName, "root"), [0, turn]);
    controls[hName] = { joint: hName };
    const place = (out: Measure, across: Measure): readonly [Measure, Measure, Measure] => [
      sumM(at[0], mulM(out, rodOut[0]), mulM(across, rodAcross[0])),
      sumM(at[1], mulM(out, rodOut[1]), mulM(across, rodAcross[1])),
      sumM(at[2], mulM(out, rodOut[2]), mulM(across, rodAcross[2])),
    ];
    const opened = (out: Measure, across: Measure): readonly [Measure, Measure, Measure] =>
      place(sumM(mulM(out, cosT), mulM(across, sinT)), subM(mulM(across, cosT), mulM(out, sinT)));
    const normal: readonly [Measure, Measure, Measure] = [
      subM(mulM(cosT, rodOut[0]), mulM(sinT, rodAcross[0])),
      subM(mulM(cosT, rodOut[1]), mulM(sinT, rodAcross[1])),
      subM(mulM(cosT, rodOut[2]), mulM(sinT, rodAcross[2])),
    ];
    const contactAlong: readonly [Measure, Measure, Measure] = [-rodAlong[0], -rodAlong[1], -rodAlong[2]];
    const padCenter = opened(subM(mulM(0.5, padT), drop), keyMiddle);
    const face = opened(subM(padT, drop), keyMiddle);
    addRod(hName, `${kName}Pad`, { ...STEEL, color: colors.key }, keyRadius, 0, padT, AutoMovieArchetypeLocalFrame.facing(padCenter, normal, rodAlong), 7412);
    addSite(hName, kName, AutoMovieArchetypeContact.round({ frame: AutoMovieArchetypeLocalFrame.facing(face, normal, contactAlong), radius: keyRadius, material: "steel" }));
    padIds.push(`${kName}Pad`);
    if (covers) {
      const holeCenter = place(subM(0, sumM(drop, mulM(0.5, holeDepth))), keyMiddle);
      addRod("body", `${kName}Hole`, { ...RUBBER, color: colors.hole }, mulM(0.42, keyD), 0, holeDepth, AutoMovieArchetypeLocalFrame.facing(holeCenter, rodOut, rodAcross), 1200);
    }
  };

  for (const [kName, defaultShare, covers] of FLUTE_KEYS) {
    const share = (keyOverrides as Readonly<Record<string, number | undefined>> | undefined)?.[kName] ?? defaultShare;
    const at: readonly [Measure, Measure, Measure] = [
      along(share),
      sumM(topY, wide(postsOverShare)),
      mulM(-reach, keyD),
    ];
    addKey(kName, at, [0, 1, 0], [-1, 0, 0], [0, 0, 1], mulM(0.5, keyD), middle, fingerTurn, covers);
  }
  addKey(
    "leftThumbKey",
    [along(thumbAtShare), subM(axisY, mulM(reach, thumbWidthShare, keyD)), mulM(-0.62, diameter)],
    [0, 0, -1], [-1, 0, 0], [0, 1, 0],
    mulM(0.5, thumbWidth), mulM(reach, thumbWidth), thumbTurn, true,
  );
  const leftRowShare = (keyOverrides as Readonly<Record<string, number | undefined>> | undefined)?.leftKey2 ?? 0.06;
  const rightRowShare = (keyOverrides as Readonly<Record<string, number | undefined>> | undefined)?.rightKey2 ?? -0.21;
  addSite("body", "leftKeyRow", AutoMovieArchetypeContact.pad({ frame: AutoMovieArchetypeLocalFrame.facing([along(leftRowShare), sumM(topY, wide(postsOverShare), padT), 0], [0, 1, 0], [1, 0, 0]), width: sumM(along(0.14), keyD), depth: keyD, material: "steel" }));
  addSite("body", "rightKeyRow", AutoMovieArchetypeContact.pad({ frame: AutoMovieArchetypeLocalFrame.facing([along(rightRowShare), sumM(topY, wide(postsOverShare), padT), 0], [0, 1, 0], [1, 0, 0]), width: sumM(along(0.14), keyD), depth: keyD, material: "steel" }));

  const fluteFixed: Partial<Record<"diameter" | "keyDiameter" | "keyTravel", number>> = {};
  if (typeof diameter === "number") fluteFixed.diameter = diameter;
  if (typeof keyD === "number") fluteFixed.keyDiameter = keyD;
  if (typeof keyTravel === "number") fluteFixed.keyTravel = keyTravel;
  for (const [n, f] of Object.entries(frames)) uses[n] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(f.ports, f.sites));
  const rows = padIds.filter((id) => id !== "leftThumbKeyPad");
  return AutoMovieArchetypePart.assemble({
    ...(Object.keys(fluteFixed).length === 3
      ? {
          draw: AutoMovieArchetypeDraw.draw<"diameter" | "keyDiameter" | "keyTravel">({
            family: "windInstrument",
            units: { diameter: "m", keyDiameter: "m", keyTravel: "m" },
            fixed: fluteFixed,
            constraints: [
              AutoMovieArchetypeDraw.constraint({
                terms: { diameter: 1, keyDiameter: -1 },
                minimum: 0,
                reason: "The tone hole under each key lies in the tube.",
              }),
              AutoMovieArchetypeDraw.constraint({
                terms: { keyDiameter: 0.5, keyTravel: -1 },
                minimum: 0,
                reason: "An open key still lies under the finger.",
              }),
            ],
          }),
        }
      : {}),
    base: "body", uses, joins, ports, sites, controls,
    relations: [
      { type: "apart", things: rows, from: rows },
      { type: "apart", things: ["leftThumbKeyPad"], from: ["leftThumbKeyPad", ...rows] },
      { type: "apart", things: rows, from: ["headRing", "footRing", "crown", "lipPlate"] },
      { type: "apart", things: ["leftThumbKeyPad"], from: ["headRing", "footRing", "crown", "lipPlate"] },
    ],
    ...(kg === undefined ? {} : { totalKg: kg }),
  });
}

const SAX_SIDE_KEYS: readonly (readonly [string, number, readonly [number, number], 1 | -1])[] = [
  ["leftThumbKey", 0.9, [0, -1], -1],
  ["leftPalmKey1", 0.925, [1, 0], -1],
  ["leftPalmKey2", 0.86, [1, 0], -1],
  ["leftPalmKey3", 0.795, [1, 0], -1],
  ["rightSideKey1", 0.8, [-1, 0], 1],
  ["rightSideKey2", 0.735, [-1, 0], 1],
  ["rightSideKey3", 0.67, [-1, 0], 1],
  ["leftLittleKey1", 0.71, [1, 0], 1],
  ["leftLittleKey2", 0.645, [1, 0], 1],
  ["leftLittleKey3", 0.58, [1, 0], 1],
  ["leftLittleKey4", 0.515, [1, 0], 1],
  ["rightLittleKey1", 0.43, [-1, 0], -1],
  ["rightLittleKey2", 0.365, [-1, 0], -1],
];

function declareSaxophone(
  params: AutoMovieArchetypeWindInstrument.IPartParams<"saxophone">,
  colors: AutoMovieArchetypeWindInstrument.IColors["saxophone"],
): IAutoMoviePartAssembly {
  const b = params.build?.saxophone;
  const neckBend = b?.neck?.bend ?? 0.3;
  const mouthpieceLen = b?.mouthpiece?.length ?? 0.5;
  const keyOverrides = b?.keys;
  const bodyLength: Measure = params.bodyLength ?? 0.55;
  const bodyDiameter: Measure = params.bodyDiameter ?? 0.09;
  const neckDiameter: Measure = params.neckDiameter ?? 0.025;
  const neckLength: Measure = params.neckLength ?? 0.15;
  const bellDiameter: Measure = params.bellDiameter ?? 0.12;
  const bellLength: Measure = params.bellLength ?? 0.25;
  const keyD: Measure = params.keyDiameter ?? 0.03;
  const keyTravel: Measure = params.keyTravel ?? 0.007;
  const overridden: boolean = Object.entries(params).some(([key, value]) =>
    key !== "kind" && key !== "colors" && value !== undefined);
  const kg: number | undefined = params.kg ?? (overridden ? undefined : 2.5);
  const w = (d: number) => (kg === undefined ? { type: "density" as const, kgPerM3: d } : { type: "allocated" as const, density: d });
  const sumM = (first: Measure, second: Measure, ...rest: Measure[]): Measure => AutoMovieArchetypeMeasure.sum([first, second, ...rest]);
  const subM = (a: Measure, c: Measure): Measure => AutoMovieArchetypeMeasure.difference(a, c);
  const mulM = (first: Measure, second: Measure, ...rest: Measure[]): Measure => AutoMovieArchetypeMeasure.product([first, second, ...rest]);
  const divM = (a: Measure, c: Measure): Measure => AutoMovieArchetypeMeasure.ratio(a, c);
  const sqrtM = (v: Measure): Measure => AutoMovieArchetypeMeasure.sqrt(v);
  const sinM = (v: Measure): Measure => AutoMovieArchetypeMeasure.sin(v);
  const cosM = (v: Measure): Measure => AutoMovieArchetypeMeasure.cos(v);
  const asinM = (v: Measure): Measure => AutoMovieArchetypeMeasure.asin(v);
  const atanM = (v: Measure): Measure => AutoMovieArchetypeMeasure.atan(v);

  const bowRadius = mulM(0.25, sumM(bodyDiameter, bellDiameter));
  const bellZ = mulM(2, bowRadius);
  const bodyY = sumM(bowRadius, mulM(0.5, bodyDiameter));
  const up = (s: number): Measure => sumM(bodyY, mulM(s, bodyLength));
  const bend = mulM(neckBend, neckLength);
  const neckTop = sumM(up(1), bend);
  const taper = divM(mulM(0.5, subM(bodyDiameter, neckDiameter)), bodyLength);
  const slant = sqrtM(sumM(1, mulM(taper, taper)));
  const unit = (v: Measure): Measure => divM(v, slant);
  const pads = (share: number): Measure => mulM(share, keyD);
  const rodOutPad = pads(0.2);
  const reach = 0.6;
  const drop = pads(0.1);
  const padT = pads(0.4);
  const holeDepth = pads(0.35);
  const middle = mulM(reach, keyD);
  const swing = (() => {
    const edge = mulM(sumM(reach, 0.5), keyD);
    const height = subM(keyTravel, drop);
    const radius = sqrtM(sumM(mulM(edge, edge), mulM(drop, drop)));
    return sumM(atanM(divM(drop, edge)), asinM(divM(height, radius)));
  })();

  const rodFrame = (side: readonly [number, number], way: 1 | -1): readonly [readonly [Measure, Measure, Measure], readonly [Measure, Measure, Measure], readonly [number, number, number]] => [
    [unit(side[0]), unit(taper), unit(side[1])],
    [unit(mulM(-1, side[0], way, taper)), unit(way), unit(mulM(-1, side[1], way, taper))],
    [-side[1] * way, 0, side[0] * way],
  ];

  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {};
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};
  const ports: Record<string, IAutoMoviePartRef> = { base: AutoMovieArchetypePart.ref("frame", "base") };
  const sites: Record<string, IAutoMoviePartRef> = {};
  const frames: Record<string, { ports: Record<string, IAutoMoviePartPort>; sites: Record<string, Site> }> = {
    frame: { ports: { base: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") }, sites: {} },
  };
  const ensure = (n: string) => (frames[n] ??= { ports: {}, sites: {} });
  const add = (owner: string, key: string, matter: ReturnType<typeof AutoMovieArchetypeMatter.weighed>, shape: IAutoMoviePartLeaf["element"]["shape"], frame: ReturnType<typeof AutoMovieArchetypeLocalFrame.quaternion> | ReturnType<typeof AutoMovieArchetypeLocalFrame.facing>, d: number): void => {
    uses[key] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: { ...matter, shape, weight: w(d) },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
    }));
    ensure(owner).ports[`piece:${key}`] = AutoMovieArchetypeLocalFrame.port(frame, "support");
    joins[`mount:${key}`] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(owner, `piece:${key}`), AutoMovieArchetypePart.ref(key, "origin"));
  };
  const addSite = (owner: string, key: string, site: Site): void => {
    ensure(owner).ports[key] = AutoMovieArchetypeLocalFrame.port(site.frame, "support");
    ensure(owner).sites[key] = site;
    ports[key] = AutoMovieArchetypePart.ref(owner, key);
    sites[key] = AutoMovieArchetypePart.ref(owner, key);
  };

  add("frame", "body", { ...BRASS, color: colors.body }, { type: "tube", stations: [{ y: 0, outer: mulM(0.5, bodyDiameter), inner: mulM(0.46, bodyDiameter) }, { y: bodyLength, outer: mulM(0.5, neckDiameter), inner: mulM(0.46, neckDiameter) }] }, AutoMovieArchetypeLocalFrame.quaternion([0, bodyY, 0], [0, 0, 0, 1]), 2792);
  add("frame", "bow", { ...BRASS, color: colors.body }, { type: "torus", radius: bowRadius, tube: mulM(0.5, bodyDiameter), arc: { from: 0, to: 180 } }, AutoMovieArchetypeLocalFrame.facing([0, bodyY, 0], [-1, 0, 0], [0, 0, 1]), 423);
  add("frame", "bell", { ...BRASS, color: colors.bell }, { type: "tube", stations: [{ y: 0, outer: mulM(0.5, bodyDiameter), inner: mulM(0.46, bodyDiameter) }, { y: mulM(0.6, bellLength), outer: mulM(0.5, bodyDiameter), inner: mulM(0.46, bodyDiameter) }, { y: bellLength, outer: mulM(0.5, bellDiameter), inner: mulM(0.46, bellDiameter) }] }, AutoMovieArchetypeLocalFrame.quaternion([0, bodyY, bellZ], [0, 0, 0, 1]), 2792);
  add("frame", "neck", { ...BRASS, color: colors.body }, { type: "tube", stations: [{ y: 0, outer: mulM(0.5, neckDiameter), inner: mulM(0.46, neckDiameter) }, { y: subM(neckLength, bend), outer: mulM(0.5, neckDiameter), inner: mulM(0.46, neckDiameter) }] }, AutoMovieArchetypeLocalFrame.facing([0, neckTop, mulM(-1, bend)], [0, 0, -1], [1, 0, 0]), 2792);
  add("frame", "mouthpiece", { ...PLASTIC, color: colors.mouthpiece }, { type: "tube", stations: [{ y: 0, outer: mulM(0.6, neckDiameter), inner: 0 }, { y: mulM(mouthpieceLen, neckLength), outer: mulM(0.25, neckDiameter), inner: 0 }] }, AutoMovieArchetypeLocalFrame.facing([0, neckTop, mulM(-1, neckLength)], [0, 0, -1], [1, 0, 0]), 1200);
  const ringZ = mulM(-1, sumM(mulM(0.5, sumM(mulM(0.4, bodyDiameter), mulM(0.6, neckDiameter))), mulM(0.4, neckDiameter)));
  add("frame", "strapRing", { ...BRASS, color: colors.body }, { type: "torus", radius: mulM(0.4, neckDiameter), tube: mulM(0.08, neckDiameter) }, AutoMovieArchetypeLocalFrame.facing([0, up(0.6), ringZ], [-1, 0, 0], [0, 1, 0]), 2792);

  addSite("frame", "mouthpiece", AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.facing([0, neckTop, mulM(-1, sumM(1, mouthpieceLen), neckLength)], [0, 0, -1], [1, 0, 0]), material: "plastic" }));
  addSite("frame", "neckStrapRing", AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.facing([0, up(0.6), ringZ], [0, 0, -1], [1, 0, 0]), material: "steel" }));
  addSite("frame", "bell", AutoMovieArchetypeContact.round({ frame: AutoMovieArchetypeLocalFrame.facing([0, sumM(bodyY, bellLength), bellZ], [0, 1, 0], [1, 0, 0]), radius: mulM(0.5, bellDiameter) }));

  const padIds: string[] = [];
  const addKey = (
    kName: string,
    at: readonly [Measure, Measure, Measure],
    rodOut: readonly [Measure, Measure, Measure],
    rodAlong: readonly [Measure, Measure, Measure],
    rodAcross: readonly [number, number, number],
    withHole: boolean,
  ): void => {
    const hName = `${kName}Hinge`;
    const cosT = cosM(swing);
    const sinT = sinM(swing);
    const hingeFrame = AutoMovieArchetypeLocalFrame.facing(at, [subM(0, rodAlong[0]), subM(0, rodAlong[1]), subM(0, rodAlong[2])], rodOut);
    ensure("frame").ports[`joint:${hName}`] = AutoMovieArchetypeLocalFrame.port(hingeFrame, "support");
    ensure(hName).ports.root = AutoMovieArchetypeLocalFrame.port(hingeFrame, "base");
    joins[hName] = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("frame", `joint:${hName}`), AutoMovieArchetypePart.ref(hName, "root"), [0, swing]);
    controls[hName] = { joint: hName };
    const place = (out: Measure, across: Measure): readonly [Measure, Measure, Measure] => [
      sumM(at[0], mulM(out, rodOut[0]), mulM(across, rodAcross[0])),
      sumM(at[1], mulM(out, rodOut[1]), mulM(across, rodAcross[1])),
      sumM(at[2], mulM(out, rodOut[2]), mulM(across, rodAcross[2])),
    ];
    const opened = (out: Measure, across: Measure): readonly [Measure, Measure, Measure] =>
      place(sumM(mulM(out, cosT), mulM(across, sinT)), subM(mulM(across, cosT), mulM(out, sinT)));
    const normal: readonly [Measure, Measure, Measure] = [
      subM(mulM(cosT, rodOut[0]), mulM(sinT, rodAcross[0])),
      subM(mulM(cosT, rodOut[1]), mulM(sinT, rodAcross[1])),
      subM(mulM(cosT, rodOut[2]), mulM(sinT, rodAcross[2])),
    ];
    const contactAlong: readonly [Measure, Measure, Measure] = [
      subM(0, sumM(mulM(sinT, rodOut[0]), mulM(cosT, rodAcross[0]))),
      subM(0, sumM(mulM(sinT, rodOut[1]), mulM(cosT, rodAcross[1]))),
      subM(0, sumM(mulM(sinT, rodOut[2]), mulM(cosT, rodAcross[2]))),
    ];
    const padCenter = opened(subM(mulM(0.5, padT), drop), middle);
    const face = opened(subM(padT, drop), middle);
    add(hName, `${kName}Pad`, { ...BRASS, color: colors.key }, { type: "tube", stations: [{ y: mulM(-0.5, padT), outer: mulM(0.5, keyD), inner: 0 }, { y: mulM(0.5, padT), outer: mulM(0.5, keyD), inner: 0 }] }, AutoMovieArchetypeLocalFrame.facing(padCenter, normal, rodAlong), 2792);
    addSite(hName, kName, AutoMovieArchetypeContact.round({ frame: AutoMovieArchetypeLocalFrame.facing(face, normal, contactAlong), radius: mulM(0.5, keyD), material: "steel" }));
    padIds.push(`${kName}Pad`);
    if (withHole) {
      const holeCenter = place(subM(0, sumM(drop, mulM(0.5, holeDepth))), middle);
      add("frame", `${kName}Hole`, { ...BRASS, color: colors.body }, { type: "tube", stations: [{ y: mulM(-0.5, holeDepth), outer: mulM(0.42, keyD), inner: 0 }, { y: mulM(0.5, holeDepth), outer: mulM(0.42, keyD), inner: 0 }] }, AutoMovieArchetypeLocalFrame.facing(holeCenter, rodOut, rodAcross), 2792);
    }
  };

  const saxKeyShares = SAX_KEYS.map(([kName, defaultShare]) => [
    kName,
    (keyOverrides as Readonly<Record<string, number | undefined>> | undefined)?.[kName] ?? defaultShare,
  ] as const);
  for (const [kName, share] of saxKeyShares) {
    const [rodOut, rodAlong, rodAcross] = rodFrame([0, 1], 1);
    const at: readonly [Measure, Measure, Measure] = [
      pads(reach),
      up(share),
      sumM(mulM(0.5, sumM(mulM(subM(1, share), bodyDiameter), mulM(share, neckDiameter))), rodOutPad),
    ];
    addKey(kName, at, rodOut, rodAlong, rodAcross, true);
  }
  for (const [kName, share, side, way] of SAX_SIDE_KEYS) {
    const [rodOut, rodAlong, rodAcross] = rodFrame(side, way);
    const at: readonly [Measure, Measure, Measure] = [
      mulM(side[0], sumM(mulM(0.5, sumM(mulM(subM(1, share), bodyDiameter), mulM(share, neckDiameter))), rodOutPad)),
      up(share),
      mulM(side[1], sumM(mulM(0.5, sumM(mulM(subM(1, share), bodyDiameter), mulM(share, neckDiameter))), rodOutPad)),
    ];
    addKey(kName, at, rodOut, rodAlong, rodAcross, false);
  }
  addSite("frame", "leftKeys", AutoMovieArchetypeContact.pad({ frame: AutoMovieArchetypeLocalFrame.facing([0, up(0.84), sumM(mulM(0.5, bodyDiameter), keyD)], [0, 0, 1], [1, 0, 0]), width: keyD, depth: sumM(mulM(0.14, bodyLength), keyD), material: "steel" }));
  addSite("frame", "rightKeys", AutoMovieArchetypeContact.pad({ frame: AutoMovieArchetypeLocalFrame.facing([0, up(0.59), sumM(mulM(0.5, bodyDiameter), keyD)], [0, 0, 1], [1, 0, 0]), width: keyD, depth: sumM(mulM(0.14, bodyLength), keyD), material: "steel" }));

  const saxFixed: Partial<Record<"bodyLength" | "bodyDiameter" | "neckDiameter" | "neckLength" | "bellDiameter" | "bellLength" | "keyDiameter", number>> = {};
  if (typeof bodyLength === "number") saxFixed.bodyLength = bodyLength;
  if (typeof bodyDiameter === "number") saxFixed.bodyDiameter = bodyDiameter;
  if (typeof neckDiameter === "number") saxFixed.neckDiameter = neckDiameter;
  if (typeof neckLength === "number") saxFixed.neckLength = neckLength;
  if (typeof bellDiameter === "number") saxFixed.bellDiameter = bellDiameter;
  if (typeof bellLength === "number") saxFixed.bellLength = bellLength;
  if (typeof keyD === "number") saxFixed.keyDiameter = keyD;
  for (const [n, f] of Object.entries(frames)) uses[n] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(f.ports, f.sites));
  return AutoMovieArchetypePart.assemble({
    ...(Object.keys(saxFixed).length === 7
      ? {
          draw: AutoMovieArchetypeDraw.draw<"bodyLength" | "bodyDiameter" | "neckDiameter" | "neckLength" | "bellDiameter" | "bellLength" | "keyDiameter">({
            family: "windInstrument",
            units: { bodyLength: "m", bodyDiameter: "m", neckDiameter: "m", neckLength: "m", bellDiameter: "m", bellLength: "m", keyDiameter: "m" },
            fixed: saxFixed,
            constraints: [
              AutoMovieArchetypeDraw.constraint({
                terms: { bodyDiameter: 1, neckDiameter: -1 },
                minimum: 0,
                reason: "The wall is thick enough at the neck to root what stands on the body.",
              }),
              AutoMovieArchetypeDraw.constraint({
                terms: { bellDiameter: 1, bodyDiameter: -1 },
                minimum: 0,
                reason: "The bow to the bell turns wider than the body's radius.",
              }),
              ...saxKeyShares.map(([, share]) => AutoMovieArchetypeDraw.constraint({
                terms: { bodyLength: share, bellLength: -1, keyDiameter: -0.5 },
                minimum: 0,
                reason: "The keys lie above the bell.",
              })),
              AutoMovieArchetypeDraw.constraint({
                terms: { neckLength: neckBend, neckDiameter: -0.5 },
                minimum: 0,
                reason: "The neck bends wider than its own radius.",
              }),
            ],
          }),
        }
      : {}),
    base: "frame", uses, joins, ports, sites, controls,
    relations: [
      { type: "apart", things: padIds, from: padIds },
      { type: "apart", things: padIds, from: ["body", "bell"] },
    ],
    ...(kg === undefined ? {} : { totalKg: kg }),
  });
}

function declareTrumpet(
  params: AutoMovieArchetypeWindInstrument.IPartParams<"trumpet">,
  colors: AutoMovieArchetypeWindInstrument.IColors["trumpet"],
): IAutoMoviePartAssembly {
  const b = params.build?.trumpet;
  const bendShare = b?.bend ?? 2;
  const slideShare = b?.slide ?? 0.6;
  const drawShare = b?.draw ?? 2;
  const rearShare = b?.rear ?? 0.2;
  const mpLenShare = b?.mouthpiece?.length ?? 5;
  const capLenShare = b?.valve?.cap?.length ?? 0.1;
  const buttonHShare = b?.valve?.button?.height ?? 0.2;
  const length: Measure = params.length ?? 0.48;
  const tubeD: Measure = params.tubeDiameter ?? 0.012;
  const bellD: Measure = params.bellDiameter ?? 0.123;
  const bellLen: Measure = params.bellLength ?? 0.2;
  const valveD: Measure = params.valveDiameter ?? 0.02;
  const valveH: Measure = params.valveHeight ?? 0.09;
  const valveSp: Measure = params.valveSpacing ?? 0.027;
  const valveTr: Measure = params.valveTravel ?? 0.017;
  const overridden: boolean = Object.entries(params).some(([key, value]) =>
    key !== "kind" && key !== "colors" && value !== undefined);
  const kg: number | undefined = params.kg ?? (overridden ? undefined : 1.1);
  const w = (d: number) => (kg === undefined ? { type: "density" as const, kgPerM3: d } : { type: "allocated" as const, density: d });

  const cap = AutoMovieArchetypeMeasure.product([capLenShare, valveD]);
  const casingTop = AutoMovieArchetypeMeasure.sum([cap, valveH]);
  const midY = AutoMovieArchetypeMeasure.sum([cap, AutoMovieArchetypeMeasure.product([0.5, valveH])]);
  const bend = AutoMovieArchetypeMeasure.product([bendShare, tubeD]);
  const upper = AutoMovieArchetypeMeasure.sum([midY, bend]);
  const lower = AutoMovieArchetypeMeasure.difference(midY, bend);
  const leftX = AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([valveD, tubeD])]);
  const rightX = AutoMovieArchetypeMeasure.product([-1, leftX]);
  const frontZ = AutoMovieArchetypeMeasure.product([0.5, length]);
  const pipeStart = AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.product([-0.5, length]), AutoMovieArchetypeMeasure.product([mpLenShare, tubeD])]);
  const tuningZ = AutoMovieArchetypeMeasure.difference(frontZ, AutoMovieArchetypeMeasure.product([slideShare, bellLen]));
  const draught = AutoMovieArchetypeMeasure.product([drawShare, tubeD]);
  const rearZ = AutoMovieArchetypeMeasure.product([-rearShare, length]);
  const bellZ = AutoMovieArchetypeMeasure.difference(frontZ, bellLen);
  const buttonFoot = AutoMovieArchetypeMeasure.sum([casingTop, cap, valveTr]);
  const buttonH = AutoMovieArchetypeMeasure.product([buttonHShare, valveD]);
  const buttonTop = AutoMovieArchetypeMeasure.sum([buttonFoot, buttonH]);

  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {};
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};
  const ports: Record<string, IAutoMoviePartRef> = { base: AutoMovieArchetypePart.ref("body", "base") };
  const sites: Record<string, IAutoMoviePartRef> = {};
  const frames: Record<string, { ports: Record<string, IAutoMoviePartPort>; sites: Record<string, Site> }> = {
    body: { ports: { base: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") }, sites: {} },
  };
  const ensure = (n: string) => (frames[n] ??= { ports: {}, sites: {} });
  const add = (owner: string, key: string, color: string, shape: IAutoMoviePartLeaf["element"]["shape"], frame: ReturnType<typeof AutoMovieArchetypeLocalFrame.quaternion> | ReturnType<typeof AutoMovieArchetypeLocalFrame.facing>): void => {
    uses[key] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: { ...BRASS, color, shape, weight: w(6370) },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
    }));
    ensure(owner).ports[`piece:${key}`] = AutoMovieArchetypeLocalFrame.port(frame, "support");
    joins[`mount:${key}`] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(owner, `piece:${key}`), AutoMovieArchetypePart.ref(key, "origin"));
  };
  const addRun = (owner: string, key: string, x: Measure, y: Measure, z0: Measure, z1: Measure, r: Measure = AutoMovieArchetypeMeasure.product([0.5, tubeD])): void => {
    const len = AutoMovieArchetypeMeasure.difference(z1, z0);
    add(owner, key, colors.body, { type: "tube", stations: [{ y: AutoMovieArchetypeMeasure.product([-0.5, len]), outer: r, inner: AutoMovieArchetypeMeasure.product([0.84, r]) }, { y: AutoMovieArchetypeMeasure.product([0.5, len]), outer: r, inner: AutoMovieArchetypeMeasure.product([0.84, r]) }] }, AutoMovieArchetypeLocalFrame.facing([x, y, AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([z0, z1])])], [0, 0, 1], [1, 0, 0]));
  };
  const addSite = (owner: string, key: string, site: Site): void => {
    ensure(owner).ports[key] = AutoMovieArchetypeLocalFrame.port(site.frame, "support");
    ensure(owner).sites[key] = site;
    ports[key] = AutoMovieArchetypePart.ref(owner, key);
    sites[key] = AutoMovieArchetypePart.ref(owner, key);
  };

  addRun("body", "leadPipe", rightX, upper, pipeStart, tuningZ);
  addRun("body", "leadReturn", rightX, lower, valveSp, tuningZ);
  addRun("body", "bellFeed", leftX, lower, rearZ, AutoMovieArchetypeMeasure.product([-1, valveSp]));
  add("body", "bellBow", colors.body, { type: "torus", radius: bend, tube: AutoMovieArchetypeMeasure.product([0.5, tubeD]), arc: { from: 0, to: 180 } }, AutoMovieArchetypeLocalFrame.facing([leftX, upper, rearZ], [-1, 0, 0], [0, -1, 0]));
  addRun("body", "bellTail", leftX, upper, rearZ, bellZ);
  add("body", "bell", colors.bell, { type: "tube", stations: [{ y: 0, outer: AutoMovieArchetypeMeasure.product([0.5, tubeD]), inner: AutoMovieArchetypeMeasure.product([0.42, tubeD]) }, { y: bellLen, outer: AutoMovieArchetypeMeasure.product([0.5, bellD]), inner: AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.product([0.5, bellD]), AutoMovieArchetypeMeasure.product([0.08, tubeD])) }] }, AutoMovieArchetypeLocalFrame.facing([leftX, upper, bellZ], [0, 0, 1], [1, 0, 0]));
  add("body", "mouthpiece", colors.mouthpiece, { type: "tube", stations: [{ y: 0, outer: AutoMovieArchetypeMeasure.product([0.6, tubeD]), inner: 0 }, { y: AutoMovieArchetypeMeasure.product([5, tubeD]), outer: AutoMovieArchetypeMeasure.product([1.15, tubeD]), inner: AutoMovieArchetypeMeasure.product([0.7, tubeD]) }] }, AutoMovieArchetypeLocalFrame.facing([rightX, upper, pipeStart], [0, 0, -1], [1, 0, 0]));

  const slideFrame = AutoMovieArchetypeLocalFrame.facing([rightX, midY, tuningZ], [0, 0, 1], [1, 0, 0]);
  ensure("body").ports["joint:tuningSlide"] = AutoMovieArchetypeLocalFrame.port(slideFrame, "support");
  ensure("tuningSlideCarrier").ports.root = AutoMovieArchetypeLocalFrame.port(slideFrame, "base");
  joins.tuningSlide = AutoMovieArchetypePart.slide(AutoMovieArchetypePart.ref("body", "joint:tuningSlide"), AutoMovieArchetypePart.ref("tuningSlideCarrier", "root"), [0, draught]);
  controls.tuningSlide = { joint: "tuningSlide" };
  add("tuningSlideCarrier", "tuningSlide", colors.body, { type: "torus", radius: bend, tube: AutoMovieArchetypeMeasure.product([0.5, tubeD]), arc: { from: 0, to: 180 } }, AutoMovieArchetypeLocalFrame.facing([rightX, upper, tuningZ], [1, 0, 0], [0, -1, 0]));
  addRun("tuningSlideCarrier", "tuningLegUpper", rightX, upper, AutoMovieArchetypeMeasure.difference(tuningZ, draught), tuningZ, AutoMovieArchetypeMeasure.product([0.42, tubeD]));
  addRun("tuningSlideCarrier", "tuningLegLower", rightX, lower, AutoMovieArchetypeMeasure.difference(tuningZ, draught), tuningZ, AutoMovieArchetypeMeasure.product([0.42, tubeD]));

  for (const [id, place] of [["valve1", -1], ["valve2", 0], ["valve3", 1]] as const) {
    const vz = AutoMovieArchetypeMeasure.product([place, valveSp]);
    const vf = AutoMovieArchetypeLocalFrame.facing([0, buttonTop, vz], [0, -1, 0], [1, 0, 0]);
    ensure("body").ports[`joint:${id}Slide`] = AutoMovieArchetypeLocalFrame.port(vf, "support");
    ensure(id).ports.root = AutoMovieArchetypeLocalFrame.port(vf, "base");
    joins[`${id}Slide`] = AutoMovieArchetypePart.slide(AutoMovieArchetypePart.ref("body", `joint:${id}Slide`), AutoMovieArchetypePart.ref(id, "root"), [0, valveTr]);
    controls[id] = { joint: `${id}Slide` };
    add("body", `${id}Casing`, colors.body, { type: "tube", stations: [{ y: 0, outer: AutoMovieArchetypeMeasure.product([0.5, valveD]), inner: AutoMovieArchetypeMeasure.product([0.42, valveD]) }, { y: valveH, outer: AutoMovieArchetypeMeasure.product([0.5, valveD]), inner: AutoMovieArchetypeMeasure.product([0.42, valveD]) }] }, AutoMovieArchetypeLocalFrame.quaternion([0, cap, vz], [0, 0, 0, 1]));
    add("body", `${id}BottomCap`, colors.body, { type: "tube", stations: [{ y: 0, outer: AutoMovieArchetypeMeasure.product([0.52, valveD]), inner: 0 }, { y: cap, outer: AutoMovieArchetypeMeasure.product([0.52, valveD]), inner: 0 }] }, AutoMovieArchetypeLocalFrame.quaternion([0, 0, vz], [0, 0, 0, 1]));
    add("body", `${id}TopCap`, colors.body, { type: "tube", stations: [{ y: 0, outer: AutoMovieArchetypeMeasure.product([0.52, valveD]), inner: AutoMovieArchetypeMeasure.product([0.2, valveD]) }, { y: cap, outer: AutoMovieArchetypeMeasure.product([0.52, valveD]), inner: AutoMovieArchetypeMeasure.product([0.2, valveD]) }] }, AutoMovieArchetypeLocalFrame.quaternion([0, casingTop, vz], [0, 0, 0, 1]));
    add(id, `${id}Piston`, colors.piston, { type: "tube", stations: [{ y: 0, outer: AutoMovieArchetypeMeasure.product([0.4, valveD]), inner: 0 }, { y: AutoMovieArchetypeMeasure.difference(valveH, valveTr), outer: AutoMovieArchetypeMeasure.product([0.4, valveD]), inner: 0 }] }, AutoMovieArchetypeLocalFrame.quaternion([0, AutoMovieArchetypeMeasure.sum([cap, valveTr]), vz], [0, 0, 0, 1]));
    add(id, `${id}Stem`, colors.piston, { type: "tube", stations: [{ y: 0, outer: AutoMovieArchetypeMeasure.product([0.15, valveD]), inner: 0 }, { y: AutoMovieArchetypeMeasure.sum([cap, valveTr]), outer: AutoMovieArchetypeMeasure.product([0.15, valveD]), inner: 0 }] }, AutoMovieArchetypeLocalFrame.quaternion([0, casingTop, vz], [0, 0, 0, 1]));
    add(id, `${id}Button`, colors.button, { type: "tube", stations: [{ y: 0, outer: AutoMovieArchetypeMeasure.product([0.45, valveD]), inner: 0 }, { y: buttonH, outer: AutoMovieArchetypeMeasure.product([0.45, valveD]), inner: 0 }] }, AutoMovieArchetypeLocalFrame.quaternion([0, buttonFoot, vz], [0, 0, 0, 1]));
    addSite(id, id, AutoMovieArchetypeContact.round({ frame: AutoMovieArchetypeLocalFrame.facing([0, buttonTop, vz], [0, 1, 0], [1, 0, 0]), radius: AutoMovieArchetypeMeasure.product([0.45, valveD]), material: "steel" }));
  }

  addSite("body", "mouthpiece", AutoMovieArchetypeContact.round({ frame: AutoMovieArchetypeLocalFrame.facing([rightX, upper, AutoMovieArchetypeMeasure.product([-0.5, length])], [0, 0, -1], [1, 0, 0]), radius: AutoMovieArchetypeMeasure.product([1.15, tubeD]), material: "steel" }));
  addSite("body", "leftGrip", AutoMovieArchetypeContact.grip({ frame: AutoMovieArchetypeLocalFrame.facing([0, midY, 0], [1, 0, 0], [0, 1, 0]), length: valveH, radius: AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.product([0.5, valveD]), tubeD]), material: "steel" }));
  addSite("body", "bell", AutoMovieArchetypeContact.round({ frame: AutoMovieArchetypeLocalFrame.facing([leftX, upper, frontZ], [0, 0, 1], [1, 0, 0]), radius: AutoMovieArchetypeMeasure.product([0.5, bellD]) }));
  addSite("valve2", "rightGrip", AutoMovieArchetypeContact.pad({ frame: AutoMovieArchetypeLocalFrame.facing([0, buttonTop, 0], [0, 1, 0], [1, 0, 0]), width: AutoMovieArchetypeMeasure.product([0.9, valveD]), depth: AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.product([2, valveSp]), AutoMovieArchetypeMeasure.product([0.9, valveD])]), material: "steel" }));

  const trumpetFixed: Partial<Record<"length" | "tubeDiameter" | "bellLength" | "valveDiameter" | "valveHeight" | "valveSpacing" | "valveTravel", number>> = {};
  if (typeof length === "number") trumpetFixed.length = length;
  if (typeof tubeD === "number") trumpetFixed.tubeDiameter = tubeD;
  if (typeof bellLen === "number") trumpetFixed.bellLength = bellLen;
  if (typeof valveD === "number") trumpetFixed.valveDiameter = valveD;
  if (typeof valveH === "number") trumpetFixed.valveHeight = valveH;
  if (typeof valveSp === "number") trumpetFixed.valveSpacing = valveSp;
  if (typeof valveTr === "number") trumpetFixed.valveTravel = valveTr;
  for (const [n, f] of Object.entries(frames)) uses[n] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(f.ports, f.sites));
  return AutoMovieArchetypePart.assemble({
    ...(Object.keys(trumpetFixed).length === 7
      ? {
          draw: AutoMovieArchetypeDraw.draw<"length" | "tubeDiameter" | "bellLength" | "valveDiameter" | "valveHeight" | "valveSpacing" | "valveTravel">({
            family: "windInstrument",
            units: { length: "m", tubeDiameter: "m", bellLength: "m", valveDiameter: "m", valveHeight: "m", valveSpacing: "m", valveTravel: "m" },
            fixed: trumpetFixed,
            constraints: [
              AutoMovieArchetypeDraw.constraint({
                terms: { length: 0.5, bellLength: -1, valveSpacing: -1, valveDiameter: -0.5 },
                minimum: 0,
                reason: "The valves fit behind the bell.",
              }),
              AutoMovieArchetypeDraw.constraint({
                terms: { valveHeight: 1, valveTravel: -2 },
                minimum: 0,
                reason: "A pressed piston stays guided in its casing.",
              }),
              AutoMovieArchetypeDraw.constraint({
                terms: { valveHeight: 0.5, tubeDiameter: -(bendShare + 0.5) },
                minimum: 0,
                reason: "The tubes meet the valves between their caps.",
              }),
              AutoMovieArchetypeDraw.constraint({
                terms: { length: 0.5 - rearShare, tubeDiameter: -(mpLenShare + bendShare + 0.5) },
                minimum: 0,
                reason: "The bell's rear bend stays ahead of the mouthpiece.",
              }),
            ],
          }),
        }
      : {}),
    base: "body", uses, joins, ports, sites, controls,
    relations: [
      { type: "apart", things: ["valve1TopCap", "valve1BottomCap", "valve2TopCap", "valve2BottomCap", "valve3TopCap", "valve3BottomCap"], from: ["valve1TopCap", "valve1BottomCap", "valve2TopCap", "valve2BottomCap", "valve3TopCap", "valve3BottomCap"] },
      { type: "apart", things: ["tuningSlide"], from: ["bell"] },
    ],
    ...(kg === undefined ? {} : { totalKg: kg }),
  });
}
