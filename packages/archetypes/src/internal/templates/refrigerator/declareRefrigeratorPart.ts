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
import type { AutoMovieArchetypeRefrigerator } from "../../../templates/architecture/AutoMovieArchetypeRefrigerator";
import { REFRIGERATOR_CONSTANTS } from "./REFRIGERATOR_CONSTANTS";

const { REFRIGERATOR_BANDS, REFRIGERATOR_BUILD, REFRIGERATOR_COLORS, REFRIGERATOR_UNITS } = REFRIGERATOR_CONSTANTS;

type Dimension = AutoMovieArchetypeRefrigerator.Dimension;
type M = IAutoMovieModelDeclaration.IExpression<string>;
type P = readonly [M, M, M];
type Shape = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.IElement, string>["shape"];

const mul = AutoMovieArchetypeMeasure.product;
const sum = AutoMovieArchetypeMeasure.sum;
const diff = AutoMovieArchetypeMeasure.difference;
const ratio = AutoMovieArchetypeMeasure.ratio;
const BOARD_DRAWING = AutoMovieArchetypeFinish.eased({ edge: 0.08 });
const ROD_DRAWING = AutoMovieArchetypeFinish.turned({
  meridian: [[0.86, 0], [0.96, 0.03], [1, 0.08], [1, 0.92], [0.96, 0.97], [0.86, 1]],
});

function place(at: P, out?: P, along?: P): IAutoMoviePartPort["frame"] {
  return out === undefined
    ? AutoMovieArchetypeLocalFrame.turns(at, [])
    : AutoMovieArchetypeLocalFrame.facing(at, out, along);
}

function boxBetween(low: P, high: P): { readonly shape: Shape; readonly at: P } {
  return {
    shape: { type: "box", width: diff(high[0], low[0]), height: diff(high[1], low[1]), depth: diff(high[2], low[2]) },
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
  share: number,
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
      weight: { type: "allocated", share },
    },
    ports: { origin: { frame: place([0, 0, 0]), accepts: "base" } },
    ...(drawing === undefined ? {} : { drawing }),
  });
}

function midOf(key: Dimension): number {
  const entry = REFRIGERATOR_BANDS[key]!;
  return "value" in entry ? entry.value : (entry.minimum + entry.maximum) / 2;
}

/** Pure two-layer declaration of a fridge over a freezer with hinged doors, handles and shelves. */
export function declareRefrigeratorPart(
  params: AutoMovieArchetypeRefrigerator.IPartParams = {},
): IAutoMoviePartAssembly {
  const { build: own, colors: ownColors, sizes, mass: statedMass, drawings, ...stated } = params;
  const build = { ...REFRIGERATOR_BUILD, ...own };
  const colors = { ...REFRIGERATOR_COLORS, ...ownColors };
  const specimen = sizes === "specimen";

  const height: M = stated.height ?? (specimen ? { dimension: "height" } : midOf("height"));
  const width: M = stated.width ?? (specimen ? { dimension: "width" } : midOf("width"));
  const depth: M = stated.depth ?? (specimen ? { dimension: "depth" } : midOf("depth"));
  const pullHeight: M = stated.pullHeight ?? (specimen ? { dimension: "pullHeight" } : midOf("pullHeight"));
  const mass: M = statedMass ?? (specimen ? { dimension: "mass" } : midOf("mass"));

  const x: M = mul([0.5, width]);
  const inner: M = diff(width, mul([2, build.wall]));
  const face: M = diff(depth, build.handle.reach);
  const carcass: M = diff(face, build.door);
  const clear: M = diff(carcass, build.wall);
  const inside: M = diff(height, mul([3, build.wall]));
  const sill: M = sum([build.wall, mul([build.freezer, inside])]);
  const divider: M = sum([sill, build.wall]);

  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};
  const bodyPorts: Record<string, IAutoMoviePartPort> = {
    base: { frame: place([0, 0, 0]), accepts: "base" },
  };
  const exportedPorts: Record<string, IAutoMoviePartRef> = { base: AutoMovieArchetypePart.ref("body", "base") };
  const exportedSites: Record<string, IAutoMoviePartRef> = {};

  const mountBodyBox = (key: string, low: P, high: P, material: string, color: string, roughness: number, share: number): void => {
    const id = `body-${key}`;
    const b = boxBetween(low, high);
    bodyPorts[`solid-${key}`] = { frame: place(b.at), accepts: "support" };
    uses[id] = AutoMovieArchetypePart.use(leaf(b.shape, material, color, roughness, share, drawings?.[id] ?? BOARD_DRAWING));
    joins[id] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", `solid-${key}`), AutoMovieArchetypePart.ref(id, "origin"));
  };

  // Hollow carcass boards: left (+X), right (-X), back (-Z), bottom, roof
  const rightX: M = sum([mul([-1, x]), build.wall]);
  const leftX: M = diff(x, build.wall);
  mountBodyBox("left", [leftX, 0, 0], [x, height, carcass], "steel", colors.body, 0.45, 6);
  mountBodyBox("right", [mul([-1, x]), 0, 0], [rightX, height, carcass], "steel", colors.body, 0.45, 6);
  mountBodyBox("back", [rightX, 0, 0], [leftX, height, build.wall], "steel", colors.body, 0.45, 6);
  mountBodyBox("bottom", [rightX, 0, build.wall], [leftX, build.wall, carcass], "steel", colors.body, 0.45, 6);
  mountBodyBox("roof", [rightX, diff(height, build.wall), build.wall], [leftX, height, carcass], "steel", colors.body, 0.45, 6);
  mountBodyBox("divider", [mul([-0.5, inner]), sill, build.wall], [mul([0.5, inner]), divider, carcass], "polystyrene", colors.body, 0.45, 2);

  // Two hinged doors on +X side with vertical bar pulls
  const addDoor = (doorId: string, gripName: string, low: M, high: M, pullY: M, share: number): void => {
    const hingeFrame = place([x, pullY, face], [0, 1, 0], [-1, 0, 0]);
    bodyPorts[`${doorId}Mount`] = { frame: hingeFrame, accepts: "support" };
    const leafBox = boxBetween([mul([-1, x]), low, carcass], [x, high, face]);
    const barX: M = sum([mul([-1, x]), build.handle.radius]);
    const stand: M = diff(build.handle.reach, build.handle.radius);
    const barOutZ: M = sum([face, stand]);
    const inset: M = mul([0.5, diff(build.handle.length, mul([2, build.handle.radius]))]);
    const gripSite = AutoMovieArchetypeContact.grip({
      length: build.handle.length,
      radius: build.handle.radius,
      frame: place([barX, pullY, barOutZ], [0, 0, 1], [0, 1, 0]),
    });
    uses[doorId] = AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.frame(
        {
          root: { frame: hingeFrame, accepts: "base" },
          "solid-leaf": { frame: place(leafBox.at), accepts: "support" },
          "solid-pull": { frame: place([barX, diff(pullY, mul([0.5, build.handle.length])), barOutZ], [0, 1, 0], [1, 0, 0]), accepts: "support" },
          "solid-pullFoot1": { frame: place([barX, diff(pullY, inset), face], [0, 0, 1], [1, 0, 0]), accepts: "support" },
          "solid-pullFoot2": { frame: place([barX, sum([pullY, inset]), face], [0, 0, 1], [1, 0, 0]), accepts: "support" },
          [gripName]: { frame: gripSite.frame, accepts: "support" },
        },
        { [gripName]: gripSite },
      ),
    );
    const leafId = `${doorId}-leaf`;
    const pullId = `${doorId}-pull`;
    const foot1Id = `${doorId}-pullFoot1`;
    const foot2Id = `${doorId}-pullFoot2`;
    uses[leafId] = AutoMovieArchetypePart.use(leaf(leafBox.shape, "steel", colors.body, 0.45, share, drawings?.[leafId] ?? BOARD_DRAWING));
    uses[pullId] = AutoMovieArchetypePart.use(leaf({ type: "tube", stations: [{ y: 0, outer: build.handle.radius, inner: 0 }, { y: build.handle.length, outer: build.handle.radius, inner: 0 }] }, "aluminium", colors.metal, 0.4, 0.1, drawings?.[pullId] ?? ROD_DRAWING));
    uses[foot1Id] = AutoMovieArchetypePart.use(leaf({ type: "tube", stations: [{ y: 0, outer: build.handle.radius, inner: 0 }, { y: stand, outer: build.handle.radius, inner: 0 }] }, "aluminium", colors.metal, 0.4, 0.1, drawings?.[foot1Id] ?? ROD_DRAWING));
    uses[foot2Id] = AutoMovieArchetypePart.use(leaf({ type: "tube", stations: [{ y: 0, outer: build.handle.radius, inner: 0 }, { y: stand, outer: build.handle.radius, inner: 0 }] }, "aluminium", colors.metal, 0.4, 0.1, drawings?.[foot2Id] ?? ROD_DRAWING));
    joins[doorId] = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", `${doorId}Mount`), AutoMovieArchetypePart.ref(doorId, "root"), [0, build.swing]);
    joins[leafId] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(doorId, "solid-leaf"), AutoMovieArchetypePart.ref(leafId, "origin"));
    joins[pullId] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(doorId, "solid-pull"), AutoMovieArchetypePart.ref(pullId, "origin"));
    joins[foot1Id] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(doorId, "solid-pullFoot1"), AutoMovieArchetypePart.ref(foot1Id, "origin"));
    joins[foot2Id] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(doorId, "solid-pullFoot2"), AutoMovieArchetypePart.ref(foot2Id, "origin"));
    controls[doorId] = { joint: doorId };
    exportedPorts[gripName] = AutoMovieArchetypePart.ref(doorId, gripName);
    exportedSites[gripName] = AutoMovieArchetypePart.ref(doorId, gripName);
  };

  addDoor("fridgeDoor", "fridgeGrip", divider, height, pullHeight, 10);
  addDoor("freezerDoor", "freezerGrip", 0, divider, diff(divider, mul([0.5, build.handle.length])), 5);
  uses.body = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(bodyPorts));

  // Counted glass shelves group
  const shelfTop: M = sum([
    divider,
    mul([ratio({ dimension: "{shelf}" }, sum([build.shelves, 1])), mul([diff(1, build.freezer), inside])]),
  ]);
  const shelfBox = boxBetween([mul([-0.5, inner]), diff(shelfTop, build.glass), build.wall], [mul([0.5, inner]), shelfTop, carcass]);
  const shelfSiteFrame = place([0, shelfTop, sum([build.wall, mul([0.5, clear])])], [0, 1, 0], [1, 0, 0]);
  const shelfSite = AutoMovieArchetypeContact.pad({ width: inner, depth: clear, frame: shelfSiteFrame });
  const shelfLeaf = leaf(shelfBox.shape, "glass", colors.shelf, 0.05, 3.5, BOARD_DRAWING, 0.3);
  const shelfRef = AutoMovieArchetypePart.ref("body", "shelf{shelf}");

  const childDrawings = drawings === undefined ? undefined : Object.fromEntries(
    Object.entries(drawings).flatMap(([k, d]) => (d === undefined || Object.hasOwn(uses, k) ? [] : [[k, d] as const])),
  );

  const numeric: Record<string, number> = {};
  for (const [k, v] of Object.entries({ height, width, depth, pullHeight, mass })) {
    if (typeof v === "number") numeric[k] = v;
  }

  return AutoMovieArchetypePart.assemble({
    base: "body",
    draw: AutoMovieArchetypeDraw.draw<Dimension>({
      family: "refrigerator",
      units: REFRIGERATOR_UNITS,
      ...(specimen ? {} : { bands: REFRIGERATOR_BANDS }),
      fixed: numeric,
      limits: {
        height: AutoMovieArchetypeDraw.limitRange<Dimension>("m", 0, null, "Refrigerator height.", { open: "minimum", ...(specimen ? { required: true } : {}) }),
        width: AutoMovieArchetypeDraw.limitRange<Dimension>("m", 0, null, "Refrigerator width.", { open: "minimum", ...(specimen ? { required: true } : {}) }),
        depth: AutoMovieArchetypeDraw.limitRange<Dimension>("m", 0, null, "Refrigerator depth.", { open: "minimum", ...(specimen ? { required: true } : {}) }),
        pullHeight: AutoMovieArchetypeDraw.limitRange<Dimension>("m", 0, null, "Fridge handle height.", { open: "minimum", ...(specimen ? { required: true } : {}) }),
        mass: AutoMovieArchetypeDraw.limitRange<Dimension>("kg", 0, null, "Refrigerator mass.", { open: "minimum", ...(specimen ? { required: true } : {}) }),
      },
    }),
    groups: [
      {
        count: { name: "shelves", value: build.shelves, least: 0, reason: "A fridge can stand on its divider alone." },
        index: "shelf",
        first: 1,
        each: {
          uses: { "body-shelf{shelf}": AutoMovieArchetypePart.use(shelfLeaf) },
          childPorts: {
            body: {
              "solid-shelf{shelf}": { frame: place(shelfBox.at), accepts: "support" },
              "shelf{shelf}": { frame: shelfSiteFrame, accepts: "support" },
            },
          },
          childSites: {
            body: { "shelf{shelf}": shelfSite },
          },
          joins: {
            "body-shelf{shelf}": AutoMovieArchetypePart.fixed(
              AutoMovieArchetypePart.ref("body", "solid-shelf{shelf}"),
              AutoMovieArchetypePart.ref("body-shelf{shelf}", "origin"),
            ),
          },
          ports: { "shelf{shelf}": shelfRef },
          sites: { "shelf{shelf}": shelfRef },
        },
      },
    ],
    ...(childDrawings === undefined ? {} : { childDrawings }),
    uses,
    joins,
    ports: exportedPorts,
    sites: exportedSites,
    controls,
    totalKg: mass,
  });
}
