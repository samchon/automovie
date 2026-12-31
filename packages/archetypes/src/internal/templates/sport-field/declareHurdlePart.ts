import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { buildAssembly } from "./buildAssembly";
import { SPORT_FIELD_DRAWINGS } from "./SPORT_FIELD_DRAWINGS";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Kind = "men110" | "women100" | "men400" | "women400";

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
