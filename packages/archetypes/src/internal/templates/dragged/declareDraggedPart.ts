import type {
  IAutoMovieModelDeclaration,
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
import { DRAGGED_COLORS } from "./DRAGGED_COLORS";
import { DRAGGED_CONSTRAINTS } from "./DRAGGED_CONSTRAINTS";
import { DRAGGED_LIMITS } from "./DRAGGED_LIMITS";
import { DRAGGED_REFERENCE } from "./DRAGGED_REFERENCE";
import { DRAGGED_UNITS } from "./DRAGGED_UNITS";
import type { DraggedColored } from "./DraggedColored";
import type { DraggedDimension } from "./DraggedDimension";
import type { DraggedKind } from "./DraggedKind";
import type { IDraggedPartInput } from "./IDraggedPartInput";
import type { IDraggedTines } from "./IDraggedTines";

type E = IAutoMovieModelDeclaration.IExpression<string>;

type Pt = readonly [E, E, E];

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
