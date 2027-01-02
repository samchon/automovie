import type {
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
import { AutoMovieArchetypeCourse } from "../../../templates/mechanisms/AutoMovieArchetypeCourse";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeFinish } from "../../../primitives/shapes/AutoMovieArchetypeFinish";
import type { AutoMovieArchetypeCrowdBarrier } from "../../../templates/architecture/AutoMovieArchetypeCrowdBarrier";
import { CROWD_BARRIER_CONSTANTS } from "./CROWD_BARRIER_CONSTANTS";
const { CROWD_BARRIER_COLORS, CROWD_BARRIER_REFERENCE, CROWD_BARRIER_UNITS } = CROWD_BARRIER_CONSTANTS;

type Dimension = AutoMovieArchetypeCrowdBarrier.Dimension;
type M = IAutoMovieModelDeclaration.IExpression<string>;
type P = readonly [M, M, M];

const mul = AutoMovieArchetypeMeasure.product;
const diff = AutoMovieArchetypeMeasure.difference;
const ROD_DRAWING = AutoMovieArchetypeFinish.turned({
  meridian: [[0.86, 0], [1, 0.06], [1, 0.94], [0.86, 1]],
});

function place(at: P, out?: P, along?: P): IAutoMoviePartPort["frame"] {
  return out === undefined
    ? AutoMovieArchetypeLocalFrame.turns(at, [])
    : AutoMovieArchetypeLocalFrame.facing(at, out, along);
}

function rodLeaf(length: M, radius: M, color: string, drawing?: IAutoMoviePartLeaf["drawing"]): IAutoMoviePartLeaf {
  return AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "tube", stations: [{ y: 0, outer: radius }, { y: length, outer: radius }] },
      material: "steel",
      color,
      weight: { type: "allocated", share: 1 },
    },
    ports: { origin: { frame: place([0, 0, 0]), accepts: "base" } },
    ...(drawing === undefined ? {} : { drawing }),
  });
}

/** Declare a steel crowd barrier with feet, posts, rails and course-repeated pickets. */
export function declareCrowdBarrierPart(params: AutoMovieArchetypeCrowdBarrier.IPartParams = {}): IAutoMoviePartAssembly {
  const ref = CROWD_BARRIER_REFERENCE;
  const length: M = params.length ?? ref.length;
  const height: M = params.height ?? ref.height;
  const tube: M = params.tube ?? ref.tube;
  const spacing: M = params.spacing ?? ref.spacing;
  const foot: M = params.foot ?? ref.foot;
  const bottomRail: M = params.bottomRail ?? ref.bottomRail;
  const picket: M = params.picket ?? ref.picket;
  const mass: M = params.mass ?? ref.mass;
  const color = params.colors?.frame ?? CROWD_BARRIER_COLORS.frame;

  const radius: M = mul([0.5, tube]);
  const picketRadius: M = mul([0.5, picket]);
  const track: M = diff(length, tube);
  const span: M = diff(length, mul([2, tube]));
  const postHeight: M = diff(height, mul([1.5, tube]));
  const railY: M = diff(height, radius);
  const midZ: M = mul([0.5, foot]);
  const picketHeight: M = diff(railY, bottomRail);
  const railSite = AutoMovieArchetypeContact.grip({
    length: span,
    radius,
    frame: place([0, railY, midZ], [0, 1, 0], [1, 0, 0]),
  });

  const framePorts: Record<string, IAutoMoviePartPort> = {
    base: { frame: place([0, 0, 0]), accepts: "both" },
    "rail-top": { frame: place([mul([-0.5, track]), railY, midZ], [1, 0, 0], [0, 1, 0]), accepts: "support" },
    "rail-bottom": { frame: place([mul([-0.5, track]), bottomRail, midZ], [1, 0, 0], [0, 1, 0]), accepts: "support" },
    pickets: { frame: place([0, bottomRail, midZ]), accepts: "support" },
    rail: { frame: railSite.frame, accepts: "support" },
    top: { frame: place([0, height, midZ]), accepts: "support" },
  };
  const uses: Record<string, IAutoMoviePartUse> = {
    "rail-top": AutoMovieArchetypePart.use(rodLeaf(track, radius, color, ROD_DRAWING)),
    "rail-bottom": AutoMovieArchetypePart.use(rodLeaf(track, radius, color, ROD_DRAWING)),
    pickets: AutoMovieArchetypePart.use(AutoMovieArchetypeCourse.part({
      member: AutoMovieArchetypePart.use(rodLeaf(picketHeight, picketRadius, color)),
      course: {
        shape: { type: "line", along: "x", align: "center", length: span, space: "evenly" },
        spacing: { least: spacing },
        first: 1,
      },
    })),
  };
  const joins: Record<string, IAutoMoviePartFixed> = {
    "rail-top": AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "rail-top"), AutoMovieArchetypePart.ref("rail-top", "origin")),
    "rail-bottom": AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "rail-bottom"), AutoMovieArchetypePart.ref("rail-bottom", "origin")),
    pickets: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "pickets"), AutoMovieArchetypePart.ref("pickets", "base")),
  };
  for (const [side, sign] of [["left", 1], ["right", -1]] as const) {
    const x: M = mul([0.5 * sign, track]);
    framePorts[`foot-${side}`] = { frame: place([x, radius, 0], [0, 0, 1], [1, 0, 0]), accepts: "support" };
    framePorts[`post-${side}`] = { frame: place([x, tube, midZ]), accepts: "support" };
    uses[`foot-${side}`] = AutoMovieArchetypePart.use(rodLeaf(foot, radius, color, ROD_DRAWING));
    uses[`post-${side}`] = AutoMovieArchetypePart.use(rodLeaf(postHeight, radius, color, ROD_DRAWING));
    joins[`foot-${side}`] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", `foot-${side}`), AutoMovieArchetypePart.ref(`foot-${side}`, "origin"));
    joins[`post-${side}`] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", `post-${side}`), AutoMovieArchetypePart.ref(`post-${side}`, "origin"));
  }
  uses.frame = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(framePorts, { rail: railSite }));

  const numeric: Record<string, number> = {};
  for (const [k, v] of Object.entries({ length, height, tube, spacing, foot, bottomRail, picket, mass })) {
    if (typeof v === "number") numeric[k] = v;
  }
  return AutoMovieArchetypePart.assemble({
    base: "frame",
    draw: AutoMovieArchetypeDraw.draw<Dimension>({
      family: "crowdBarrier",
      units: CROWD_BARRIER_UNITS,
      fixed: numeric,
      limits: {
        length: AutoMovieArchetypeDraw.limitPositive("m", "Measure the crowd barrier component in metres."),
        height: AutoMovieArchetypeDraw.limitPositive("m", "Measure the crowd barrier component in metres."),
        tube: AutoMovieArchetypeDraw.limitPositive("m", "Measure the crowd barrier component in metres."),
        spacing: AutoMovieArchetypeDraw.limitPositive("m", "Measure the crowd barrier component in metres."),
        foot: AutoMovieArchetypeDraw.limitPositive("m", "Measure the crowd barrier component in metres."),
        bottomRail: AutoMovieArchetypeDraw.limitRange("m", 0, "height", "Measure the crowd barrier component in metres."),
        picket: AutoMovieArchetypeDraw.limitRange("m", 0, "spacing", "Measure the crowd barrier component in metres."),
        mass: AutoMovieArchetypeDraw.limitPositive("kg", "Weigh the crowd barrier in kilograms."),
      },
      constraints: [{ terms: { length: 1, tube: -2 }, minimum: 0, open: "minimum", reason: "The rails span between the two end posts." }],
    }),
    uses,
    joins,
    ports: {
      base: AutoMovieArchetypePart.ref("frame", "base"),
      rail: AutoMovieArchetypePart.ref("frame", "rail"),
      top: AutoMovieArchetypePart.ref("frame", "top"),
    },
    sites: { rail: AutoMovieArchetypePart.ref("frame", "rail") },
    rig: {
      symmetries: [
        AutoMovieArchetypeLocalFrame.mirrorSides({
          id: "sides",
          across: "x",
          // Only the central rail is a public rig site. The posts and feet are fixed solids.
          pairs: [],
        }),
      ],
    },
    totalKg: mass,
  });
}
