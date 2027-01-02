import type { IAutoMovieModelDeclaration, IAutoMovieModelLine, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { buildAssembly } from "./buildAssembly";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Part = Parameters<typeof buildAssembly>[0]["parts"][string];
const mul = (value: Measure, share: number): Measure =>
  AutoMovieArchetypeMeasure.product([share, value]);
const sub = (a: Measure, b: Measure): Measure => AutoMovieArchetypeMeasure.difference(a, b);
const add = (a: Measure, b: Measure): Measure => AutoMovieArchetypeMeasure.sum([a, b]);

const STEEL = 7850;
const WOOD = 700;
const CORD = 1100;

/** Declare a matchlock gun honoring `build` and `lock` dimension overrides for stock, barrel, pan, serpentine, match and trigger. */
export function declareMatchlockPart(input: {
  readonly length?: Measure;
  readonly barrel?: Measure;
  readonly depth?: Measure;
  readonly width?: Measure;
  readonly kg?: Measure;
  readonly build?: Readonly<{
    readonly radius?: Measure;
    readonly bore?: Measure;
    readonly comb?: Measure;
    readonly butt?: Measure;
    readonly triggerTravel?: Measure;
    readonly trigger?: { readonly width?: Measure; readonly height?: Measure; readonly depth?: Measure };
  }>;
  readonly lock?: Readonly<{
    readonly pan?: { readonly width?: Measure; readonly height?: Measure; readonly depth?: Measure };
    readonly panSide?: Measure;
    readonly panAhead?: Measure;
    readonly panRise?: Measure;
    readonly side?: Measure;
    readonly behind?: Measure;
    readonly serpentine?: Measure;
    readonly cord?: Measure;
    readonly tail?: Measure;
    readonly sag?: Measure;
    readonly cock?: Measure;
    readonly matter?: IAutoMovieModelLine.IMatter;
  }>;
  readonly colors?: Readonly<Partial<Record<"stock" | "steel" | "lock" | "cord", string>>>;
} = {}): IAutoMoviePartAssembly {
  const length = input.length ?? 1.14;
  const barrel = input.barrel ?? 0.811;
  const depth = input.depth ?? 0.142;
  const width = input.width ?? 0.071;
  const build = input.build ?? {};
  const lock = input.lock ?? {};
  const hasLock = input.lock !== undefined;
  const bore = build.bore ?? 0.016;
  const radius = build.radius ?? 0.013;
  const comb = build.comb ?? 0.02;
  const butt = build.butt ?? 0.08;
  const triggerTravel = build.triggerTravel ?? 0.006;
  const triggerWidth = build.trigger?.width ?? 0.008;
  const triggerHeight = build.trigger?.height ?? 0.02;
  const triggerDepth = build.trigger?.depth ?? 0.006;
  const panWidth = lock.pan?.width ?? 0.02;
  const panHeight = lock.pan?.height ?? 0.008;
  const panDepth = lock.pan?.depth ?? 0.03;
  const panSide = lock.panSide ?? 0.02;
  const panAhead = lock.panAhead ?? 0.02;
  const panRise = lock.panRise ?? 0.005;
  const lockSide = lock.side ?? 0.022;
  const lockBehind = lock.behind ?? 0.04;
  const serpentineLen = lock.serpentine ?? 0.07;
  const cordRadius = lock.cord ?? 0.004;
  const matchTail = lock.tail ?? 0.05;
  const matchSag = lock.sag ?? 0;
  const matchLength = add(add(matchTail, 0.032), matchSag);
  const cockRange = lock.cock ?? 40;
  const changed =
    input.length !== undefined || input.barrel !== undefined || input.depth !== undefined ||
    input.width !== undefined || input.build !== undefined || input.lock !== undefined;
  const weigh = (density: number): IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.Weight, string> =>
    input.kg !== undefined || !changed ? { type: "allocated" } : { type: "density", kgPerM3: density };
  const stockLength = sub(length, barrel);
  const stockColor = input.colors?.stock ?? "#6b4a2f";
  const steel = input.colors?.steel ?? "#55595f";
  const lockColor = input.colors?.lock ?? steel;
  const centerY = sub(comb, mul(depth, 0.5));
  const panZ = add(stockLength, panAhead);
  const panY = add(0.004, panRise);
  const serpZ = sub(stockLength, lockBehind);
  const pivotX = mul(lockSide, -1);
  // The hinge maps local +X to the barrel direction and local -Z upward.
  const matchStart = [sub(panZ, serpZ), 0, -0.012] as const;
  const triggerY = -0.045;
  const triggerZ = 0.34;
  const parts: Record<string, Part> = {
    butt: {
      shape: { type: "box", width, height: depth, depth: butt },
      at: [0, centerY, mul(butt, 0.5)],
      material: "wood", color: stockColor, weight: weigh(WOOD),
    },
    stock: {
      shape: { type: "box", width, height: depth, depth: sub(stockLength, butt) },
      at: [0, centerY, add(butt, mul(sub(stockLength, butt), 0.5))],
      material: "wood", color: stockColor, weight: weigh(WOOD),
    },
    barrel: {
      shape: { type: "tube", stations: [{ y: 0, outer: radius, inner: mul(bore, 0.5) }, { y: barrel, outer: radius, inner: mul(bore, 0.5) }] },
      frame: AutoMovieArchetypeLocalFrame.turns([0, 0.02, stockLength], [{ axis: "x", degrees: 90 }]),
      material: "steel", color: steel, weight: weigh(STEEL),
    },
    pan: {
      shape: { type: "box", width: panWidth, height: panHeight, depth: panDepth },
      at: [mul(panSide, -1), panY, panZ],
      material: "steel", color: lockColor, weight: weigh(STEEL),
    },
    serpentine: {
      shape: { type: "box", width: 0.01, height: serpentineLen, depth: 0.01 },
      frame: AutoMovieArchetypeLocalFrame.facing([pivotX, 0, serpZ], [-1, 0, 0], [0, 0, 1]),
      material: "steel", color: lockColor, weight: weigh(STEEL),
      motion: { type: "hinge", range: [0, cockRange], control: "cock" },
      sites: {
        cock: AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []) }),
        serpentine: AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []) }),
        match: AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns(matchStart, []) }),
        ...(hasLock ? {
          jaw: AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([0, 0, -0.04], []) }),
        } : {}),
      },
    },
    match: {
      shape: { type: "tube", stations: [{ y: 0, outer: cordRadius }, { y: matchLength, outer: cordRadius }] },
      carrier: "serpentine",
      frame: AutoMovieArchetypeLocalFrame.turns(matchStart, [{ axis: "z", degrees: -90 }]),
      material: "cord", color: input.colors?.cord ?? "#3b2a1e", weight: weigh(CORD),
      ports: {
        tip: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []), "support"),
        tail: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.turns([0, matchLength, 0], []), "support"),
      },
    },
    trigger: {
      shape: { type: "box", width: triggerWidth, height: triggerHeight, depth: triggerDepth },
      frame: AutoMovieArchetypeLocalFrame.facing([0, triggerY, triggerZ], [0, 0, -1], [0, 1, 0]),
      material: "steel", color: steel, weight: weigh(STEEL),
      motion: { type: "slide", range: [0, triggerTravel], control: "trigger" },
      sites: {
        trigger: AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []) }),
        triggerFace: AutoMovieArchetypeContact.point({
          frame: AutoMovieArchetypeLocalFrame.facing([0, mul(triggerHeight, -0.5), 0], [0, -1, 0], [1, 0, 0]),
        }),
      },
    },
  };
  const sites: Record<string, IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>> = {
    butt: AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([0, centerY, 0], []) }),
    foreEnd: AutoMovieArchetypeContact.grip({
      frame: AutoMovieArchetypeLocalFrame.facing([0, 0, add(stockLength, mul(barrel, 0.5))], [0, -1, 0], [0, 0, 1]),
      length: mul(barrel, 0.4),
      radius: 0.025,
    }),
    grip: AutoMovieArchetypeContact.grip({
      frame: AutoMovieArchetypeLocalFrame.facing([0, -0.01, mul(stockLength, 0.4)], [0, 0, -1], [0, 1, 0]),
      length: 0.12,
      radius: 0.02,
    }),
    mouth: AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.facing([0, 0.02, length], [0, 0, 1], [0, 1, 0]) }),
    pan: AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([mul(panSide, -1), panY, panZ], []) }),
    slingFront: AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([0, -0.05, add(stockLength, mul(barrel, 0.8))], []) }),
    slingRear: AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([0, sub(comb, depth), mul(butt, 0.5)], []) }),
  };
  const partSites: Record<string, ReturnType<typeof AutoMovieArchetypePart.ref>> = {
    cock: AutoMovieArchetypePart.ref("serpentine", "cock"),
    serpentine: AutoMovieArchetypePart.ref("serpentine", "serpentine"),
    match: AutoMovieArchetypePart.ref("serpentine", "match"),
    trigger: AutoMovieArchetypePart.ref("trigger", "trigger"),
    triggerFace: AutoMovieArchetypePart.ref("trigger", "triggerFace"),
    ...(hasLock ? { jaw: AutoMovieArchetypePart.ref("serpentine", "jaw") } : {}),
  };
  const lines: IAutoMoviePartAssembly["lines"] = lock.sag !== undefined || lock.matter !== undefined
    ? {
        matchCord: {
          from: { at: AutoMovieArchetypePart.ref("match", "tip") },
          to: { at: AutoMovieArchetypePart.ref("match", "tail") },
          length: matchLength,
          radius: cordRadius,
          material: "cord",
          color: input.colors?.cord ?? "#3b2a1e",
          ...(lock.matter === undefined ? {} : { matter: lock.matter }),
        },
      }
    : undefined;
  return buildAssembly({
    parts,
    sites,
    partSites,
    ...(lines === undefined ? {} : { lines }),
    ...(input.kg !== undefined || !changed ? { totalKg: input.kg ?? 4.5 } : {}),
  });
}
