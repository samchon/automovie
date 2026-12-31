import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { buildAssembly } from "./buildAssembly";
import { SPORT_FIELD_DRAWINGS } from "./SPORT_FIELD_DRAWINGS";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Kind = "men110" | "women100" | "men400" | "women400";

const UNITS = {
  height: "m", width: "m", footLength: "m", postThickness: "m",
  barHeight: "m", barDepth: "m", barEdge: "m", railHeight: "m",
  weight: "kg", weightLength: "m", weightHeight: "m", weightSetback: "m", mass: "kg",
} as const;
type Dim = keyof typeof UNITS;

const HURDLE_RULE_SOURCE = {
  type: "web" as const,
  title: "World Athletics Competition and Technical Rules, 2020 edition",
  address: "https://athletics.lv/file/download/61151",
  reads: "Technical Rule 22, track hurdles",
} as const;

const RACE_NAMES: Readonly<Record<Kind, string>> = {
  men110: "men's 110 m",
  women100: "women's 100 m",
  men400: "men's 400 m",
  women400: "women's 400 m",
};

const HEIGHTS: Readonly<Record<Kind, number>> = {
  men110: 1.067,
  women100: 0.838,
  men400: 0.914,
  women400: 0.762,
};

const SETBACK: Readonly<Record<Kind, number>> = {
  men110: 0.5,
  women100: 0.38,
  men400: 0.42,
  women400: 0.34,
};

/** Declare a hurdle with chamfered top bar, cross rail, finishes and sliding counterweights across local X with feet toward -Z. */
export function declareHurdlePart(input: {
  readonly kind?: Kind;
  readonly height?: Measure;
  readonly width?: Measure;
  readonly footLength?: Measure;
  readonly postThickness?: Measure;
  readonly barHeight?: Measure;
  readonly barDepth?: Measure;
  readonly barEdge?: Measure;
  readonly railHeight?: Measure;
  readonly weightKg?: Measure;
  readonly weightLength?: Measure;
  readonly weightHeight?: Measure;
  readonly weightSetback?: Measure;
  readonly barKg?: Measure;
  readonly massKg?: Measure;
  readonly colors?: Readonly<Partial<Record<"foot" | "upright" | "weight" | "bar", string>>>;
} = {}): IAutoMoviePartAssembly {
  const hasKind = "kind" in input;
  const raceKind: Kind | undefined = hasKind ? input.kind : undefined;
  const kind = input.kind ?? "men110";
  const height = input.height ?? HEIGHTS[kind];
  const width = input.width ?? 1.2;
  const footLength = input.footLength ?? 0.6;
  const post = input.postThickness ?? 0.03;
  const barHeight = input.barHeight ?? 0.07;
  const barDepth = input.barDepth ?? 0.02;
  const barEdge = input.barEdge ?? 0.004;
  const railHeight = input.railHeight ?? 0.45;
  const weightLength = input.weightLength ?? 0.16;
  const weightHeight = input.weightHeight ?? 0.1;
  const setback = input.weightSetback ?? SETBACK[kind];
  const fixed: Partial<Record<Dim, number>> = {};
  const addNum = (key: Dim, value: Measure | undefined): void => {
    if (typeof value === "number") fixed[key] = value;
  };
  addNum("height", hasKind && raceKind === undefined ? input.height : height);
  addNum("width", hasKind && raceKind === undefined ? input.width : width);
  addNum("footLength", footLength);
  addNum("postThickness", post);
  addNum("barHeight", barHeight);
  addNum("barDepth", barDepth);
  addNum("barEdge", barEdge);
  addNum("railHeight", railHeight);
  addNum("weight", input.weightKg ?? 3.7);
  addNum("weightLength", weightLength);
  addNum("weightHeight", weightHeight);
  addNum("weightSetback", setback);
  addNum("mass", input.massKg ?? 10);
  const raceHeight = raceKind === undefined ? undefined : HEIGHTS[raceKind];
  const draw = AutoMovieArchetypeDraw.draw<Dim>({
    family: "hurdle",
    units: UNITS,
    fixed,
    bands: raceKind === undefined || raceHeight === undefined ? {} : {
      height: AutoMovieArchetypeDraw.band(
        "m",
        AutoMovieArchetypeMeasure.difference(raceHeight, 0.003),
        AutoMovieArchetypeMeasure.sum([raceHeight, 0.003]),
        { ...HURDLE_RULE_SOURCE, reads: `the ${RACE_NAMES[raceKind]} ${raceHeight.toFixed(3)} m, with a 3 mm tolerance above and below` },
      ),
      width: AutoMovieArchetypeDraw.band("m", 1.18, 1.2, { ...HURDLE_RULE_SOURCE, reads: "1.18 to 1.20 m wide" }),
    },
    limits: {
      height: AutoMovieArchetypeDraw.limitPositive<Dim>("m", "The top bar lies above the track."),
      width: AutoMovieArchetypeDraw.limitPositive<Dim>("m", "The uprights stand apart."),
      footLength: raceKind === undefined
        ? AutoMovieArchetypeDraw.limitPositive<Dim>("m", "The feet reach toward the runner.")
        : AutoMovieArchetypeDraw.limitRange<Dim>("m", 0, 0.7, { ...HURDLE_RULE_SOURCE, reads: "a base 0.70 m long at most" }, { open: "minimum", required: true }),
      postThickness: AutoMovieArchetypeDraw.limitPositive<Dim>("m", "Feet and uprights have a thickness."),
      barDepth: raceKind === undefined
        ? AutoMovieArchetypeDraw.limitPositive<Dim>("m", "The top bar has a thickness.")
        : AutoMovieArchetypeDraw.limitRange<Dim>("m", 0.01, 0.025, { ...HURDLE_RULE_SOURCE, reads: "the top bar 10 to 25 mm thick" }, { required: true }),
      mass: raceKind === undefined
        ? AutoMovieArchetypeDraw.limitPositive<Dim>("kg", "Weigh the hurdle.")
        : AutoMovieArchetypeDraw.limitRange<Dim>("kg", 10, null, "World Athletics TR22 hurdle minimum mass", { required: true }),
      ...(raceKind === undefined ? {} : {
        barHeight: AutoMovieArchetypeDraw.limitRange<Dim>("m", 0.065, 0.075, { ...HURDLE_RULE_SOURCE, reads: "the top bar 70 mm high, within 5 mm" }, { required: true }),
      }),
    },
    constraints: [
      AutoMovieArchetypeDraw.constraint<Dim>({ terms: { height: 1, railHeight: -1 }, minimum: 0, reason: "The cross bar lies lower than the top bar's top." }),
      AutoMovieArchetypeDraw.constraint<Dim>({ terms: { barDepth: 0.5, barEdge: -1 }, minimum: 0, reason: "The top bar's edges are rounded within its thickness." }),
    ],
  });
  const halfBar = AutoMovieArchetypeMeasure.product([0.5, barDepth]);
  const halfTall = AutoMovieArchetypeMeasure.product([0.5, barHeight]);
  const halfPost = AutoMovieArchetypeMeasure.product([0.5, post]);
  const middleY = AutoMovieArchetypeMeasure.difference(height, halfTall);
  const across = AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.difference(width, post)]);
  const colors = {
    foot: input.colors?.foot ?? "#d9d9d9",
    upright: input.colors?.upright ?? "#c0c0c0",
    weight: input.colors?.weight ?? "#333333",
    bar: input.colors?.bar ?? "#f2f2f2",
  };

  const parts: Record<string, Parameters<typeof buildAssembly>[0]["parts"][string]> = {
    bar: {
      shape: {
        type: "extrusion",
        outer: [
          { x: AutoMovieArchetypeMeasure.product([-1, halfBar]), y: AutoMovieArchetypeMeasure.product([-1, halfTall]) },
          { x: halfBar, y: AutoMovieArchetypeMeasure.product([-1, halfTall]) },
          { x: halfBar, y: AutoMovieArchetypeMeasure.difference(halfTall, barEdge) },
          { x: AutoMovieArchetypeMeasure.difference(halfBar, barEdge), y: halfTall },
          { x: AutoMovieArchetypeMeasure.difference(barEdge, halfBar), y: halfTall },
          { x: AutoMovieArchetypeMeasure.product([-1, halfBar]), y: AutoMovieArchetypeMeasure.difference(halfTall, barEdge) },
        ],
        depth: width,
      },
      frame: AutoMovieArchetypeLocalFrame.facing([0, middleY, 0], [0, 1, 0], [0, 0, 1]),
      material: "plastic",
      color: colors.bar,
      weight: { type: "measured", kg: input.barKg ?? 0.35 },
      drawing: SPORT_FIELD_DRAWINGS.hurdleBar,
    },
    crossRail: {
      shape: {
        type: "tube",
        stations: [
          { y: 0, outer: halfPost },
          { y: AutoMovieArchetypeMeasure.difference(width, AutoMovieArchetypeMeasure.product([2, post])), outer: halfPost },
        ],
      },
      frame: AutoMovieArchetypeLocalFrame.turns(
        [AutoMovieArchetypeMeasure.difference(post, AutoMovieArchetypeMeasure.product([0.5, width])), railHeight, 0],
        [{ axis: "z", degrees: -90 }],
      ),
      material: "steel",
      color: colors.upright,
      weight: { type: "allocated" },
      drawing: SPORT_FIELD_DRAWINGS.bar,
    },
  };

  for (const [name, sign] of [["left", 1], ["right", -1]] as const) {
    const x = AutoMovieArchetypeMeasure.product([sign, across]);
    const zFoot = AutoMovieArchetypeMeasure.difference(halfPost, AutoMovieArchetypeMeasure.product([0.5, footLength]));
    parts[`${name}Foot`] = {
      shape: { type: "box", width: post, height: post, depth: footLength },
      at: [x, halfPost, zFoot],
      material: "steel",
      color: colors.foot,
      weight: { type: "allocated" },
      drawing: SPORT_FIELD_DRAWINGS.tubeZ,
    };
    parts[`${name}Upright`] = {
      shape: {
        type: "tube",
        stations: [
          { y: 0, outer: halfPost },
          { y: AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.difference(height, barHeight), post), outer: halfPost },
        ],
      },
      at: [x, post, 0],
      material: "steel",
      color: colors.upright,
      weight: { type: "allocated" },
      drawing: SPORT_FIELD_DRAWINGS.cappedPost,
    };
    const halfWeight = AutoMovieArchetypeMeasure.product([0.5, weightLength]);
    parts[`${name}Weight`] = {
      shape: { type: "box", width: post, height: weightHeight, depth: weightLength },
      frame: AutoMovieArchetypeLocalFrame.turns(
        [x, AutoMovieArchetypeMeasure.sum([post, AutoMovieArchetypeMeasure.product([0.5, weightHeight])]), AutoMovieArchetypeMeasure.product([-1, setback])],
        [{ axis: "x", degrees: -90 }],
      ),
      baseFrame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], [{ axis: "x", degrees: -90 }]),
      material: "steel",
      color: colors.weight,
      weight: { type: "measured", kg: input.weightKg ?? 3.7 },
      drawing: SPORT_FIELD_DRAWINGS.sheetY,
      motion: {
        type: "slide",
        range: [
          AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.sum([halfWeight, halfPost]), setback),
          AutoMovieArchetypeMeasure.difference(
            AutoMovieArchetypeMeasure.difference(footLength, halfPost),
            AutoMovieArchetypeMeasure.sum([setback, halfWeight]),
          ),
        ],
        control: `${name}Weight`,
      },
    };
  }

  return buildAssembly({
    draw,
    parts,
    totalKg: input.massKg ?? 10,
    sites: {
      top: AutoMovieArchetypeContact.edge({
        frame: AutoMovieArchetypeLocalFrame.turns([0, height, AutoMovieArchetypeMeasure.difference(barEdge, halfBar)], [{ axis: "y", degrees: 180 }]),
        length: width,
      }),
      bar: AutoMovieArchetypeContact.grip({
        frame: AutoMovieArchetypeLocalFrame.turns([0, middleY, 0], [{ axis: "x", degrees: -90 }]),
        length: width,
        radius: halfBar,
      }),
    },
    rig: {
      symmetries: [AutoMovieArchetypeLocalFrame.mirrorSides({
        id: "hurdleSides",
        across: "x",
        pairs: [["leftWeight", "rightWeight"]],
      })],
    },
  });
}
