import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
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
import { AutoMovieArchetypeFinish } from "../../../primitives/shapes/AutoMovieArchetypeFinish";
import type { AutoMovieArchetypeRange } from "../../../templates/architecture/AutoMovieArchetypeRange";
import { RANGE_CONSTANTS } from "./RANGE_CONSTANTS";

const { RANGE_BANDS, RANGE_BUILD, RANGE_COLORS, RANGE_UNITS } = RANGE_CONSTANTS;

type Dimension = AutoMovieArchetypeRange.Dimension;
type M = IAutoMovieModelDeclaration.IExpression<string>;
type P = readonly [M, M, M];
type Shape = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.IElement, string>["shape"];
type Site = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>;

const mul = AutoMovieArchetypeMeasure.product;
const sum = AutoMovieArchetypeMeasure.sum;
const diff = AutoMovieArchetypeMeasure.difference;
const PRINT = 0.0002;
const BOARD_DRAWING = AutoMovieArchetypeFinish.eased({ edge: 0.08 });
const ROD_DRAWING = AutoMovieArchetypeFinish.turned({
  meridian: [[0.86, 0], [0.96, 0.03], [1, 0.08], [1, 0.92], [0.96, 0.97], [0.86, 1]],
});

function place(at: P, out?: P, along?: P): IAutoMoviePartPort["frame"] {
  return out === undefined
    ? AutoMovieArchetypeLocalFrame.turns(at, [])
    : AutoMovieArchetypeLocalFrame.facing(at, out, along);
}

function boxBetween(
  low: P,
  high: P,
): { readonly shape: Shape; readonly at: P } {
  return {
    shape: {
      type: "box",
      width: diff(high[0], low[0]),
      height: diff(high[1], low[1]),
      depth: diff(high[2], low[2]),
    },
    at: [
      mul([0.5, sum([low[0], high[0]])]),
      mul([0.5, sum([low[1], high[1]])]),
      mul([0.5, sum([low[2], high[2]])]),
    ],
  };
}

function leaf(
  shape: Shape,
  material: string,
  color: string,
  roughness: number,
  weight: IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.Weight, string>,
  drawing?: IAutoMoviePartLeaf["drawing"],
  opacity?: number,
): IAutoMoviePartLeaf {
  return AutoMovieArchetypePart.leaf({
    element: {
      shape,
      material,
      color,
      roughness,
      ...(opacity === undefined ? {} : { opacity }),
      weight,
    },
    ports: { origin: { frame: place([0, 0, 0]), accepts: "base" } },
    ...(drawing === undefined ? {} : { drawing }),
  });
}

function midOf(key: Dimension): number {
  const entry = RANGE_BANDS[key]!;
  return "value" in entry ? entry.value : (entry.minimum + entry.maximum) / 2;
}

/** Pure two-layer declaration of a freestanding range with hob zones, oven door, bar pull and knobs. */
export function declareRangePart(
  params: AutoMovieArchetypeRange.IPartParams = {},
): IAutoMoviePartAssembly {
  const { build: own, colors: ownColors, sizes, mass: statedMass, drawings, ...stated } = params;
  const build = { ...RANGE_BUILD, ...own };
  const colors = { ...RANGE_COLORS, ...ownColors };
  const specimen = sizes === "specimen";

  const height: M = stated.height ?? (specimen ? { dimension: "height" } : midOf("height"));
  const width: M = stated.width ?? (specimen ? { dimension: "width" } : midOf("width"));
  const depth: M = stated.depth ?? (specimen ? { dimension: "depth" } : midOf("depth"));
  const mass: M = statedMass ?? (specimen ? { dimension: "mass" } : midOf("mass"));

  const x: M = mul([0.5, width]);
  const inner: M = diff(x, build.wall);
  const bodyD: M = diff(depth, build.door);
  const floor: M = sum([build.plinth, build.wall]);
  const rackTop: M = sum([floor, build.rack.height]);
  const under: M = diff(height, build.fascia);
  const clear: M = diff(bodyD, build.wall);
  const middle: M = sum([build.wall, mul([0.5, clear])]);
  const leafTop: M = diff(under, build.gap);

  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};
  const bodyPorts: Record<string, IAutoMoviePartPort> = {
    base: { frame: place([0, 0, 0]), accepts: "base" },
    ovenDoorMount: { frame: place([0, build.plinth, depth], [1, 0, 0], [0, 1, 0]), accepts: "support" },
  };
  const bodySites: Record<string, Site> = {
    top: AutoMovieArchetypeContact.pad({ width, depth: bodyD, frame: place([0, height, mul([0.5, bodyD])], [0, 1, 0], [1, 0, 0]) }),
    oven: {
      ...AutoMovieArchetypeContact.pad({
        frame: place([0, floor, middle], [0, 1, 0], [1, 0, 0]),
        width: mul([2, inner]),
        depth: clear,
      }),
      height: diff(under, floor),
    },
    rack: AutoMovieArchetypeContact.pad({ width: mul([2, inner]), depth: clear, frame: place([0, rackTop, middle], [0, 1, 0], [1, 0, 0]) }),
  };
  const exportedPorts: Record<string, IAutoMoviePartRef> = { base: AutoMovieArchetypePart.ref("body", "base") };
  const exportedSites: Record<string, IAutoMoviePartRef> = {};

  const mountBodyBox = (key: string, low: P, high: P, color: string, share: number): void => {
    const id = `body-${key}`;
    const b = boxBetween(low, high);
    bodyPorts[`solid-${key}`] = { frame: place(b.at), accepts: "support" };
    uses[id] = AutoMovieArchetypePart.use(leaf(b.shape, "steel", color, 0.45, { type: "allocated", share }, drawings?.[id] ?? BOARD_DRAWING));
    joins[id] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", `solid-${key}`), AutoMovieArchetypePart.ref(id, "origin"));
  };

  mountBodyBox("base", [mul([-1, x]), 0, 0], [x, floor, bodyD], colors.body, 8);
  mountBodyBox("sideRight", [mul([-1, x]), floor, 0], [mul([-1, inner]), under, bodyD], colors.body, 7);
  mountBodyBox("sideLeft", [inner, floor, 0], [x, under, bodyD], colors.body, 7);
  mountBodyBox("back", [mul([-1, inner]), floor, 0], [inner, under, build.wall], colors.dark, 7);
  mountBodyBox("hob", [mul([-1, x]), under, 0], [x, height, bodyD], colors.body, 15);
  mountBodyBox("rack", [mul([-1, inner]), diff(rackTop, build.rack.thickness), build.wall], [inner, rackTop, bodyD], colors.metal, 1.5);
  mountBodyBox("fascia", [mul([-1, x]), under, bodyD], [x, height, depth], colors.body, 3);
  mountBodyBox("plinth", [mul([-1, x]), 0, bodyD], [x, build.plinth, depth], colors.dark, 2);

  build.zones.forEach((zone, index) => {
    const n = index + 1;
    const zR = mul([0.5, zone.diameter]);
    const at: P = [mul([zone.x, width]), height, sum([mul([0.5, bodyD]), mul([zone.z, bodyD])])];
    bodySites[`zone${n}`] = AutoMovieArchetypeContact.round({ radius: zR, frame: place(at, [0, 1, 0], [1, 0, 0]) });

    const ringId = `body-zoneRing${n}`;
    bodyPorts[`solid-zoneRing${n}`] = { frame: place(at), accepts: "support" };
    uses[ringId] = AutoMovieArchetypePart.use(
      leaf(
        { type: "tube", stations: [{ y: 0, outer: zR, inner: diff(zR, build.ring) }, { y: PRINT, outer: zR, inner: diff(zR, build.ring) }] },
        "glass",
        colors.dark,
        0.05,
        { type: "drawing" },
        drawings?.[ringId],
        1,
      ),
    );
    joins[ringId] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", `solid-zoneRing${n}`), AutoMovieArchetypePart.ref(ringId, "origin"));

    const kName = `knob${n}`;
    const kRoot: P = [mul([zone.knob, width]), diff(height, mul([0.5, build.fascia])), depth];
    const kFaceZ: M = sum([depth, build.knob.length]);
    const kFaceFrame = place([kRoot[0], kRoot[1], kFaceZ], [0, 0, 1], [0, 1, 0]);
    const kJointFrame = kFaceFrame;
    bodyPorts[`${kName}Mount`] = { frame: kJointFrame, accepts: "support" };
    const kSite = AutoMovieArchetypeContact.round({ radius: build.knob.radius, frame: kFaceFrame });
    uses[kName] = AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.frame(
        {
          root: { frame: kJointFrame, accepts: "base" },
          "solid-knob": { frame: place(kRoot, [0, 0, 1], [1, 0, 0]), accepts: "support" },
          "solid-mark": {
            frame: place([
              kRoot[0],
              sum([kRoot[1], mul([diff(1, mul([0.5, build.knob.mark.height])), build.knob.radius])]),
              sum([kFaceZ, mul([0.5, build.knob.mark.depth])]),
            ]),
            accepts: "support",
          },
          [`${kName}Face`]: { frame: kFaceFrame, accepts: "support" },
        },
        { [`${kName}Face`]: kSite },
      ),
    );
    const knobId = `${kName}-knob`;
    const markId = `${kName}-mark`;
    uses[knobId] = AutoMovieArchetypePart.use(
      leaf(
        { type: "tube", stations: [{ y: 0, outer: build.knob.radius, inner: 0 }, { y: build.knob.length, outer: build.knob.radius, inner: 0 }] },
        "abs",
        colors.knob,
        0.5,
        { type: "allocated", share: 0.04 },
        drawings?.[knobId] ?? ROD_DRAWING,
      ),
    );
    uses[markId] = AutoMovieArchetypePart.use(
      leaf(
        { type: "box", width: mul([build.knob.mark.width, build.knob.radius]), height: mul([build.knob.mark.height, build.knob.radius]), depth: build.knob.mark.depth },
        "abs",
        colors.body,
        0.5,
        { type: "allocated", share: 0.001 },
        drawings?.[markId] ?? BOARD_DRAWING,
      ),
    );
    joins[kName] = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", `${kName}Mount`), AutoMovieArchetypePart.ref(kName, "root"), [0, build.knob.turn]);
    joins[knobId] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(kName, "solid-knob"), AutoMovieArchetypePart.ref(knobId, "origin"));
    joins[markId] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(kName, "solid-mark"), AutoMovieArchetypePart.ref(markId, "origin"));
    controls[kName] = { joint: kName };
    exportedPorts[`${kName}Face`] = AutoMovieArchetypePart.ref(kName, `${kName}Face`);
    exportedSites[`${kName}Face`] = AutoMovieArchetypePart.ref(kName, `${kName}Face`);
  });

  for (const [k, s] of Object.entries(bodySites)) {
    bodyPorts[k] = { frame: s.frame, accepts: "support" };
    exportedPorts[k] = AutoMovieArchetypePart.ref("body", k);
    exportedSites[k] = AutoMovieArchetypePart.ref("body", k);
  }
  uses.body = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(bodyPorts, bodySites));

  // Oven door + bar pull
  const pullY: M = diff(leafTop, build.handle.drop);
  const pullOutZ: M = sum([depth, build.handle.reach]);
  const pullInset: M = mul([0.5, diff(build.handle.length, mul([2, build.handle.radius]))]);
  const leafBox = boxBetween([mul([-1, x]), build.plinth, bodyD], [x, leafTop, depth]);
  const ovenGripSite = AutoMovieArchetypeContact.grip({
    length: build.handle.length,
    radius: build.handle.radius,
    frame: place([0, pullY, pullOutZ], [0, 0, 1], [1, 0, 0]),
  });
  uses.ovenDoor = AutoMovieArchetypePart.use(
    AutoMovieArchetypePart.frame(
      {
        root: { frame: place([0, build.plinth, depth], [1, 0, 0], [0, 1, 0]), accepts: "base" },
        "solid-leaf": { frame: place(leafBox.at), accepts: "support" },
        "solid-pull": { frame: place([mul([-0.5, build.handle.length]), pullY, pullOutZ], [1, 0, 0], [0, 1, 0]), accepts: "support" },
        "solid-pullFoot1": { frame: place([mul([-1, pullInset]), pullY, depth], [0, 0, 1], [1, 0, 0]), accepts: "support" },
        "solid-pullFoot2": { frame: place([pullInset, pullY, depth], [0, 0, 1], [1, 0, 0]), accepts: "support" },
        ovenGrip: { frame: ovenGripSite.frame, accepts: "support" },
      },
      { ovenGrip: ovenGripSite },
    ),
  );
  uses["ovenDoor-leaf"] = AutoMovieArchetypePart.use(leaf(leafBox.shape, "glass", colors.dark, 0.05, { type: "allocated", share: 12 }, drawings?.["ovenDoor-leaf"] ?? BOARD_DRAWING, 0.3));
  uses["ovenDoor-pull"] = AutoMovieArchetypePart.use(leaf({ type: "tube", stations: [{ y: 0, outer: build.handle.radius, inner: 0 }, { y: build.handle.length, outer: build.handle.radius, inner: 0 }] }, "steel", colors.metal, 0.45, { type: "allocated", share: 0.1 }, drawings?.["ovenDoor-pull"] ?? ROD_DRAWING));
  uses["ovenDoor-pullFoot1"] = AutoMovieArchetypePart.use(leaf({ type: "tube", stations: [{ y: 0, outer: build.handle.radius, inner: 0 }, { y: build.handle.reach, outer: build.handle.radius, inner: 0 }] }, "steel", colors.metal, 0.45, { type: "allocated", share: 0.1 }, drawings?.["ovenDoor-pullFoot1"] ?? ROD_DRAWING));
  uses["ovenDoor-pullFoot2"] = AutoMovieArchetypePart.use(leaf({ type: "tube", stations: [{ y: 0, outer: build.handle.radius, inner: 0 }, { y: build.handle.reach, outer: build.handle.radius, inner: 0 }] }, "steel", colors.metal, 0.45, { type: "allocated", share: 0.1 }, drawings?.["ovenDoor-pullFoot2"] ?? ROD_DRAWING));
  joins.ovenDoor = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", "ovenDoorMount"), AutoMovieArchetypePart.ref("ovenDoor", "root"), [0, build.swing]);
  joins["ovenDoor-leaf"] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("ovenDoor", "solid-leaf"), AutoMovieArchetypePart.ref("ovenDoor-leaf", "origin"));
  joins["ovenDoor-pull"] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("ovenDoor", "solid-pull"), AutoMovieArchetypePart.ref("ovenDoor-pull", "origin"));
  joins["ovenDoor-pullFoot1"] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("ovenDoor", "solid-pullFoot1"), AutoMovieArchetypePart.ref("ovenDoor-pullFoot1", "origin"));
  joins["ovenDoor-pullFoot2"] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("ovenDoor", "solid-pullFoot2"), AutoMovieArchetypePart.ref("ovenDoor-pullFoot2", "origin"));
  controls.ovenDoor = { joint: "ovenDoor" };
  exportedPorts.ovenGrip = AutoMovieArchetypePart.ref("ovenDoor", "ovenGrip");
  exportedSites.ovenGrip = AutoMovieArchetypePart.ref("ovenDoor", "ovenGrip");

  const numeric: Record<string, number> = {};
  for (const [k, v] of Object.entries({ height, width, depth, mass })) {
    if (typeof v === "number") numeric[k] = v;
  }

  return AutoMovieArchetypePart.assemble({
    base: "body",
    draw: AutoMovieArchetypeDraw.draw<Dimension>({
      family: "range",
      units: RANGE_UNITS,
      ...(specimen ? {} : { bands: RANGE_BANDS }),
      fixed: numeric,
      limits: {
        height: AutoMovieArchetypeDraw.limitRange<Dimension>("m", 0, null, "Range height.", { open: "minimum", ...(specimen ? { required: true } : {}) }),
        width: AutoMovieArchetypeDraw.limitRange<Dimension>("m", 0, null, "Range width.", { open: "minimum", ...(specimen ? { required: true } : {}) }),
        depth: AutoMovieArchetypeDraw.limitRange<Dimension>("m", 0, null, "Range depth.", { open: "minimum", ...(specimen ? { required: true } : {}) }),
        mass: AutoMovieArchetypeDraw.limitRange<Dimension>("kg", 0, null, "Range mass.", { open: "minimum", ...(specimen ? { required: true } : {}) }),
      },
    }),
    uses,
    joins,
    ports: exportedPorts,
    sites: exportedSites,
    controls,
    totalKg: mass,
  });
}
