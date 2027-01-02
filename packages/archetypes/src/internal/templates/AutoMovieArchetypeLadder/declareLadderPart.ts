import type {
  IAutoMovieModelDeclaration,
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
import type { AutoMovieArchetypeLadder } from "../../../templates/architecture/AutoMovieArchetypeLadder";
import { LADDER_CONSTANTS } from "./LADDER_CONSTANTS";
const { LADDER_BANDS, LADDER_COLOR, LADDER_LEANS, LADDER_UNITS } = LADDER_CONSTANTS;

type Dimension = AutoMovieArchetypeLadder.Dimension;
type M = IAutoMovieModelDeclaration.IExpression<string>;
type P = readonly [M, M, M];

const mul = AutoMovieArchetypeMeasure.product;
const sum = AutoMovieArchetypeMeasure.sum;
const ratio = AutoMovieArchetypeMeasure.ratio;
const RAIL_SHARE = ratio(0.5, 1.4);
const RUNG_SHARE = ratio(0.4, 1.4);
const RAIL_DRAWING = AutoMovieArchetypeFinish.turned({ meridian: [[0.92, 0], [1, 0.04], [1, 0.96], [0.92, 1]] });
const RUNG_DRAWING = AutoMovieArchetypeFinish.ribbed({
  count: 16,
  pitch: [[0, 0], [0.5, 1], [1, 0]],
  stations: [[0, 0.94, 0.94], [0.1, 0.96, 1], [0.9, 0.96, 1], [1, 0.94, 0.94]],
});

function place(at: P, out?: P, along?: P): IAutoMoviePartPort["frame"] {
  return out === undefined
    ? AutoMovieArchetypeLocalFrame.turns(at, [])
    : AutoMovieArchetypeLocalFrame.facing(at, out, along);
}

/** Declare a fixed or leaning aluminium ladder with course-repeated rungs. */
export function declareLadderPart(params: AutoMovieArchetypeLadder.IPartParams = {}): IAutoMoviePartAssembly {
  const kind = params.kind ?? "fixed";
  const color = params.color ?? LADDER_COLOR;
  const numeric: Partial<Record<Dimension, number>> = {};
  const bindings: Partial<Record<Dimension, M>> = {};
  function input(name: Dimension, value: M): M {
    if (typeof value === "number") {
      numeric[name] = value;
      return value;
    }
    bindings[name] = value;
    return { dimension: name };
  }
  const rungs = input("rungs", params.rungs ?? 8);
  const spacing = input("spacing", params.spacing ?? 0.305);
  const width = input("width", params.width ?? (kind === "fixed" ? 0.41 : 0.35));
  const rungDiameter = input("rungDiameter", params.rungDiameter ?? 0.03);
  const mass = input("mass", params.mass ?? (kind === "fixed" ? 1.5 : 1));
  const lean = input("lean", params.lean ?? LADDER_LEANS[kind]);

  const length: M = mul([sum([rungs, 1]), spacing]);
  const radius: M = mul([0.5, rungDiameter]);
  const railHalfX: M = mul([0.5, sum([width, rungDiameter])]);
  const footKg: M = mul([RAIL_SHARE, mass]);
  const railKg: M = AutoMovieArchetypeMeasure.greatest([footKg, mul([rungs, footKg])]);
  const rungKg: M = mul([RUNG_SHARE, mass]);

  const rungSite = AutoMovieArchetypeContact.grip({
    length: width,
    radius,
    frame: place([0, 0, 0], [0, 0, -1], [0, 1, 0]),
  });
  const rungLeaf = AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "cylinder", radius, height: width },
      material: "aluminum",
      color,
      weight: { type: "measured", kg: rungKg },
    },
    ports: { origin: { frame: place([0, 0, 0]), accepts: "base" }, rung: { frame: rungSite.frame, accepts: "support" } },
    sites: { rung: rungSite },
    drawing: RUNG_DRAWING,
  });

  const framePorts: Record<string, IAutoMoviePartPort> = {
    base: { frame: place([0, 0, 0]), accepts: "both" },
    rungs: { frame: place([0, spacing, 0], [1, 0, 0], [0, 1, 0]), accepts: "support" },
  };
  const bodySites: Record<string, ReturnType<typeof AutoMovieArchetypeContact.of>> = {};
  // Mount the complete course. Its local X rises up the rails and Y spans the gap.
  const course = AutoMovieArchetypePart.assemble({
    base: "start",
    uses: {
      start: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
        origin: { frame: place([0, 0, 0]), accepts: "base" },
      })),
      bar: AutoMovieArchetypePart.course(AutoMovieArchetypePart.use(rungLeaf), {
        shape: { type: "line", along: "x", align: "min" },
        count: rungs,
        least: 1,
        spacing,
        first: 1,
      }),
    },
    joins: {},
    ports: {
      origin: AutoMovieArchetypePart.ref("start", "origin"),
      rung: { use: "bar", name: "rung", each: "copy" },
    },
    sites: { rung: { use: "bar", name: "rung", each: "copy" } },
  });
  const uses: Record<string, IAutoMoviePartUse> = {
    rungs: AutoMovieArchetypePart.use(course),
  };
  const joins: Record<string, IAutoMoviePartFixed> = {
    rungs: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("ladder", "rungs"), AutoMovieArchetypePart.ref("rungs", "origin")),
  };
  for (const [name, sign] of [["left", 1], ["right", -1]] as const) {
    const x: M = mul([sign, railHalfX]);
    const railKey = `rail-${name}`;
    const siteKey = `${name}Rail`;
    const site = AutoMovieArchetypeContact.grip({
      length,
      radius,
      frame: place([x, mul([0.5, length]), 0], [0, 0, 1], [0, 1, 0]),
    });
    bodySites[siteKey] = site;
    framePorts[railKey] = { frame: place([x, 0, 0]), accepts: "support" };
    framePorts[siteKey] = { frame: site.frame, accepts: "support" };
    uses[railKey] = AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.leaf({
        element: {
          shape: { type: "tube", stations: [{ y: 0, outer: radius }, { y: length, outer: radius }] },
          material: "aluminum",
          color,
          weight: { type: "measured", kg: railKg },
        },
        ports: { origin: { frame: place([0, 0, 0]), accepts: "base" } },
        drawing: RAIL_DRAWING,
      }),
    );
    joins[railKey] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("ladder", railKey), AutoMovieArchetypePart.ref(railKey, "origin"));
  }
  uses.ladder = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(framePorts, bodySites));

  const upright = AutoMovieArchetypePart.assemble({
    base: "ladder",
    uses,
    joins,
    ports: {
      base: AutoMovieArchetypePart.ref("ladder", "base"),
      leftRail: AutoMovieArchetypePart.ref("ladder", "leftRail"),
      rightRail: AutoMovieArchetypePart.ref("ladder", "rightRail"),
      rung: { use: "rungs", name: "rung", each: "copy" },
    },
    sites: {
      leftRail: AutoMovieArchetypePart.ref("ladder", "leftRail"),
      rightRail: AutoMovieArchetypePart.ref("ladder", "rightRail"),
      rung: { use: "rungs", name: "rung", each: "copy" },
    },
  });

  const leanDeg: M = AutoMovieArchetypeMeasure.product([-1, AutoMovieArchetypeMeasure.asin(lean)]);

  return AutoMovieArchetypePart.assemble({
    base: "root",
    ...(Object.keys(bindings).length === 0 ? {} : { bindings }),
    draw: AutoMovieArchetypeDraw.draw<Dimension>({
      family: "ladder",
      units: LADDER_UNITS,
      bands: LADDER_BANDS[kind],
      fixed: numeric,
      limits: {
        rungs: AutoMovieArchetypeDraw.limitCount(1, "A ladder has rungs."),
        width: AutoMovieArchetypeDraw.limitPositive("m", "The rungs are clear between the rails."),
        rungDiameter: AutoMovieArchetypeDraw.limitPositive("m", "A positive rung and rail diameter."),
        mass: AutoMovieArchetypeDraw.limitPositive("kg", "A positive ladder mass per rung."),
        lean: { minimum: 0, maximum: 1, open: "maximum", unit: "", source: "A ladder rises from its foot toward the wall." },
      },
    }),
    uses: {
      root: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.frame({
          base: { frame: place([0, 0, 0]), accepts: "both" },
          leanMount: {
            frame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], [{ axis: "x", degrees: leanDeg }]),
            accepts: "support",
          },
        }),
      ),
      ladder: AutoMovieArchetypePart.use(upright),
    },
    joins: {
      ladder: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("root", "leanMount"), AutoMovieArchetypePart.ref("ladder", "base")),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("root", "base"),
      leftRail: AutoMovieArchetypePart.ref("ladder", "leftRail"),
      rightRail: AutoMovieArchetypePart.ref("ladder", "rightRail"),
      rung: { use: "ladder", name: "rung", each: "copy" },
    },
    sites: {
      leftRail: AutoMovieArchetypePart.ref("ladder", "leftRail"),
      rightRail: AutoMovieArchetypePart.ref("ladder", "rightRail"),
      rung: { use: "ladder", name: "rung", each: "copy" },
    },
    rig: {
      symmetries: [
        AutoMovieArchetypeLocalFrame.mirrorSides({ id: "sides", across: "x", pairs: [["leftRail", "rightRail"]] }),
      ],
    },
  });
}
