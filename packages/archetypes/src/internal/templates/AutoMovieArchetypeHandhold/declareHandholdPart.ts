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
import { AutoMovieArchetypeFinish } from "../../../primitives/shapes/AutoMovieArchetypeFinish";
import type { AutoMovieArchetypeHandhold } from "../../../templates/architecture/AutoMovieArchetypeHandhold";
import { HANDHOLD_CONSTANTS } from "./HANDHOLD_CONSTANTS";
const { HANDHOLD_BANDS, HANDHOLD_BUILD, HANDHOLD_COLORS, HANDHOLD_STRAPS, HANDHOLD_UNITS } = HANDHOLD_CONSTANTS;

type Dimension = AutoMovieArchetypeHandhold.Dimension;
type M = IAutoMovieModelDeclaration.IExpression<string>;
type P = readonly [M, M, M];

const mul = AutoMovieArchetypeMeasure.product;
const sum = AutoMovieArchetypeMeasure.sum;
const diff = AutoMovieArchetypeMeasure.difference;
const BAR_DRAWING = AutoMovieArchetypeFinish.turned({
  meridian: [
    [0.92, 0],
    [1, 0.04],
    [1, 0.96],
    [0.92, 1],
  ],
});
const CLAMP_DRAWING = AutoMovieArchetypeFinish.eased({ edge: 0.05 });

function place(at: P, out?: P, along?: P): IAutoMoviePartPort["frame"] {
  return out === undefined
    ? AutoMovieArchetypeLocalFrame.turns(at, [])
    : AutoMovieArchetypeLocalFrame.facing(at, out, along);
}

function poleAssembly(
  params: AutoMovieArchetypeHandhold.IPartParams,
  colors: Record<AutoMovieArchetypeHandhold.Colored, string>,
): IAutoMoviePartAssembly {
  const height: M = params.height ?? 1.778;
  const diameter: M = params.diameter ?? 0.035;
  const mass: M = params.mass ?? 3;
  const radius: M = mul([0.5, diameter]);
  const midY: M = mul([0.5, height]);

  const poleSite = AutoMovieArchetypeContact.grip({
    length: height,
    radius,
    frame: place([0, midY, 0], [0, 1, 0], [1, 0, 0]),
  });

  const poleLeaf: IAutoMoviePartLeaf = AutoMovieArchetypePart.leaf({
    element: {
      shape: {
        type: "tube",
        stations: [
          { y: 0, outer: radius },
          { y: height, outer: radius },
        ],
      },
      material: "steel",
      color: colors.pole,
      weight: { type: "allocated", share: 1 },
    },
    ports: {
      base: { frame: place([0, 0, 0]), accepts: "base" },
      pole: { frame: poleSite.frame, accepts: "support" },
    },
    sites: { pole: poleSite },
    drawing: BAR_DRAWING,
  });

  const numeric: Record<string, number> = {};
  for (const [k, v] of Object.entries({ height, diameter, mass })) {
    if (typeof v === "number") numeric[k] = v;
  }

  return AutoMovieArchetypePart.assemble({
    base: "pole",
    draw: AutoMovieArchetypeDraw.draw<Dimension>({
      family: "handhold",
      units: HANDHOLD_UNITS,
      bands: HANDHOLD_BANDS.pole,
      fixed: numeric,
      limits: {
        height: AutoMovieArchetypeDraw.limitPositive("m", "Grab pole height."),
        diameter: AutoMovieArchetypeDraw.limitPositive("m", "Grab pole diameter."),
        mass: AutoMovieArchetypeDraw.limitPositive("kg", "Grab pole mass."),
      },
    }),
    uses: { pole: AutoMovieArchetypePart.use(poleLeaf) },
    joins: {},
    ports: {
      base: AutoMovieArchetypePart.ref("pole", "base"),
      pole: AutoMovieArchetypePart.ref("pole", "pole"),
    },
    sites: {
      pole: AutoMovieArchetypePart.ref("pole", "pole"),
    },
    totalKg: mass,
    ground: AutoMovieArchetypePart.ground({ stands: true }),
  });
}

function strapAssembly(
  params: AutoMovieArchetypeHandhold.IPartParams,
  colors: Record<AutoMovieArchetypeHandhold.Colored, string>,
): IAutoMoviePartAssembly {
  const build = { ...HANDHOLD_BUILD, ...params.build };
  const strapOpt = params.strap === undefined ? undefined : HANDHOLD_STRAPS[params.strap];
  const height: M = params.height ?? 1.778;
  const diameter: M = params.diameter ?? 0.035;
  const length: M = params.length ?? strapOpt?.figures.length ?? 0.625;
  const run: M = params.run ?? 0.4;
  const tape: M = params.tape ?? 0.02;
  const mass: M = params.mass ?? strapOpt?.figures.mass ?? 0.1;

  const railRadius: M = mul([0.5, diameter]);
  const clampWidth: M = mul([build.clampWidth, tape]);
  const clampOuter: M = sum([railRadius, build.clamp]);
  const dropLen: M = diff(diff(length, build.loop), railRadius);
  const footY: M = mul([-1, length]);

  const railSite = AutoMovieArchetypeContact.grip({
    length: run,
    radius: railRadius,
    frame: place([0, height, 0], [1, 0, 0], [0, 1, 0]),
  });
  const strapSite = AutoMovieArchetypeContact.grip({
    length: build.opening,
    radius: mul([0.5, tape]),
    frame: place([0, footY, 0], [1, 0, 0], [0, 1, 0]),
  });

  const framePorts: Record<string, IAutoMoviePartPort> = {
    base: { frame: place([0, 0, 0]), accepts: "both" },
    railSolid: { frame: place([0, height, 0], [1, 0, 0], [0, 1, 0]), accepts: "support" },
    swing: { frame: place([0, height, 0], [1, 0, 0], [0, 1, 0]), accepts: "support" },
    rail: { frame: railSite.frame, accepts: "support" },
  };

  const uses: Record<string, IAutoMoviePartUse> = {
    body: AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.frame(framePorts, { rail: railSite }),
    ),
    rail: AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.leaf({
        element: {
          shape: {
            type: "tube",
            stations: [
              { y: mul([-0.5, run]), outer: railRadius },
              { y: mul([0.5, run]), outer: railRadius },
            ],
          },
          material: "steel",
          color: colors.rail,
          weight: { type: "allocated", share: 1 },
        },
        ports: { origin: { frame: place([0, 0, 0]), accepts: "base" } },
        drawing: BAR_DRAWING,
      }),
    ),
    clamp: AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.leaf({
        element: {
          shape: {
            type: "tube",
            stations: [
              { y: mul([-0.5, clampWidth]), outer: clampOuter, inner: railRadius },
              { y: mul([0.5, clampWidth]), outer: clampOuter, inner: railRadius },
            ],
          },
          material: "plastic",
          color: colors.strap,
          weight: { type: "allocated", share: 0.25 },
        },
        ports: {
          origin: { frame: place([0, 0, 0]), accepts: "base" },
          tapeMount: { frame: place([0, mul([-1, sum([railRadius, mul([0.5, dropLen])])]), 0]), accepts: "support" },
          loopLeft: { frame: place([mul([-0.5, build.opening]), mul([-1, sum([railRadius, dropLen, mul([0.5, build.loop])])]), 0]), accepts: "support" },
          loopRight: { frame: place([mul([0.5, build.opening]), mul([-1, sum([railRadius, dropLen, mul([0.5, build.loop])])]), 0]), accepts: "support" },
          loopFoot: { frame: place([0, footY, 0]), accepts: "support" },
          strap: { frame: strapSite.frame, accepts: "support" },
        },
        sites: { strap: strapSite },
        drawing: CLAMP_DRAWING,
      }),
    ),
    tape: AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.leaf({
        element: { shape: { type: "box", width: tape, height: dropLen, depth: tape }, material: "fabric", color: colors.strap, weight: { type: "allocated", share: 0.3 } },
        ports: { origin: { frame: place([0, 0, 0]), accepts: "base" } },
      }),
    ),
    loopLeft: AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.leaf({
        element: { shape: { type: "box", width: tape, height: build.loop, depth: tape }, material: "fabric", color: colors.strap, weight: { type: "allocated", share: 0.15 } },
        ports: { origin: { frame: place([0, 0, 0]), accepts: "base" } },
      }),
    ),
    loopRight: AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.leaf({
        element: { shape: { type: "box", width: tape, height: build.loop, depth: tape }, material: "fabric", color: colors.strap, weight: { type: "allocated", share: 0.15 } },
        ports: { origin: { frame: place([0, 0, 0]), accepts: "base" } },
      }),
    ),
    loopFoot: AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.leaf({
        element: { shape: { type: "box", width: sum([build.opening, tape]), height: tape, depth: tape }, material: "plastic", color: colors.strap, weight: { type: "allocated", share: 0.15 } },
        ports: { origin: { frame: place([0, 0, 0]), accepts: "base" } },
        drawing: BAR_DRAWING,
      }),
    ),
  };

  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {
    rail: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "railSolid"), AutoMovieArchetypePart.ref("rail", "origin")),
    swing: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", "swing"), AutoMovieArchetypePart.ref("clamp", "origin"), [mul([-1, build.swing]), build.swing]),
    tape: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("clamp", "tapeMount"), AutoMovieArchetypePart.ref("tape", "origin")),
    loopLeft: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("clamp", "loopLeft"), AutoMovieArchetypePart.ref("loopLeft", "origin")),
    loopRight: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("clamp", "loopRight"), AutoMovieArchetypePart.ref("loopRight", "origin")),
    loopFoot: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("clamp", "loopFoot"), AutoMovieArchetypePart.ref("loopFoot", "origin")),
  };

  const numeric: Record<string, number> = {};
  for (const [k, v] of Object.entries({ height, diameter, length, run, tape, mass })) {
    if (typeof v === "number") numeric[k] = v;
  }

  return AutoMovieArchetypePart.assemble({
    base: "body",
    draw: AutoMovieArchetypeDraw.draw<Dimension>({
      family: "handhold",
      units: HANDHOLD_UNITS,
      bands: HANDHOLD_BANDS.strap,
      fixed: numeric,
      limits: {
        height: AutoMovieArchetypeDraw.limitPositive("m", "Overhead rail height."),
        diameter: AutoMovieArchetypeDraw.limitPositive("m", "Overhead rail diameter."),
        length: AutoMovieArchetypeDraw.limitPositive("m", "Hanging strap length."),
        run: AutoMovieArchetypeDraw.limitPositive("m", "Overhead rail span."),
        tape: AutoMovieArchetypeDraw.limitPositive("m", "Strap tape width."),
        mass: AutoMovieArchetypeDraw.limitPositive("kg", "Strap mass."),
      },
    }),
    uses,
    joins,
    controls: { swing: { joint: "swing" } },
    ports: {
      base: AutoMovieArchetypePart.ref("body", "base"),
      rail: AutoMovieArchetypePart.ref("body", "rail"),
      strap: AutoMovieArchetypePart.ref("clamp", "strap"),
      swing: AutoMovieArchetypePart.ref("body", "swing"),
    },
    sites: {
      rail: AutoMovieArchetypePart.ref("body", "rail"),
      strap: AutoMovieArchetypePart.ref("clamp", "strap"),
    },
    totalKg: mass,
  });
}

/** Private pure two-layer declaration of a transit grab pole or hanging strap. */
export function declareHandholdPart(
  params: AutoMovieArchetypeHandhold.IPartParams = { kind: "pole" },
): IAutoMoviePartAssembly {
  const kind = params.kind ?? "pole";
  const colors = { ...HANDHOLD_COLORS, ...params.colors };
  return kind === "strap"
    ? strapAssembly(params, colors)
    : poleAssembly(params, colors);
}
