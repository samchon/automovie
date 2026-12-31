import type {
  AutoMovieModelUnit,
  IAutoMovieModelConstraint,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";

type E = IAutoMovieModelDeclaration.IExpression<string>;
type Pt = readonly [E, E, E];

export type DraggedKind = "plough" | "harrow" | "log" | "sledge";
export type DraggedColored = "metal" | "wood";
export type DraggedDimension =
  | "length" | "width" | "height" | "bedLength" | "handleHeight" | "handleSpread"
  | "shareLength" | "shareDepth" | "mouldboardLength" | "mouldboardHeight" | "beamRise"
  | "beamDiameter" | "handleDiameter" | "standardWidth" | "mouldboardSheet"
  | "mouldboardBehind" | "gripLength" | "barWidth" | "barHeight" | "tineDiameter"
  | "runnerWidth" | "runnerHeight" | "bedThickness" | "mass";

export interface IDraggedTines {
  readonly bars: number;
  readonly each: number;
}

export const DRAGGED_KINDS: readonly DraggedKind[] = ["plough", "harrow", "log", "sledge"];

export const DRAGGED_COLORS: Readonly<Record<DraggedColored, string>> = {
  metal: "#55595f",
  wood: "#8b6a43",
};

export const DRAGGED_UNITS: Readonly<Record<DraggedDimension, AutoMovieModelUnit>> = {
  length: "m", width: "m", height: "m", bedLength: "m", handleHeight: "m", handleSpread: "m",
  shareLength: "m", shareDepth: "m", mouldboardLength: "m", mouldboardHeight: "m", beamRise: "m",
  beamDiameter: "m", handleDiameter: "m", standardWidth: "m", mouldboardSheet: "m",
  mouldboardBehind: "m", gripLength: "m", barWidth: "m", barHeight: "m", tineDiameter: "m",
  runnerWidth: "m", runnerHeight: "m", bedThickness: "m", mass: "kg",
};

export const DRAGGED_REFERENCE: Readonly<Record<DraggedKind, Readonly<Partial<Record<DraggedDimension, number>>>>> = {
  plough: {
    length: 1.8, width: 0.3, height: 0.45, handleHeight: 0.9, handleSpread: 0.6, mass: 45,
    shareLength: 0.35, shareDepth: 0.05, mouldboardLength: 0.4, mouldboardHeight: 0.24,
    beamRise: 0.3, beamDiameter: 0.08, handleDiameter: 0.04, standardWidth: 0.05,
    mouldboardSheet: 0.03, mouldboardBehind: 0.05, gripLength: 0.12,
  },
  harrow: {
    length: 1.6, width: 1.2, height: 0.18, mass: 95,
    barWidth: 0.06, barHeight: 0.06, tineDiameter: 0.024,
  },
  log: { length: 3, width: 0.35, mass: 200 },
  sledge: {
    length: 1.8, width: 0.9, height: 0.3, bedLength: 1.5, mass: 40,
    runnerWidth: 0.06, runnerHeight: 0.08, bedThickness: 0.05,
  },
};

const SPAN = {
  required: true,
  minimum: 0,
  maximum: null,
  open: "minimum",
  unit: "m",
  source: "Measured implement dimension.",
} as const;
const ANY_LIMITS: NonNullable<IAutoMovieModelDraw<DraggedDimension>["limits"]> = {
  length: SPAN,
  width: SPAN,
  mass: { ...SPAN, unit: "kg", source: "Measured implement mass." },
};
export const DRAGGED_LIMITS: Readonly<Record<DraggedKind, NonNullable<IAutoMovieModelDraw<DraggedDimension>["limits"]>>> = {
  plough: { ...ANY_LIMITS, height: SPAN, handleSpread: SPAN, handleHeight: SPAN },
  harrow: { ...ANY_LIMITS, height: SPAN },
  log: ANY_LIMITS,
  sledge: { ...ANY_LIMITS, height: SPAN, bedLength: { ...SPAN, maximum: "length" } },
};

export const DRAGGED_CONSTRAINTS: Readonly<Record<DraggedKind, readonly IAutoMovieModelConstraint<DraggedDimension>[]>> = {
  plough: [
    AutoMovieArchetypeDraw.constraint<DraggedDimension>({ terms: { beamRise: 1, shareDepth: -1, mouldboardHeight: -1 }, minimum: 0, reason: "The beam and the handles pass over the mouldboard." }),
  ],
  harrow: [
    AutoMovieArchetypeDraw.constraint<DraggedDimension>({ terms: { height: 1, barHeight: -0.5 }, minimum: 0.01, reason: "The tines hold the frame off the ground." }),
    AutoMovieArchetypeDraw.constraint<DraggedDimension>({ terms: { length: 1, barWidth: -2 }, minimum: 0.01, reason: "The bars run between the frame's front and rear." }),
    AutoMovieArchetypeDraw.constraint<DraggedDimension>({ terms: { barWidth: 1, tineDiameter: -1 }, minimum: 0, reason: "A tine goes through its bar." }),
  ],
  log: [],
  sledge: [
    AutoMovieArchetypeDraw.constraint<DraggedDimension>({ terms: { width: 1, runnerWidth: -2 }, minimum: 0, reason: "Two runners fit under the bed." }),
    AutoMovieArchetypeDraw.constraint<DraggedDimension>({ terms: { height: 1, runnerHeight: -1, bedThickness: -1 }, minimum: 0.005, reason: "The bed stands over the runners." }),
  ],
};

export interface IDraggedPartInput
  extends Readonly<Partial<Record<DraggedDimension, IAutoMovieModelDeclaration.IBind<number, string>>>> {
  readonly kind?: DraggedKind;
  readonly tines?: IDraggedTines;
  readonly colors?: Readonly<Partial<Record<DraggedColored, string>>>;
  readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
}

const sum = (...t: readonly E[]): E =>
  t.length === 0 ? 0 : t.length === 1 ? t[0]! : AutoMovieArchetypeMeasure.sum([t[0]!, t[1]!, ...t.slice(2)]);
const diff = (a: E, b: E): E => AutoMovieArchetypeMeasure.difference(a, b);
const prod = (...f: readonly E[]): E =>
  f.length === 0 ? 1 : f.length === 1 ? f[0]! : AutoMovieArchetypeMeasure.product([f[0]!, f[1]!, ...f.slice(2)]);
const half = (v: E): E => prod(0.5, v);
const neg = (v: E): E => prod(-1, v);
const idFrame = (xyz: Pt = [0, 0, 0]): IAutoMoviePartPort["frame"] => AutoMovieArchetypeLocalFrame.turns(xyz, []);
const anchor = (xyz: Pt) => ({ part: null, offset: { x: xyz[0], y: xyz[1], z: xyz[2] } });

const SIDES = [["Left", 1], ["Right", -1]] as const;

/** Declare a dragged load (`plough`, `harrow`, `log` or `sledge`) drawn toward `+Z` by `coupling`. */
export function declareDraggedPart(params: IDraggedPartInput = {}): IAutoMoviePartAssembly {
  const { kind = "plough", colors: colorOverrides, drawings, tines = { bars: 5, each: 4 }, ...stated } = params;
  const paint: Readonly<Record<DraggedColored, string>> = { ...DRAGGED_COLORS, ...colorOverrides };
  const ref = DRAGGED_REFERENCE[kind];
  const bindings: Record<string, E> = {};
  for (const name of Object.keys(DRAGGED_UNITS) as DraggedDimension[]) {
    const val = stated[name] ?? ref[name];
    if (val !== undefined) bindings[name] = val;
  }

  const draw = AutoMovieArchetypeDraw.draw<DraggedDimension>({
    family: "dragged",
    units: DRAGGED_UNITS,
    limits: DRAGGED_LIMITS[kind],
    constraints: DRAGGED_CONSTRAINTS[kind],
    unseeded: "midpoint",
  });

  const q = (d: DraggedDimension): E => AutoMovieArchetypeMeasure.quantity(d);
  const size: Readonly<Record<DraggedDimension, E>> = {
    length: q("length"), width: q("width"), height: q("height"), bedLength: q("bedLength"),
    handleHeight: q("handleHeight"), handleSpread: q("handleSpread"),
    shareLength: q("shareLength"), shareDepth: q("shareDepth"),
    mouldboardLength: q("mouldboardLength"), mouldboardHeight: q("mouldboardHeight"),
    beamRise: q("beamRise"), beamDiameter: q("beamDiameter"),
    handleDiameter: q("handleDiameter"), standardWidth: q("standardWidth"),
    mouldboardSheet: q("mouldboardSheet"), mouldboardBehind: q("mouldboardBehind"),
    gripLength: q("gripLength"), barWidth: q("barWidth"), barHeight: q("barHeight"),
    tineDiameter: q("tineDiameter"), runnerWidth: q("runnerWidth"),
    runnerHeight: q("runnerHeight"), bedThickness: q("bedThickness"), mass: q("mass"),
  };

  const inner = buildDragged(kind, size, paint, tines, drawings);
  const portKeys = Object.keys(inner.ports ?? {});
  const siteKeys = Object.keys(inner.sites ?? {});
  return AutoMovieArchetypePart.assemble({
    base: "drawn",
    uses: { drawn: AutoMovieArchetypePart.use(inner, { draw, bindings }) },
    joins: {},
    ports: Object.fromEntries(portKeys.map((k) => [k, AutoMovieArchetypePart.ref("drawn", k)])),
    sites: Object.fromEntries(siteKeys.map((k) => [k, AutoMovieArchetypePart.ref("drawn", k)])),
  });
}

function buildDragged(
  kind: DraggedKind,
  size: Readonly<Record<DraggedDimension, E>>,
  paint: Readonly<Record<DraggedColored, string>>,
  tines: IDraggedTines,
  drawings: IDraggedPartInput["drawings"],
): IAutoMoviePartAssembly {
  const iron = { ...AutoMovieArchetypeMatter.shared("wroughtIron"), color: paint.metal, weight: { type: "allocated" as const } };
  const wood = { ...AutoMovieArchetypeMatter.shared("oak"), color: paint.wood, weight: { type: "allocated" as const } };
  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
  const bodyPorts: Record<string, IAutoMoviePartPort> = { base: AutoMovieArchetypeLocalFrame.port(idFrame(), "base") };
  const bodySites: Record<string, IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>> = {};
  const pubPorts: Record<string, IAutoMoviePartAssembly.IRef> = { base: AutoMovieArchetypePart.ref("body", "base") };
  const pubSites: Record<string, IAutoMoviePartAssembly.IRef> = {};

  const addLeaf = (key: string, shape: IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.Shape, string>, matter: AutoMovieArchetypeMatter.Matter, frame = idFrame()) => {
    const id = `body-${key}`;
    bodyPorts[id] = AutoMovieArchetypeLocalFrame.port(frame, "support");
    uses[id] = AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.leaf({
        element: { ...matter, shape },
        ports: { origin: AutoMovieArchetypeLocalFrame.port(idFrame(), "base") },
        ...(drawings?.[id] === undefined ? {} : { drawing: drawings[id] }),
      }),
    );
    joins[id] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", id), AutoMovieArchetypePart.ref(id, "origin"));
  };
  const addBox = (key: string, w: E, h: E, d: E, at: Pt, matter: AutoMovieArchetypeMatter.Matter) =>
    addLeaf(key, { type: "box", width: w, height: h, depth: d }, matter, idFrame(at));
  const addBlock = (key: string, lo: Pt, hi: Pt, matter: AutoMovieArchetypeMatter.Matter) =>
    addBox(key, diff(hi[0], lo[0]), diff(hi[1], lo[1]), diff(hi[2], lo[2]), [half(sum(lo[0], hi[0])), half(sum(lo[1], hi[1])), half(sum(lo[2], hi[2]))], matter);
  const addSite = (name: string, site: IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>) => {
    bodySites[name] = site;
    bodyPorts[name] = AutoMovieArchetypeLocalFrame.port(site.frame, "both");
    pubSites[name] = AutoMovieArchetypePart.ref("body", name);
    pubPorts[name] = AutoMovieArchetypePart.ref("body", name);
  };
  const hitch = (y: E) => addSite("coupling", AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.facing([0, y, half(size.length)], [0, 1, 0]) }));

  if (kind === "plough") {
    const { width, length, shareDepth, shareLength, beamRise, standardWidth, handleHeight } = size;
    const radius = half(size.handleDiameter);
    const right = prod(-0.5, width);
    hitch(size.height);
    addBlock("share", [right, 0, prod(-0.5, shareLength)], [half(width), shareDepth, half(shareLength)], iron);
    addBlock("standard", [prod(-0.5, standardWidth), shareDepth, prod(-0.5, standardWidth)], [half(standardWidth), beamRise, half(standardWidth)], iron);
    addBox("mouldboard", size.mouldboardSheet, size.mouldboardHeight, size.mouldboardLength, [sum(right, half(size.mouldboardSheet)), sum(shareDepth, half(size.mouldboardHeight)), neg(size.mouldboardBehind)], iron);
    addLeaf("beam", { type: "strut", from: anchor([0, beamRise, 0]), to: anchor([0, size.height, half(length)]), radius: half(size.beamDiameter) }, wood);
    for (const [name, sign] of SIDES) {
      addLeaf(`handle${name}`, { type: "strut", from: anchor([prod(0.5, sign, standardWidth), beamRise, 0]), to: anchor([prod(0.5, sign, size.handleSpread), handleHeight, prod(-0.5, length)]), radius }, wood);
      addSite(`${name.toLowerCase()}Grip`, AutoMovieArchetypeContact.grip({ frame: AutoMovieArchetypeLocalFrame.facing([prod(0.5, sign, size.handleSpread), handleHeight, prod(-0.5, length)], [0, 1, 0], [0, 0, 1]), length: size.gripLength, radius }));
    }
    addSite("share", AutoMovieArchetypeContact.pad({ frame: idFrame([0, 0, 0]), width, depth: shareLength }));
  } else if (kind === "harrow") {
    const { width, length, height, barWidth, barHeight, tineDiameter } = size;
    hitch(height);
    const run = diff(length, prod(2, barWidth));
    const end = half(diff(length, barWidth));
    addBox("frameFront", width, barHeight, barWidth, [0, height, end], wood);
    addBox("frameRear", width, barHeight, barWidth, [0, height, neg(end)], wood);
    const barCopies: { readonly key: string }[] = [];
    for (let bi = 0; bi < tines.bars; bi++) {
      const bx = prod(((bi + 0.5) / tines.bars) - 0.5, width);
      addBox(`bar-${bi}`, barWidth, barHeight, run, [bx, height, 0], wood);
      barCopies.push({ key: `${bi}` });
      for (let ti = 0; ti < tines.each; ti++) {
        const tz = prod(((ti + 0.5) / tines.each) - 0.5, run);
        addLeaf(`tine-${bi}-${ti}`, { type: "tube", stations: [{ y: 0, outer: half(tineDiameter), inner: 0 }, { y: sum(height, half(barHeight)), outer: half(tineDiameter), inner: 0 }] }, iron, idFrame([bx, 0, tz]));
      }
    }
    void barCopies;
  } else if (kind === "log") {
    const radius = half(size.width);
    hitch(radius);
    addLeaf("log", { type: "tube", stations: [{ y: 0, outer: radius, inner: 0 }, { y: size.length, outer: radius, inner: 0 }] }, wood, AutoMovieArchetypeLocalFrame.facing([0, radius, prod(-0.5, size.length)], [0, 0, 1]));
  } else {
    const { width, length, height, bedLength, runnerWidth, runnerHeight, bedThickness } = size;
    const under = diff(height, bedThickness);
    const side = half(width);
    const supportLen = AutoMovieArchetypeMeasure.least([bedLength, length]);
    hitch(height);
    addSite("inside", AutoMovieArchetypeContact.pad({ frame: idFrame([0, height, 0]), width, depth: bedLength }));
    addBlock("bed", [neg(side), under, prod(-0.5, bedLength)], [side, height, half(bedLength)], wood);
    for (const [name, sign] of SIDES) {
      const x = prod(sign, diff(side, half(runnerWidth)));
      addBox(`runner${name}`, runnerWidth, runnerHeight, length, [x, half(runnerHeight), 0], wood);
      addBox(`support${name}`, runnerWidth, diff(under, runnerHeight), supportLen, [x, half(sum(runnerHeight, under)), 0], wood);
    }
  }

  uses.body = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(bodyPorts, bodySites));
  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses,
    joins,
    ports: pubPorts,
    sites: pubSites,
    ...(kind === "plough" ? { rig: { symmetries: [AutoMovieArchetypeLocalFrame.mirrorSides({ id: "leftRightGrip", across: "x", pairs: [["leftGrip", "rightGrip"]] })] } } : {}),
    totalKg: size.mass,
  });
}
