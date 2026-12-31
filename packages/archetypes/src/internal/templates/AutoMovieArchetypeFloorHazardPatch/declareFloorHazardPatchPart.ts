import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartFixed,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeCoupling } from "../../../primitives/physics/AutoMovieArchetypeCoupling";
import { AutoMovieArchetypeFinish } from "../../../primitives/shapes/AutoMovieArchetypeFinish";
import type { AutoMovieArchetypeFloorHazardPatch } from "../../../templates/architecture/AutoMovieArchetypeFloorHazardPatch";
import { FLOOR_HAZARD_PATCH_CONSTANTS } from "./FLOOR_HAZARD_PATCH_CONSTANTS";
const { FLOOR_HAZARD_REFERENCE, FLOOR_HAZARD_SIGN_BUILD, FLOOR_HAZARD_SIGN_COLORS, FLOOR_HAZARD_UNITS, FLOOR_HAZARD_WATER_LOOKS } = FLOOR_HAZARD_PATCH_CONSTANTS;

type M = IAutoMovieModelDeclaration.IExpression<string>;
type P = readonly [M, M, M];
type SignDim = "width" | "height" | "spread" | "panel" | "mass" | "upperEdge" | "halfSpan" | "panelLength" | "lean";

const WATER_DENSITY = 1000;
const mul = AutoMovieArchetypeMeasure.product;
const sum = AutoMovieArchetypeMeasure.sum;
const diff = AutoMovieArchetypeMeasure.difference;
const sqrt = AutoMovieArchetypeMeasure.sqrt;
const atan = AutoMovieArchetypeMeasure.atan;
const ratio = AutoMovieArchetypeMeasure.ratio;

const CAP_DRAWING = AutoMovieArchetypeFinish.eased({ edge: 0.08 });
const PANEL_DRAWING = AutoMovieArchetypeFinish.edged({
  along: "y",
  unit: "z",
  corner: 0.15,
  stations: [[0, 0], [1, 0, -0.15], [1, 0.15]],
});
const HANDLE_DRAWING = AutoMovieArchetypeFinish.turned({
  meridian: [[0.9, 0], [1, 0.08], [1, 0.92], [0.9, 1]],
});

function place(at: P, out?: P, along?: P): IAutoMoviePartPort["frame"] {
  return out === undefined
    ? AutoMovieArchetypeLocalFrame.turns(at, [])
    : AutoMovieArchetypeLocalFrame.facing(at, out, along);
}

/** Declare a puddle, wet floor patch or folding wet floor sign as a reusable part. */
export function declareFloorHazardPatchPart(
  params: AutoMovieArchetypeFloorHazardPatch.IPartParams = { kind: "puddle" },
): IAutoMoviePartAssembly {
  return params.kind === "wetFloorSign" ? declareSign(params) : declareWater(params);
}

function declareWater(params: AutoMovieArchetypeFloorHazardPatch.IWaterPartParams): IAutoMoviePartAssembly {
  const ref = FLOOR_HAZARD_REFERENCE[params.kind];
  const footprint = params.footprint ?? ref.footprint;
  const look = { ...FLOOR_HAZARD_WATER_LOOKS[params.kind], ...params.look };
  const thickness: M = params.thickness ?? ref.thickness;
  const perimeterSite: IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string> = {
    frame: place([0, thickness, 0]),
    surface: { type: "patch", outline: footprint },
  };
  const centerSite = AutoMovieArchetypeContact.point({ frame: place([0, thickness, 0]) });
  return AutoMovieArchetypePart.assemble({
    base: "body",
    draw: AutoMovieArchetypeDraw.draw<"thickness">({
      family: "floorHazardPatch",
      units: { thickness: "m" },
      ...(typeof thickness === "number" ? { fixed: { thickness } } : {}),
      limits: { thickness: AutoMovieArchetypeDraw.limitPositive("m", "The water stands on the floor.") },
    }),
    uses: {
      body: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.frame(
          {
            base: { frame: place([0, 0, 0]), accepts: "both" },
            water: { frame: place([0, mul([0.5, thickness]), 0], [0, 0, -1], [1, 0, 0]), accepts: "support" },
            perimeter: { frame: perimeterSite.frame, accepts: "support" },
            center: { frame: centerSite.frame, accepts: "support" },
          },
          { perimeter: perimeterSite, center: centerSite },
        ),
      ),
      water: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.leaf({
          element: {
            shape: { type: "extrusion", outer: footprint.map(({ x, z }) => ({ x, y: -z })), depth: thickness },
            material: "composite",
            color: look.color,
            opacity: look.opacity,
            roughness: look.roughness,
            weight: { type: "density", kgPerM3: WATER_DENSITY },
          },
          ports: { origin: { frame: place([0, 0, 0]), accepts: "base" } },
        }),
      ),
    },
    joins: {
      water: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "water"), AutoMovieArchetypePart.ref("water", "origin")),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("body", "base"),
      perimeter: AutoMovieArchetypePart.ref("body", "perimeter"),
      center: AutoMovieArchetypePart.ref("body", "center"),
    },
    sites: {
      perimeter: AutoMovieArchetypePart.ref("body", "perimeter"),
      center: AutoMovieArchetypePart.ref("body", "center"),
    },
  });
}

function declareSign(params: AutoMovieArchetypeFloorHazardPatch.ISignPartParams): IAutoMoviePartAssembly {
  const ref = FLOOR_HAZARD_REFERENCE.wetFloorSign;
  const build = { ...FLOOR_HAZARD_SIGN_BUILD, ...params.build };
  const colors = { ...FLOOR_HAZARD_SIGN_COLORS, ...params.colors };
  const { bar, rod, rise, cap, capDepth, warning } = build;

  const width: M = params.width ?? ref.width;
  const height: M = params.height ?? ref.height;
  const spread: M = params.spread ?? ref.spread;
  const panel: M = params.panel ?? ref.panel;
  const mass: M = params.mass ?? ref.mass;

  const headDrop: M = sum([rise, rod, cap]);
  const upperEdge: M = diff(height, headDrop);
  const halfSpan: M = mul([0.5, diff(spread, panel)]);
  const panelLength: M = sqrt(sum([mul([upperEdge, upperEdge]), mul([halfSpan, halfSpan])]));
  const lean: M = atan(ratio(halfSpan, upperEdge));
  const capTop: M = sum([upperEdge, cap]);
  const capCenterY: M = sum([upperEdge, mul([0.5, cap])]);
  const handleY: M = sum([capTop, rise]);
  const ink: M = mul([0.01, panel]);
  const scale = ({ x, y }: AutoMovieArchetypeFloorHazardPatch.IMark) => ({ x: mul([x, width]), y: mul([y, width]) });
  const markShape = {
    type: "extrusion" as const,
    outer: warning.outline.map(scale),
    holes: [warning.hole.map(scale)],
    depth: ink,
  };

  const makePanel = (side: 1 | -1): IAutoMoviePartAssembly => {
    const panelZ: M = mul([0.5 * side, panel]);
    const warnZ: M = mul([side, sum([panel, mul([0.5, ink])])]);
    return AutoMovieArchetypePart.assemble({
      base: "hinge",
      uses: {
        hinge: AutoMovieArchetypePart.use(
          AutoMovieArchetypePart.frame({
            base: { frame: place([0, 0, 0], [side, 0, 0], [0, 1, 0]), accepts: "base" },
            panel: { frame: AutoMovieArchetypeLocalFrame.turns([0, mul([-0.5, panelLength]), panelZ], [{ axis: "x", degrees: mul([-side, lean]) }]), accepts: "support" },
            warning: {
              frame: AutoMovieArchetypeLocalFrame.turns(
                [0, mul([-0.5, panelLength]), warnZ],
                side === 1 ? [{ axis: "x", degrees: mul([-side, lean]) }] : [{ axis: "x", degrees: mul([-side, lean]) }, { axis: "y", degrees: 180 }],
              ),
              accepts: "support",
            },
          }),
        ),
        panel: AutoMovieArchetypePart.use(
          AutoMovieArchetypePart.leaf({
            element: { shape: { type: "box", width, height: panelLength, depth: panel }, material: "plastic", color: colors.sign, weight: { type: "allocated", share: 1 } },
            ports: { origin: { frame: place([0, 0, 0]), accepts: "base" } },
            drawing: PANEL_DRAWING,
          }),
        ),
        warning: AutoMovieArchetypePart.use(
          AutoMovieArchetypePart.leaf({
            element: { shape: markShape, material: "plastic", color: colors.warning, weight: { type: "drawing" } },
            ports: { origin: { frame: place([0, 0, 0]), accepts: "base" } },
          }),
        ),
      },
      joins: {
        panel: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("hinge", "panel"), AutoMovieArchetypePart.ref("panel", "origin")),
        warning: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("hinge", "warning"), AutoMovieArchetypePart.ref("warning", "origin")),
      },
      ports: { base: AutoMovieArchetypePart.ref("hinge", "base") },
    });
  };

  const gripSite = AutoMovieArchetypeContact.grip({
    length: diff(bar, mul([2, rod])),
    radius: rod,
    frame: place([0, handleY, 0], [0, 1, 0], [1, 0, 0]),
  });
  const rodLeaf = (len: M, drawing?: IAutoMoviePartLeaf["drawing"]) =>
    AutoMovieArchetypePart.leaf({
      element: { shape: { type: "tube", stations: [{ y: 0, outer: rod }, { y: len, outer: rod }] }, material: "plastic", color: colors.sign, weight: { type: "allocated", share: 1 } },
      ports: { origin: { frame: place([0, 0, 0]), accepts: "base" } },
      ...(drawing === undefined ? {} : { drawing }),
    });

  const framePorts: Record<string, IAutoMoviePartPort> = {
    base: { frame: place([0, 0, 0]), accepts: "both" },
    cap: { frame: place([0, capCenterY, 0]), accepts: "support" },
    "handle-post-left": { frame: place([mul([0.5, bar]), capCenterY, 0]), accepts: "support" },
    "handle-post-right": { frame: place([mul([-0.5, bar]), capCenterY, 0]), accepts: "support" },
    handle: { frame: place([mul([-0.5, bar]), handleY, 0], [1, 0, 0], [0, 1, 0]), accepts: "support" },
    frontFold: { frame: place([0, upperEdge, 0], [1, 0, 0], [0, 1, 0]), accepts: "support" },
    backFold: { frame: place([0, upperEdge, 0], [-1, 0, 0], [0, 1, 0]), accepts: "support" },
    signGrip: { frame: gripSite.frame, accepts: "support" },
  };
  const postLen: M = sum([rise, mul([0.5, cap])]);
  const uses: Record<string, IAutoMoviePartUse> = {
    body: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(framePorts, { signGrip: gripSite })),
    cap: AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.leaf({
        element: { shape: { type: "box", width, height: cap, depth: mul([capDepth, panel]) }, material: "plastic", color: colors.sign, weight: { type: "allocated", share: 1 } },
        ports: { origin: { frame: place([0, 0, 0]), accepts: "base" } },
        drawing: CAP_DRAWING,
      }),
    ),
    "handle-post-left": AutoMovieArchetypePart.use(rodLeaf(postLen)),
    "handle-post-right": AutoMovieArchetypePart.use(rodLeaf(postLen)),
    handle: AutoMovieArchetypePart.use(rodLeaf(bar, HANDLE_DRAWING)),
    front: AutoMovieArchetypePart.use(makePanel(1)),
    back: AutoMovieArchetypePart.use(makePanel(-1)),
  };
  const joins: Record<string, IAutoMoviePartFixed | ReturnType<typeof AutoMovieArchetypePart.hinge>> = {
    cap: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "cap"), AutoMovieArchetypePart.ref("cap", "origin")),
    "handle-post-left": AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "handle-post-left"), AutoMovieArchetypePart.ref("handle-post-left", "origin")),
    "handle-post-right": AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "handle-post-right"), AutoMovieArchetypePart.ref("handle-post-right", "origin")),
    handle: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "handle"), AutoMovieArchetypePart.ref("handle", "origin")),
    frontFold: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", "frontFold"), AutoMovieArchetypePart.ref("front", "base"), [0, lean]),
    backFold: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", "backFold"), AutoMovieArchetypePart.ref("back", "base"), [0, lean], { drive: "follower" }),
  };

  const numeric: Record<string, number> = {};
  for (const [k, v] of Object.entries({ width, height, spread, panel, mass })) {
    if (typeof v === "number") numeric[k] = v;
  }
  const constraints: readonly IAutoMovieModelConstraint<SignDim>[] = [
    { terms: { upperEdge: 1 }, minimum: 0, open: "minimum", reason: "The cap stays over the floor." },
    { terms: { spread: 1, panel: -1 }, minimum: 0, open: "minimum", reason: "The panels stand apart at the floor." },
  ];

  return AutoMovieArchetypePart.assemble({
    base: "body",
    draw: AutoMovieArchetypeDraw.draw<SignDim>({
      family: "floorHazardPatch",
      units: { ...FLOOR_HAZARD_UNITS, upperEdge: "m", halfSpan: "m", panelLength: "m", lean: "degrees" },
      fixed: numeric,
      laws: {
        upperEdge: AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.quantity<SignDim>("height"), AutoMovieArchetypeMeasure.quantity<SignDim>("panel")),
        halfSpan: AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.quantity<SignDim>("spread")]),
        panelLength: AutoMovieArchetypeMeasure.sqrt(AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.power(AutoMovieArchetypeMeasure.quantity<SignDim>("upperEdge"), 2), AutoMovieArchetypeMeasure.power(AutoMovieArchetypeMeasure.quantity<SignDim>("halfSpan"), 2)])),
        lean: AutoMovieArchetypeMeasure.atan(AutoMovieArchetypeMeasure.ratio(AutoMovieArchetypeMeasure.quantity<SignDim>("halfSpan"), AutoMovieArchetypeMeasure.quantity<SignDim>("upperEdge"))),
      },
      limits: {
        width: AutoMovieArchetypeDraw.limitPositive("m", "The panels show the warning."),
        height: AutoMovieArchetypeDraw.limitPositive("m", "The sign stands on the floor."),
        spread: AutoMovieArchetypeDraw.limitPositive("m", "The panels lean against each other."),
        panel: AutoMovieArchetypeDraw.limitPositive("m", "A panel is a solid sheet."),
        mass: AutoMovieArchetypeDraw.limitPositive("kg", "Weigh the sign."),
      },
      constraints,
    }),
    uses,
    joins,
    controls: {
      frontFold: { joint: "frontFold" },
      backFold: { joint: "backFold" },
    },
    ports: {
      base: AutoMovieArchetypePart.ref("body", "base"),
      signGrip: AutoMovieArchetypePart.ref("body", "signGrip"),
    },
    sites: { signGrip: AutoMovieArchetypePart.ref("body", "signGrip") },
    rig: {
      couplings: [AutoMovieArchetypeCoupling.follow({ id: "backFoldGear", leader: "frontFold", follower: "backFold" })],
    },
    totalKg: mass,
  });
}
