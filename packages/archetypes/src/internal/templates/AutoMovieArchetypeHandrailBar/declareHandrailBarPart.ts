import type {
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
  IAutoMoviePartFixed,
  IAutoMoviePartPort,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeFinish } from "../../../primitives/shapes/AutoMovieArchetypeFinish";
import type { AutoMovieArchetypeHandrailBar } from "../../../templates/architecture/AutoMovieArchetypeHandrailBar";
import { HANDRAIL_BAR_CONSTANTS } from "./HANDRAIL_BAR_CONSTANTS";
const { HANDRAIL_BAR_BANDS, HANDRAIL_BAR_COLORS, HANDRAIL_BAR_FORMS, HANDRAIL_BAR_REFERENCE, HANDRAIL_BAR_UNITS, HANDRAIL_BAR_WALLS } = HANDRAIL_BAR_CONSTANTS;

type Dimension = AutoMovieArchetypeHandrailBar.Dimension;
type M = IAutoMovieModelDeclaration.IExpression<string>;
type P = readonly [M, M, M];

const mul = AutoMovieArchetypeMeasure.product;
const sum = AutoMovieArchetypeMeasure.sum;
const diff = AutoMovieArchetypeMeasure.difference;

const KIND_DEFAULTS: Readonly<
  Record<AutoMovieArchetypeHandrailBar.Kind, Readonly<Partial<Record<Dimension, number>>>>
> = {
  high: { height: 2.8, diameter: 0.028, length: 2.4, post: 0.05, mass: 60 },
  grab: { height: 0.8775, diameter: 0.0415, length: 0.915, gap: 0.038, mass: 2.5 },
  rail: { height: 0.915, diameter: 0.0415, length: 2, post: 0.05, mass: 15 },
};

const BAR_DRAWING = AutoMovieArchetypeFinish.turned({
  meridian: [[0.86, 0], [0.96, 0.03], [1, 0.08], [1, 0.92], [0.96, 0.97], [0.86, 1]],
});
const SUPPORT_DRAWING = AutoMovieArchetypeFinish.turned({
  meridian: [[1, 0], [1, 0.06], [0.75, 0.12], [0.75, 0.94], [1, 1]],
});

function place(at: P, out?: P, along?: P): IAutoMoviePartPort["frame"] {
  return out === undefined
    ? AutoMovieArchetypeLocalFrame.turns(at, [])
    : AutoMovieArchetypeLocalFrame.facing(at, out, along);
}

/** Declare a horizontal bar on two posts or standing off a wall as a reusable part. */
export function declareHandrailBarPart(
  params: AutoMovieArchetypeHandrailBar.IPartParams = { kind: "high" },
): IAutoMoviePartAssembly {
  const kind: AutoMovieArchetypeHandrailBar.Kind = params.kind ?? "high";
  const form: AutoMovieArchetypeHandrailBar.IForm =
    params.form ?? HANDRAIL_BAR_FORMS[kind];
  const hung: boolean = form.held === "wall";
  const source = params.source ?? "published";
  const wall = params.wall ?? "rear";
  const colors = { ...HANDRAIL_BAR_COLORS, ...params.colors };
  const wallSizes =
    params.form === undefined && source === "published" && kind === "grab"
      ? (HANDRAIL_BAR_WALLS.grab?.[wall] ?? {})
      : {};
  const defaults =
    params.form === undefined
      ? { ...KIND_DEFAULTS[kind], ...wallSizes }
      : hung
        ? { gap: HANDRAIL_BAR_REFERENCE.gap }
        : { post: HANDRAIL_BAR_REFERENCE.post };

  const height: M = params.height ?? defaults.height ?? 0.915;
  const diameter: M = params.diameter ?? defaults.diameter ?? 0.04;
  const length: M = params.length ?? defaults.length ?? 1.2;
  const post: M = params.post ?? defaults.post ?? HANDRAIL_BAR_REFERENCE.post;
  const gap: M = params.gap ?? defaults.gap ?? HANDRAIL_BAR_REFERENCE.gap;
  const mass: M = params.mass ?? defaults.mass ?? 12;

  const bands: Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>> =
    params.form === undefined && source === "published"
      ? HANDRAIL_BAR_BANDS[kind]
      : {};
  const limits: Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>> = {
    height: AutoMovieArchetypeDraw.limitPositive("m", "The bar has a height."),
    diameter: AutoMovieArchetypeDraw.limitPositive("m", "The bar has a diameter."),
    length: AutoMovieArchetypeDraw.limitPositive("m", "The bar has a length."),
    mass: AutoMovieArchetypeDraw.limitPositive("kg", "The bar has a mass."),
    ...(hung
      ? { gap: AutoMovieArchetypeDraw.limitPositive("m", "A hand passes behind the grab bar.") }
      : { post: AutoMovieArchetypeDraw.limitPositive("m", "The posts have a diameter.") }),
  };
  const numeric: Record<string, number> = {};
  for (const [k, v] of Object.entries({ height, diameter, length, post: hung ? undefined : post, gap: hung ? gap : undefined, mass })) {
    if (typeof v === "number") numeric[k] = v;
  }

  const radius: M = mul([0.5, diameter]);
  const barY: M = diff(height, radius);
  const halfLength: M = mul([0.5, length]);
  const supportRadius: M = hung ? radius : mul([0.5, post]);
  const stubLength: M = sum([gap, radius]);
  const barSite = AutoMovieArchetypeContact.grip({
    length,
    radius,
    frame: place([0, barY, 0], [0, 1, 0], [1, 0, 0]),
  });

  const framePorts: Record<string, IAutoMoviePartPort> = {
    base: { frame: place([0, 0, 0]), accepts: "both" },
    bar: { frame: place([mul([-1, halfLength]), barY, 0], [1, 0, 0], [0, 1, 0]), accepts: "support" },
    barSite: { frame: barSite.frame, accepts: "support" },
  };
  const uses: Record<string, IAutoMoviePartUse> = {
    bar: AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.leaf({
        element: {
          shape: { type: "tube", stations: [{ y: 0, outer: radius }, { y: length, outer: radius }] },
          material: "steel",
          color: colors.bar,
          weight: { type: "allocated", share: 1 },
        },
        ports: { origin: { frame: place([0, 0, 0]), accepts: "base" } },
        drawing: BAR_DRAWING,
      }),
    ),
  };
  const joins: Record<string, IAutoMoviePartFixed> = {
    bar: AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("frame", "bar"),
      AutoMovieArchetypePart.ref("bar", "origin"),
    ),
  };
  for (const [side, sign] of [["left", 1], ["right", -1]] as const) {
    const x: M = mul([sign, halfLength]);
    const key = `support-${side}`;
    framePorts[key] = hung
      ? { frame: place([x, barY, 0], [0, 0, -1], [1, 0, 0]), accepts: "support" }
      : { frame: place([x, 0, 0]), accepts: "support" };
    uses[key] = AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.leaf({
        element: {
          shape: {
            type: "tube",
            stations: [
              { y: 0, outer: supportRadius },
              { y: hung ? stubLength : barY, outer: supportRadius },
            ],
          },
          material: "steel",
          color: colors.support,
          weight: { type: "allocated", share: 1 },
        },
        ports: { origin: { frame: place([0, 0, 0]), accepts: "base" } },
        drawing: SUPPORT_DRAWING,
      }),
    );
    joins[key] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("frame", key),
      AutoMovieArchetypePart.ref(key, "origin"),
    );
  }
  uses.frame = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(framePorts, { bar: barSite }));

  return AutoMovieArchetypePart.assemble({
    base: "frame",
    draw: AutoMovieArchetypeDraw.draw<Dimension>({
      family: "bar",
      units: HANDRAIL_BAR_UNITS,
      bands,
      fixed: numeric,
      limits,
    }),
    uses,
    joins,
    ports: {
      base: AutoMovieArchetypePart.ref("frame", "base"),
      bar: AutoMovieArchetypePart.ref("frame", "barSite"),
    },
    sites: {
      bar: AutoMovieArchetypePart.ref("frame", "bar"),
    },
    rig: {
      symmetries: [
        AutoMovieArchetypeLocalFrame.mirrorSides({
          id: "sides",
          across: "x",
          // The fixed supports carry one continuous, self-mapped grip.
          pairs: [],
        }),
      ],
    },
    totalKg: mass,
  });
}
