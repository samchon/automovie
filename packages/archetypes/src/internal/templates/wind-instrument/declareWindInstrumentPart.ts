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
  const assembly = (() => {
    switch (params.kind) {
      case "flute": return declareFlute(params);
      case "saxophone": return declareSaxophone(params);
      case "trumpet": return declareTrumpet(params);
    }
  })();
  return withWindKindCheck(params, assembly);
}

function declareFlute(params: AutoMovieArchetypeWindInstrument.IPartParams<"flute">): IAutoMoviePartAssembly {
  const b = params.build?.flute;
  const keyOverrides = b?.keys;
  const padTShare = b?.pad?.thickness ?? 0.25;
  const lipAt = b?.lip?.at ?? 0.3;
  const lipWidth = b?.lip?.width ?? 1.2;
  const lipHeight = b?.lip?.height ?? 0.15;
  const lipHole = b?.lip?.hole ?? 0.4;
  const lipDepth = b?.lip?.depth ?? 0.03;
  const length: Measure = params.length ?? 0.66;
  const diameter: Measure = params.diameter ?? 0.019;
  const keyD: Measure = params.keyDiameter ?? 0.017;
  const keyTravel: Measure = params.keyTravel ?? 0.003;
  const kg: number = params.kg ?? 0.4;
  const w = (d: number) => ({ type: "allocated" as const, density: d });
  const along = (s: number): Measure => AutoMovieArchetypeMeasure.product([s, length]);
  const wide = (s: number): Measure => AutoMovieArchetypeMeasure.product([s, diameter]);
  const axisY = wide(0.5 * 1.12);
  const topY = wide(0.5 * 1.12 + 0.5);
  const padT = wide(padTShare);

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
      element: { ...matter, shape: { type: "tube", stations: [{ y: AutoMovieArchetypeMeasure.product([-0.5, len]), outer: r, inner }, { y: AutoMovieArchetypeMeasure.product([0.5, len]), outer: r, inner }] }, weight: w(d) },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
    }));
    ensure(owner).ports[`piece:${key}`] = AutoMovieArchetypeLocalFrame.port(frame, "support");
    joins[key] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(owner, `piece:${key}`), AutoMovieArchetypePart.ref(key, "origin"));
  };
  const addSite = (owner: string, key: string, site: Site): void => {
    ensure(owner).ports[key] = AutoMovieArchetypeLocalFrame.port(site.frame, "support");
    ensure(owner).sites[key] = site;
    ports[key] = AutoMovieArchetypePart.ref(owner, key);
    sites[key] = AutoMovieArchetypePart.ref(owner, key);
  };

  addRod("body", "tube", STEEL, wide(0.5), wide(0.45), length, AutoMovieArchetypeLocalFrame.facing([0, axisY, 0], [1, 0, 0], [0, 1, 0]), 6384);
  for (const [key, at] of [["headRing", 0.18], ["footRing", -0.33], ["crown", 0.48]] as const) {
    addRod("body", key, STEEL, wide(0.56), wide(0.5), along(0.02), AutoMovieArchetypeLocalFrame.facing([along(at + 0.01), axisY, 0], [1, 0, 0], [0, 1, 0]), 6384);
  }
  addRod("body", "lipPlate", STEEL, wide(0.5 * lipWidth), wide(0.5 * lipHole), wide(lipHeight), AutoMovieArchetypeLocalFrame.quaternion([along(lipAt), AutoMovieArchetypeMeasure.sum([topY, wide(0.5 * lipHeight)]), 0], [0, 0, 0, 1]), 6384);
  addRod("body", "embouchureHole", RUBBER, wide(0.5 * lipHole), 0, wide(lipDepth), AutoMovieArchetypeLocalFrame.quaternion([along(lipAt), AutoMovieArchetypeMeasure.sum([topY, wide(0.5 * lipDepth)]), 0], [0, 0, 0, 1]), 1200);
  addSite("body", "embouchure", AutoMovieArchetypeContact.round({ frame: AutoMovieArchetypeLocalFrame.facing([along(lipAt), AutoMovieArchetypeMeasure.sum([topY, wide(lipHeight)]), 0], [0, 1, 0], [1, 0, 0]), radius: wide(0.5 * lipHole), material: "steel" }));

  const swingMax = AutoMovieArchetypeMeasure.asin(AutoMovieArchetypeMeasure.ratio(keyTravel, AutoMovieArchetypeMeasure.product([0.6, keyD])));
  for (const [kName, defaultShare] of FLUTE_KEYS) {
    const share = (keyOverrides as Readonly<Record<string, number | undefined>> | undefined)?.[kName] ?? defaultShare;
    const hName = `${kName}Hinge`;
    const kx = along(share);
    const kz = AutoMovieArchetypeMeasure.product([-0.6, keyD]);
    const ky = AutoMovieArchetypeMeasure.sum([topY, wide(0.12)]);
    const f = AutoMovieArchetypeLocalFrame.facing([kx, ky, kz], [-1, 0, 0], [0, 0, 1]);
    ensure("body").ports[`joint:${hName}`] = AutoMovieArchetypeLocalFrame.port(f, "support");
    ensure(hName).ports.root = AutoMovieArchetypeLocalFrame.port(f, "base");
    joins[hName] = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", `joint:${hName}`), AutoMovieArchetypePart.ref(hName, "root"), [0, swingMax]);
    controls[hName] = { joint: hName };
    addRod("body", `${kName}Hole`, RUBBER, AutoMovieArchetypeMeasure.product([0.5, keyD]), 0, wide(0.06), AutoMovieArchetypeLocalFrame.quaternion([kx, AutoMovieArchetypeMeasure.sum([topY, wide(0.03)]), 0], [0, 0, 0, 1]), 1200);
    addRod(hName, `${kName}Pad`, STEEL, AutoMovieArchetypeMeasure.product([0.5, keyD]), 0, padT, AutoMovieArchetypeLocalFrame.quaternion([kx, ky, 0], [0, 0, 0, 1]), 6384);
    addSite(hName, kName, AutoMovieArchetypeContact.round({ frame: AutoMovieArchetypeLocalFrame.facing([kx, AutoMovieArchetypeMeasure.sum([ky, padT]), 0], [0, 1, 0], [1, 0, 0]), radius: AutoMovieArchetypeMeasure.product([0.5, keyD]), material: "steel" }));
  }
  addSite("body", "leftKeyRow", AutoMovieArchetypeContact.pad({ frame: AutoMovieArchetypeLocalFrame.facing([along(0.06), AutoMovieArchetypeMeasure.sum([topY, wide(0.12), padT]), 0], [0, 1, 0], [1, 0, 0]), width: AutoMovieArchetypeMeasure.sum([along(0.14), keyD]), depth: keyD, material: "steel" }));
  addSite("body", "rightKeyRow", AutoMovieArchetypeContact.pad({ frame: AutoMovieArchetypeLocalFrame.facing([along(-0.21), AutoMovieArchetypeMeasure.sum([topY, wide(0.12), padT]), 0], [0, 1, 0], [1, 0, 0]), width: AutoMovieArchetypeMeasure.sum([along(0.14), keyD]), depth: keyD, material: "steel" }));

  const fluteFixed: Partial<Record<"diameter" | "keyDiameter" | "keyTravel", number>> = {};
  if (typeof diameter === "number") fluteFixed.diameter = diameter;
  if (typeof keyD === "number") fluteFixed.keyDiameter = keyD;
  if (typeof keyTravel === "number") fluteFixed.keyTravel = keyTravel;
  for (const [n, f] of Object.entries(frames)) uses[n] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(f.ports, f.sites));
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
    base: "body", uses, joins, ports, sites, controls, totalKg: kg,
  });
}

function declareSaxophone(params: AutoMovieArchetypeWindInstrument.IPartParams<"saxophone">): IAutoMoviePartAssembly {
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
  const kg: number = params.kg ?? 2.5;
  const w = (d: number) => ({ type: "allocated" as const, density: d });

  const bowRadius = AutoMovieArchetypeMeasure.product([0.25, AutoMovieArchetypeMeasure.sum([bodyDiameter, bellDiameter])]);
  const bellZ = AutoMovieArchetypeMeasure.product([2, bowRadius]);
  const bodyY = AutoMovieArchetypeMeasure.sum([bowRadius, AutoMovieArchetypeMeasure.product([0.5, bodyDiameter])]);
  const up = (s: number): Measure => AutoMovieArchetypeMeasure.sum([bodyY, AutoMovieArchetypeMeasure.product([s, bodyLength])]);
  const bend = AutoMovieArchetypeMeasure.product([neckBend, neckLength]);
  const neckTop = AutoMovieArchetypeMeasure.sum([up(1), bend]);

  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {};
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};
  const ports: Record<string, IAutoMoviePartRef> = { base: AutoMovieArchetypePart.ref("body", "base") };
  const sites: Record<string, IAutoMoviePartRef> = {};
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
  const addSite = (owner: string, key: string, site: Site): void => {
    ensure(owner).ports[key] = AutoMovieArchetypeLocalFrame.port(site.frame, "support");
    ensure(owner).sites[key] = site;
    ports[key] = AutoMovieArchetypePart.ref(owner, key);
    sites[key] = AutoMovieArchetypePart.ref(owner, key);
  };

  add("body", "body", BRASS, { type: "tube", stations: [{ y: 0, outer: AutoMovieArchetypeMeasure.product([0.5, bodyDiameter]), inner: AutoMovieArchetypeMeasure.product([0.46, bodyDiameter]) }, { y: bodyLength, outer: AutoMovieArchetypeMeasure.product([0.5, neckDiameter]), inner: AutoMovieArchetypeMeasure.product([0.46, neckDiameter]) }] }, AutoMovieArchetypeLocalFrame.quaternion([0, bodyY, 0], [0, 0, 0, 1]), 2792);
  add("body", "bow", BRASS, { type: "torus", radius: bowRadius, tube: AutoMovieArchetypeMeasure.product([0.5, bodyDiameter]), arc: { from: 0, to: 180 } }, AutoMovieArchetypeLocalFrame.facing([0, bodyY, 0], [-1, 0, 0], [0, 0, 1]), 2792);
  add("body", "bell", BRASS, { type: "tube", stations: [{ y: 0, outer: AutoMovieArchetypeMeasure.product([0.5, bodyDiameter]), inner: AutoMovieArchetypeMeasure.product([0.46, bodyDiameter]) }, { y: AutoMovieArchetypeMeasure.product([0.6, bellLength]), outer: AutoMovieArchetypeMeasure.product([0.5, bodyDiameter]), inner: AutoMovieArchetypeMeasure.product([0.46, bodyDiameter]) }, { y: bellLength, outer: AutoMovieArchetypeMeasure.product([0.5, bellDiameter]), inner: AutoMovieArchetypeMeasure.product([0.46, bellDiameter]) }] }, AutoMovieArchetypeLocalFrame.quaternion([0, bodyY, bellZ], [0, 0, 0, 1]), 2792);
  add("body", "neck", BRASS, { type: "tube", stations: [{ y: 0, outer: AutoMovieArchetypeMeasure.product([0.5, neckDiameter]), inner: AutoMovieArchetypeMeasure.product([0.46, neckDiameter]) }, { y: AutoMovieArchetypeMeasure.difference(neckLength, bend), outer: AutoMovieArchetypeMeasure.product([0.5, neckDiameter]), inner: AutoMovieArchetypeMeasure.product([0.46, neckDiameter]) }] }, AutoMovieArchetypeLocalFrame.facing([0, neckTop, AutoMovieArchetypeMeasure.product([-1, bend])], [0, 0, -1], [1, 0, 0]), 2792);
  add("body", "mouthpiece", PLASTIC, { type: "tube", stations: [{ y: 0, outer: AutoMovieArchetypeMeasure.product([0.6, neckDiameter]), inner: 0 }, { y: AutoMovieArchetypeMeasure.product([mouthpieceLen, neckLength]), outer: AutoMovieArchetypeMeasure.product([0.25, neckDiameter]), inner: 0 }] }, AutoMovieArchetypeLocalFrame.facing([0, neckTop, AutoMovieArchetypeMeasure.product([-1, neckLength])], [0, 0, -1], [1, 0, 0]), 1200);
  const ringZ = AutoMovieArchetypeMeasure.product([-1, AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.product([0.4, bodyDiameter]), AutoMovieArchetypeMeasure.product([0.6, neckDiameter])])]), AutoMovieArchetypeMeasure.product([0.4, neckDiameter])])]);
  add("body", "strapRing", BRASS, { type: "torus", radius: AutoMovieArchetypeMeasure.product([0.4, neckDiameter]), tube: AutoMovieArchetypeMeasure.product([0.08, neckDiameter]) }, AutoMovieArchetypeLocalFrame.facing([0, up(0.6), ringZ], [-1, 0, 0], [0, 1, 0]), 2792);

  addSite("body", "mouthpiece", AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.facing([0, neckTop, AutoMovieArchetypeMeasure.product([-(1 + mouthpieceLen), neckLength])], [0, 0, -1], [1, 0, 0]), material: "plastic" }));
  addSite("body", "neckStrapRing", AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.facing([0, up(0.6), ringZ], [0, 0, -1], [1, 0, 0]), material: "steel" }));
  addSite("body", "bell", AutoMovieArchetypeContact.round({ frame: AutoMovieArchetypeLocalFrame.facing([0, AutoMovieArchetypeMeasure.sum([bodyY, bellLength]), bellZ], [0, 1, 0], [1, 0, 0]), radius: AutoMovieArchetypeMeasure.product([0.5, bellDiameter]) }));

  const swingMax = AutoMovieArchetypeMeasure.asin(AutoMovieArchetypeMeasure.ratio(keyTravel, AutoMovieArchetypeMeasure.product([0.6, keyD])));
  const padT = AutoMovieArchetypeMeasure.product([0.4, keyD]);
  const saxKeyShares = SAX_KEYS.map(([kName, defaultShare]) => [
    kName,
    (keyOverrides as Readonly<Record<string, number | undefined>> | undefined)?.[kName] ?? defaultShare,
  ] as const);
  for (const [kName, share] of saxKeyShares) {
    const hName = `${kName}Hinge`;
    const r = AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.product([1 - share, bodyDiameter]), AutoMovieArchetypeMeasure.product([share, neckDiameter])])]);
    const ky = up(share);
    const kz = AutoMovieArchetypeMeasure.sum([r, AutoMovieArchetypeMeasure.product([0.2, keyD])]);
    const f = AutoMovieArchetypeLocalFrame.facing([0, ky, kz], [0, 1, 0], [1, 0, 0]);
    ensure("body").ports[`joint:${hName}`] = AutoMovieArchetypeLocalFrame.port(f, "support");
    ensure(hName).ports.root = AutoMovieArchetypeLocalFrame.port(f, "base");
    joins[hName] = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", `joint:${hName}`), AutoMovieArchetypePart.ref(hName, "root"), [0, swingMax]);
    controls[hName] = { joint: hName };
    add("body", `${kName}Hole`, RUBBER, { type: "tube", stations: [{ y: AutoMovieArchetypeMeasure.product([-0.03, bodyDiameter]), outer: AutoMovieArchetypeMeasure.product([0.5, keyD]), inner: 0 }, { y: AutoMovieArchetypeMeasure.product([0.03, bodyDiameter]), outer: AutoMovieArchetypeMeasure.product([0.5, keyD]), inner: 0 }] }, AutoMovieArchetypeLocalFrame.facing([0, ky, r], [0, 0, 1], [1, 0, 0]), 1200);
    add(hName, `${kName}Pad`, BRASS, { type: "tube", stations: [{ y: AutoMovieArchetypeMeasure.product([-0.5, padT]), outer: AutoMovieArchetypeMeasure.product([0.5, keyD]), inner: 0 }, { y: AutoMovieArchetypeMeasure.product([0.5, padT]), outer: AutoMovieArchetypeMeasure.product([0.5, keyD]), inner: 0 }] }, AutoMovieArchetypeLocalFrame.facing([0, ky, kz], [0, 0, 1], [1, 0, 0]), 2792);
    addSite(hName, kName, AutoMovieArchetypeContact.round({ frame: AutoMovieArchetypeLocalFrame.facing([0, ky, AutoMovieArchetypeMeasure.sum([kz, padT])], [0, 0, 1], [1, 0, 0]), radius: AutoMovieArchetypeMeasure.product([0.5, keyD]), material: "steel" }));
  }
  addSite("body", "leftKeys", AutoMovieArchetypeContact.pad({ frame: AutoMovieArchetypeLocalFrame.facing([0, up(0.84), AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.product([0.5, bodyDiameter]), keyD])], [0, 0, 1], [1, 0, 0]), width: keyD, depth: AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.product([0.14, bodyLength]), keyD]), material: "steel" }));
  addSite("body", "rightKeys", AutoMovieArchetypeContact.pad({ frame: AutoMovieArchetypeLocalFrame.facing([0, up(0.59), AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.product([0.5, bodyDiameter]), keyD])], [0, 0, 1], [1, 0, 0]), width: keyD, depth: AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.product([0.14, bodyLength]), keyD]), material: "steel" }));

  const lowestSaxKey = Math.min(...saxKeyShares.map(([, share]) => share));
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
              AutoMovieArchetypeDraw.constraint({
                terms: { bodyLength: lowestSaxKey, bellLength: -1, keyDiameter: -0.5 },
                minimum: 0,
                reason: "The keys lie above the bell.",
              }),
              AutoMovieArchetypeDraw.constraint({
                terms: { neckLength: neckBend, neckDiameter: -0.5 },
                minimum: 0,
                reason: "The neck bends wider than its own radius.",
              }),
            ],
          }),
        }
      : {}),
    base: "body", uses, joins, ports, sites, controls, totalKg: kg,
  });
}

function declareTrumpet(params: AutoMovieArchetypeWindInstrument.IPartParams<"trumpet">): IAutoMoviePartAssembly {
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
  const kg: number = params.kg ?? 1.1;
  const w = (d: number) => ({ type: "allocated" as const, density: d });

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
  const add = (owner: string, key: string, shape: IAutoMoviePartLeaf["element"]["shape"], frame: ReturnType<typeof AutoMovieArchetypeLocalFrame.quaternion> | ReturnType<typeof AutoMovieArchetypeLocalFrame.facing>): void => {
    uses[key] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: { ...BRASS, shape, weight: w(7173) },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
    }));
    ensure(owner).ports[`piece:${key}`] = AutoMovieArchetypeLocalFrame.port(frame, "support");
    joins[key] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(owner, `piece:${key}`), AutoMovieArchetypePart.ref(key, "origin"));
  };
  const addRun = (owner: string, key: string, x: Measure, y: Measure, z0: Measure, z1: Measure, r: Measure = AutoMovieArchetypeMeasure.product([0.5, tubeD])): void => {
    const len = AutoMovieArchetypeMeasure.difference(z1, z0);
    add(owner, key, { type: "tube", stations: [{ y: AutoMovieArchetypeMeasure.product([-0.5, len]), outer: r, inner: AutoMovieArchetypeMeasure.product([0.84, r]) }, { y: AutoMovieArchetypeMeasure.product([0.5, len]), outer: r, inner: AutoMovieArchetypeMeasure.product([0.84, r]) }] }, AutoMovieArchetypeLocalFrame.facing([x, y, AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([z0, z1])])], [0, 0, 1], [1, 0, 0]));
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
  add("body", "bellBow", { type: "torus", radius: bend, tube: AutoMovieArchetypeMeasure.product([0.5, tubeD]), arc: { from: 0, to: 180 } }, AutoMovieArchetypeLocalFrame.facing([leftX, upper, rearZ], [-1, 0, 0], [0, -1, 0]));
  addRun("body", "bellTail", leftX, upper, rearZ, bellZ);
  add("body", "bell", { type: "tube", stations: [{ y: 0, outer: AutoMovieArchetypeMeasure.product([0.5, tubeD]), inner: AutoMovieArchetypeMeasure.product([0.42, tubeD]) }, { y: bellLen, outer: AutoMovieArchetypeMeasure.product([0.5, bellD]), inner: AutoMovieArchetypeMeasure.product([0.42, bellD]) }] }, AutoMovieArchetypeLocalFrame.facing([leftX, upper, bellZ], [0, 0, 1], [1, 0, 0]));
  add("body", "mouthpiece", { type: "tube", stations: [{ y: 0, outer: AutoMovieArchetypeMeasure.product([0.6, tubeD]), inner: 0 }, { y: AutoMovieArchetypeMeasure.product([5, tubeD]), outer: AutoMovieArchetypeMeasure.product([1.15, tubeD]), inner: AutoMovieArchetypeMeasure.product([0.7, tubeD]) }] }, AutoMovieArchetypeLocalFrame.facing([rightX, upper, pipeStart], [0, 0, -1], [1, 0, 0]));

  const slideFrame = AutoMovieArchetypeLocalFrame.facing([rightX, midY, tuningZ], [0, 0, 1], [1, 0, 0]);
  ensure("body").ports["joint:tuningSlide"] = AutoMovieArchetypeLocalFrame.port(slideFrame, "support");
  ensure("tuningSlide").ports.root = AutoMovieArchetypeLocalFrame.port(slideFrame, "base");
  joins.tuningSlide = AutoMovieArchetypePart.slide(AutoMovieArchetypePart.ref("body", "joint:tuningSlide"), AutoMovieArchetypePart.ref("tuningSlide", "root"), [0, draught]);
  controls.tuningSlide = { joint: "tuningSlide" };
  add("tuningSlide", "tuningSlide", { type: "torus", radius: bend, tube: AutoMovieArchetypeMeasure.product([0.5, tubeD]), arc: { from: 0, to: 180 } }, AutoMovieArchetypeLocalFrame.facing([rightX, upper, tuningZ], [1, 0, 0], [0, -1, 0]));
  addRun("tuningSlide", "tuningLegUpper", rightX, upper, AutoMovieArchetypeMeasure.difference(tuningZ, draught), tuningZ, AutoMovieArchetypeMeasure.product([0.42, tubeD]));
  addRun("tuningSlide", "tuningLegLower", rightX, lower, AutoMovieArchetypeMeasure.difference(tuningZ, draught), tuningZ, AutoMovieArchetypeMeasure.product([0.42, tubeD]));

  for (const [id, place] of [["valve1", -1], ["valve2", 0], ["valve3", 1]] as const) {
    const vz = AutoMovieArchetypeMeasure.product([place, valveSp]);
    const vf = AutoMovieArchetypeLocalFrame.facing([0, buttonTop, vz], [0, -1, 0], [1, 0, 0]);
    ensure("body").ports[`joint:${id}`] = AutoMovieArchetypeLocalFrame.port(vf, "support");
    ensure(id).ports.root = AutoMovieArchetypeLocalFrame.port(vf, "base");
    joins[id] = AutoMovieArchetypePart.slide(AutoMovieArchetypePart.ref("body", `joint:${id}`), AutoMovieArchetypePart.ref(id, "root"), [0, valveTr]);
    controls[id] = { joint: id };
    add("body", `${id}Casing`, { type: "tube", stations: [{ y: 0, outer: AutoMovieArchetypeMeasure.product([0.5, valveD]), inner: AutoMovieArchetypeMeasure.product([0.42, valveD]) }, { y: valveH, outer: AutoMovieArchetypeMeasure.product([0.5, valveD]), inner: AutoMovieArchetypeMeasure.product([0.42, valveD]) }] }, AutoMovieArchetypeLocalFrame.quaternion([0, cap, vz], [0, 0, 0, 1]));
    add("body", `${id}BottomCap`, { type: "tube", stations: [{ y: 0, outer: AutoMovieArchetypeMeasure.product([0.52, valveD]), inner: 0 }, { y: cap, outer: AutoMovieArchetypeMeasure.product([0.52, valveD]), inner: 0 }] }, AutoMovieArchetypeLocalFrame.quaternion([0, 0, vz], [0, 0, 0, 1]));
    add("body", `${id}TopCap`, { type: "tube", stations: [{ y: 0, outer: AutoMovieArchetypeMeasure.product([0.52, valveD]), inner: AutoMovieArchetypeMeasure.product([0.2, valveD]) }, { y: cap, outer: AutoMovieArchetypeMeasure.product([0.52, valveD]), inner: AutoMovieArchetypeMeasure.product([0.2, valveD]) }] }, AutoMovieArchetypeLocalFrame.quaternion([0, casingTop, vz], [0, 0, 0, 1]));
    add(id, `${id}Piston`, { type: "tube", stations: [{ y: 0, outer: AutoMovieArchetypeMeasure.product([0.4, valveD]), inner: 0 }, { y: AutoMovieArchetypeMeasure.difference(valveH, valveTr), outer: AutoMovieArchetypeMeasure.product([0.4, valveD]), inner: 0 }] }, AutoMovieArchetypeLocalFrame.quaternion([0, AutoMovieArchetypeMeasure.sum([cap, valveTr]), vz], [0, 0, 0, 1]));
    add(id, `${id}Stem`, { type: "tube", stations: [{ y: 0, outer: AutoMovieArchetypeMeasure.product([0.15, valveD]), inner: 0 }, { y: AutoMovieArchetypeMeasure.sum([cap, valveTr]), outer: AutoMovieArchetypeMeasure.product([0.15, valveD]), inner: 0 }] }, AutoMovieArchetypeLocalFrame.quaternion([0, casingTop, vz], [0, 0, 0, 1]));
    add(id, `${id}Button`, { type: "tube", stations: [{ y: 0, outer: AutoMovieArchetypeMeasure.product([0.45, valveD]), inner: 0 }, { y: buttonH, outer: AutoMovieArchetypeMeasure.product([0.45, valveD]), inner: 0 }] }, AutoMovieArchetypeLocalFrame.quaternion([0, buttonFoot, vz], [0, 0, 0, 1]));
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
    base: "body", uses, joins, ports, sites, controls, totalKg: kg,
  });
}
