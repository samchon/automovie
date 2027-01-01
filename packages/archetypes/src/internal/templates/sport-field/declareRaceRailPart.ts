import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { SPORT_FIELD_DRAWINGS } from "./SPORT_FIELD_DRAWINGS";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;

const STRETCH = "stretch";

const RACE_RAIL_UNITS = {
  lap: "m",
  radius: "m",
  height: "m",
  post: "m",
  spacing: "m",
  mass: "kg",
} as const;

const RACE_RAIL_LIMITS = {
  lap: AutoMovieArchetypeDraw.limitPositive("m", "A lap runs once round the rail."),
  mass: AutoMovieArchetypeDraw.limitPositive("kg", "Weigh the complete assembly in kilograms."),
  radius: AutoMovieArchetypeDraw.limitPositive("m", "The oval turns at both ends."),
  height: AutoMovieArchetypeDraw.limitPositive("m", "The rail lies above the ground."),
  post: AutoMovieArchetypeDraw.limitPositive("m", "A post is a round bar."),
  spacing: AutoMovieArchetypeDraw.limitPositive("m", "The posts stand apart."),
};

function rowAlong(
  use: string,
  part: IAutoMoviePartUse["part"],
  course: NonNullable<IAutoMoviePartUse["course"]>,
): IAutoMoviePartAssembly {
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  return AutoMovieArchetypePart.assemble({
    base: "anchor",
    uses: {
      anchor: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({ base: { frame: identity, accepts: "base" } })),
      [use]: AutoMovieArchetypePart.use(part, { course }),
    },
    joins: {},
    ports: { base: AutoMovieArchetypePart.ref("anchor", "base") },
  });
}

/** Declare a race rail round an oval infield with repeated posts along straights and turns. */
export function declareRaceRailPart(input: {
  readonly lap?: Measure;
  readonly radius?: Measure;
  readonly height?: Measure;
  readonly post?: Measure;
  readonly spacing?: Measure;
  readonly massKg?: Measure;
  readonly colors?: Readonly<Partial<Record<"rail", string>>>;
} = {}): IAutoMoviePartAssembly {
  const lap = input.lap ?? 1609.344;
  const radius = input.radius ?? 140;
  const height = input.height ?? 1;
  const post = input.post ?? 0.04;
  const spacing = input.spacing ?? 8;
  const mass = input.massKg ?? 15;
  const color = input.colors?.rail ?? "#f4f4f4";
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const toZ = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], [{ axis: "x", degrees: 90 }]);
  const halfLap = AutoMovieArchetypeMeasure.product([0.5, lap]);
  const turn = AutoMovieArchetypeMeasure.product([Math.PI, radius]);
  const straight = AutoMovieArchetypeMeasure.difference(halfLap, turn);
  const negRadius = AutoMovieArchetypeMeasure.product([-1, radius]);
  const halfStraight = AutoMovieArchetypeMeasure.product([0.5, straight]);
  const negHalfStraight = AutoMovieArchetypeMeasure.product([-0.5, straight]);

  const length: Measure = { dimension: STRETCH };
  const start = AutoMovieArchetypeMeasure.product([-0.5, length]);
  const postShape = { type: "tube" as const, stations: [{ y: 0, outer: post }, { y: height, outer: post }] };
  const stretchFrame = AutoMovieArchetypePart.frame({
    base: { frame: identity, accepts: "both" },
    postMount: { frame: AutoMovieArchetypeLocalFrame.turns([0, 0, start], []), accepts: "support" },
    railMount: { frame: AutoMovieArchetypeLocalFrame.turns([0, height, start], toZ.turns), accepts: "support" },
  });
  const stretch = AutoMovieArchetypePart.assemble({
    base: "frame",
    uses: {
      frame: AutoMovieArchetypePart.use(stretchFrame),
      post: AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
        element: { shape: postShape, material: "aluminium", color, weight: { type: "allocated" } },
        ports: { base: { frame: identity, accepts: "both" } },
        drawing: SPORT_FIELD_DRAWINGS.cappedPost,
      })),
      rail: AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
        element: {
          shape: { type: "tube", stations: [{ y: 0, outer: post }, { y: length, outer: post }] },
          material: "aluminium",
          color,
          weight: { type: "allocated" },
        },
        ports: { base: { frame: identity, accepts: "both" } },
      })),
    },
    joins: {
      post: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "postMount"), AutoMovieArchetypePart.ref("post", "base")),
      rail: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "railMount"), AutoMovieArchetypePart.ref("rail", "base")),
    },
    ports: { base: AutoMovieArchetypePart.ref("frame", "base") },
    totalKg: mass,
  });

  const posts = AutoMovieArchetypeMeasure.product([
    -1,
    AutoMovieArchetypeMeasure.floor(
      AutoMovieArchetypeMeasure.ratio(AutoMovieArchetypeMeasure.product([-1, turn]), spacing),
    ),
  ]);
  const bendPostLeaf = AutoMovieArchetypePart.leaf({
    element: { shape: postShape, material: "aluminium", color, weight: { type: "allocated" } },
    ports: { base: { frame: identity, accepts: "both" } },
    drawing: SPORT_FIELD_DRAWINGS.cappedPost,
  });
  const bendPosts = rowAlong("bend/post", bendPostLeaf, {
    shape: { type: "path", pieces: [{ radius, turn: 180 }] },
    count: posts,
    spacing: AutoMovieArchetypeMeasure.ratio(turn, posts),
  });
  const bendFrame = AutoMovieArchetypePart.frame({
    base: { frame: identity, accepts: "both" },
    railMount: { frame: AutoMovieArchetypeLocalFrame.turns([radius, height, 0], []), accepts: "support" },
    postsMount: { frame: identity, accepts: "support" },
  });
  const bend = AutoMovieArchetypePart.assemble({
    base: "frame",
    uses: {
      frame: AutoMovieArchetypePart.use(bendFrame),
      rail: AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
        element: {
          shape: { type: "torus", radius, tube: post, segments: posts, arc: { from: 0, to: 180 } },
          material: "aluminium",
          color,
          weight: { type: "allocated" },
        },
        ports: { base: { frame: identity, accepts: "both" } },
      })),
      posts: AutoMovieArchetypePart.use(bendPosts),
    },
    joins: {
      rail: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "railMount"), AutoMovieArchetypePart.ref("rail", "base")),
      posts: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "postsMount"), AutoMovieArchetypePart.ref("posts", "base")),
    },
    ports: { base: AutoMovieArchetypePart.ref("frame", "base") },
    totalKg: AutoMovieArchetypeMeasure.product([posts, mass]),
  });

  const straightRow = rowAlong("half/stretch", stretch, {
    shape: { type: "line", along: "z", align: "min", length: halfLap },
    least: 0,
    spacing: { most: spacing },
    fill: { length: STRETCH, exclude: [[straight, halfLap]] },
  });
  const halfFrame = AutoMovieArchetypePart.frame({
    base: { frame: identity, accepts: "both" },
    straightMount: { frame: AutoMovieArchetypeLocalFrame.turns([negRadius, 0, negHalfStraight], []), accepts: "support" },
    bendMount: { frame: AutoMovieArchetypeLocalFrame.turns([negRadius, 0, halfStraight], []), accepts: "support" },
  });
  const half = AutoMovieArchetypePart.assemble({
    base: "frame",
    uses: {
      frame: AutoMovieArchetypePart.use(halfFrame),
      straight: AutoMovieArchetypePart.use(straightRow),
      bend: AutoMovieArchetypePart.use(bend),
    },
    joins: {
      straight: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "straightMount"), AutoMovieArchetypePart.ref("straight", "base")),
      bend: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "bendMount"), AutoMovieArchetypePart.ref("bend", "base")),
    },
    ports: { base: AutoMovieArchetypePart.ref("frame", "base") },
  });

  const railFrame = AutoMovieArchetypePart.frame(
    {
      base: { frame: identity, accepts: "both" },
      halvesMount: { frame: identity, accepts: "support" },
    },
    {
      start: AutoMovieArchetypeContact.point({
        frame: AutoMovieArchetypeLocalFrame.facing([negRadius, 0, negHalfStraight], [0, 0, 1], [0, 1, 0]),
      }),
    },
  );
  const draw = AutoMovieArchetypeDraw.draw({
    family: "raceRail",
    units: RACE_RAIL_UNITS,
    limits: RACE_RAIL_LIMITS,
    constraints: [{
      terms: { lap: 1, radius: AutoMovieArchetypeMeasure.product([-2, Math.PI]) },
      minimum: 0,
      reason: "The two turns fit in the lap.",
    }],
    ...(typeof lap === "number" && typeof radius === "number" && typeof height === "number"
      && typeof post === "number" && typeof spacing === "number" && typeof mass === "number"
      ? { fixed: { lap, radius, height, post, spacing, mass } }
      : {}),
  });

  return AutoMovieArchetypePart.assemble({
    draw,
    base: "frame",
    uses: {
      frame: AutoMovieArchetypePart.use(railFrame),
      halves: AutoMovieArchetypePart.use(rowAlong("rail/half", half, { shape: { type: "circle" }, count: 2 })),
    },
    joins: {
      halves: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "halvesMount"), AutoMovieArchetypePart.ref("halves", "base")),
    },
    ports: { base: AutoMovieArchetypePart.ref("frame", "base") },
    sites: { start: AutoMovieArchetypePart.ref("frame", "start") },
  });
}
