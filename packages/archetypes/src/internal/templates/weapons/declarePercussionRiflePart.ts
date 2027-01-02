import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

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

const STEEL = 7850;
const WOOD = 700;

/** Declare a percussion rifle with barrel, stock, hammer, nipple, ramrod and trigger. */
export function declarePercussionRiflePart(input: {
  readonly length?: Measure;
  readonly barrel?: Measure;
  readonly depth?: Measure;
  readonly width?: Measure;
  readonly kg?: Measure;
  readonly cap?: boolean;
  readonly build?: Readonly<{
    readonly radius?: Measure;
    readonly bore?: Measure;
    readonly comb?: Measure;
    readonly butt?: Measure;
    readonly triggerTravel?: Measure;
    readonly trigger?: { readonly width?: Measure; readonly height?: Measure; readonly depth?: Measure };
  }>;
  readonly lock?: Readonly<{
    readonly nipple?: Measure;
    readonly cap?: Measure;
    readonly rod?: Measure;
    readonly cock?: Measure;
  }>;
  readonly colors?: Readonly<Partial<Record<"stock" | "steel" | "lock" | "cap", string>>>;
} = {}): IAutoMoviePartAssembly {
  const length = input.length ?? 1.102;
  const barrel = input.barrel ?? 0.702;
  const depth = input.depth ?? 0.12;
  const width = input.width ?? 0.045;
  const build = input.build ?? {};
  const lock = input.lock ?? {};
  const bore = build.bore ?? 0.0114;
  const radius = build.radius ?? 0.0137;
  const comb = build.comb ?? 0.02;
  const butt = build.butt ?? 0.08;
  const triggerTravel = build.triggerTravel ?? 0.006;
  const triggerWidth = build.trigger?.width ?? 0.008;
  const triggerHeight = build.trigger?.height ?? 0.02;
  const triggerDepth = build.trigger?.depth ?? 0.006;
  const cockRange = lock.cock ?? 50;
  const nippleRadius = lock.nipple ?? 0.003;
  const capRadius = lock.cap ?? 0.001;
  const capOuter = mul(capRadius, 1.5);
  const contactRadius = input.cap === true ? capOuter : nippleRadius;
  const hammerWidth = AutoMovieArchetypeMeasure.product([2, AutoMovieArchetypeMeasure.difference(0.04, contactRadius)]);
  const rodRadius = lock.rod ?? 0.004;
  const changed =
    input.length !== undefined || input.barrel !== undefined || input.depth !== undefined ||
    input.width !== undefined || input.build !== undefined || input.lock !== undefined;
  const weigh = (density: number): IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.Weight, string> =>
    input.kg !== undefined || !changed ? { type: "allocated" } : { type: "density", kgPerM3: density };
  const stockLength = sub(length, barrel);
  const stockColor = input.colors?.stock ?? "#6b4a2f";
  const steel = input.colors?.steel ?? "#55595f";
  const lockColor = input.colors?.lock ?? steel;
  const breech = stockLength;
  const centerY = sub(comb, mul(depth, 0.5));
  const triggerY = -0.038;
  const triggerZ = 0.34;
  const parts: Record<string, Part> = {
    butt: {
      shape: { type: "box", width, height: depth, depth: butt },
      at: [0, centerY, mul(butt, 0.5)],
      material: "wood", color: stockColor, weight: weigh(WOOD),
    },
    stock: {
      shape: { type: "box", width, height: depth, depth: sub(stockLength, butt) },
      at: [0, centerY, AutoMovieArchetypeMeasure.sum([butt, mul(sub(stockLength, butt), 0.5)])],
      material: "wood", color: stockColor, weight: weigh(WOOD),
    },
    "fore-stock": {
      shape: { type: "box", width: mul(width, 0.6), height: mul(depth, 0.5), depth: barrel },
      at: [0, -0.02, AutoMovieArchetypeMeasure.sum([stockLength, mul(barrel, 0.5)])],
      material: "wood", color: stockColor, weight: weigh(WOOD),
    },
    barrel: {
      shape: { type: "tube", stations: [{ y: 0, outer: radius, inner: mul(bore, 0.5) }, { y: barrel, outer: radius, inner: mul(bore, 0.5) }] },
      frame: AutoMovieArchetypeLocalFrame.turns([0, 0.02, stockLength], [{ axis: "x", degrees: 90 }]),
      material: "steel", color: steel, weight: weigh(STEEL),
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
    hammer: {
      shape: { type: "box", width: hammerWidth, height: 0.004, depth: 0.112 },
      frame: AutoMovieArchetypeLocalFrame.facing([-0.014, -0.012, sub(breech, 0.03)], [-1, 0, 0], [0, 0, 1]),
      material: "steel", color: lockColor, weight: weigh(STEEL),
      motion: { type: "hinge", range: [0, cockRange], control: "cock" },
      sites: {
        hammer: AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([0, 0, -0.056], []) }),
      },
    },
    nipple: {
      shape: { type: "tube", stations: [{ y: 0, outer: nippleRadius }, { y: 0.008, outer: nippleRadius }] },
      at: [-0.012, 0.008, AutoMovieArchetypeMeasure.sum([breech, 0.01])],
      material: "steel", color: lockColor, weight: weigh(STEEL),
    },
    ramrod: {
      shape: { type: "tube", stations: [{ y: 0, outer: rodRadius }, { y: sub(barrel, 0.03), outer: rodRadius }] },
      frame: AutoMovieArchetypeLocalFrame.turns([0, -0.0193, AutoMovieArchetypeMeasure.sum([stockLength, 0.03])], [{ axis: "x", degrees: 90 }]),
      material: "steel", color: lockColor, weight: weigh(STEEL),
      motion: { type: "slide", range: [0, sub(barrel, 0.05)], control: "ramrod" },
      sites: {
        ramrod: AutoMovieArchetypeContact.point({
          frame: AutoMovieArchetypeLocalFrame.turns([0, sub(barrel, 0.04), 0], []),
        }),
      },
    },
  };
  if (input.cap === true) {
    parts.cap = {
      shape: { type: "tube", stations: [{ y: 0, outer: capOuter }, { y: 0.004, outer: capOuter }] },
      at: [-0.012, 0.016, AutoMovieArchetypeMeasure.sum([breech, 0.01])],
      material: "brass", color: input.colors?.cap ?? "#b87333", weight: { type: "drawing" },
    };
  }
  const sites: Record<string, IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>> = {
    butt: AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([0, centerY, 0], []) }),
    cock: AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([-0.014, -0.012, sub(breech, 0.03)], []) }),
    foreEnd: AutoMovieArchetypeContact.grip({
      frame: AutoMovieArchetypeLocalFrame.facing([0, -0.02, AutoMovieArchetypeMeasure.sum([stockLength, mul(barrel, 0.5)])], [0, -1, 0], [0, 0, 1]),
      length: mul(barrel, 0.4),
      radius: 0.02,
    }),
    grip: AutoMovieArchetypeContact.grip({
      frame: AutoMovieArchetypeLocalFrame.facing([0, triggerY, triggerZ], [0, 0, -1], [0, 1, 0]),
      length: 0.1,
      radius: 0.018,
    }),
    mouth: AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.facing([0, 0.02, length], [0, 0, 1], [0, 1, 0]) }),
    nipple: AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([-0.012, 0.016, AutoMovieArchetypeMeasure.sum([breech, 0.01])], []) }),
    slingFront: AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([0, -0.045, mul(barrel, 0.8)], []) }),
    slingRear: AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([0, sub(comb, depth), mul(butt, 0.5)], []) }),
  };
  const partSites = {
    hammer: AutoMovieArchetypePart.ref("hammer", "hammer"),
    ramrod: AutoMovieArchetypePart.ref("ramrod", "ramrod"),
    trigger: AutoMovieArchetypePart.ref("trigger", "trigger"),
    triggerFace: AutoMovieArchetypePart.ref("trigger", "triggerFace"),
  };
  return buildAssembly({
    parts,
    sites,
    partSites,
    ...(input.kg !== undefined || !changed ? { totalKg: input.kg ?? 3.6571 } : {}),
  });
}
