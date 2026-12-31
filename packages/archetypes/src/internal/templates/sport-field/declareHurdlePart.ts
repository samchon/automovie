import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { buildAssembly } from "./buildAssembly";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;

/** Declare a sliding-weight hurdle across local X with feet toward -Z. */
export function declareHurdlePart(input: {
  readonly kind?: "men110" | "women100" | "men400" | "women400";
  readonly height?: Measure;
  readonly width?: Measure;
  readonly footLength?: Measure;
  readonly postThickness?: Measure;
  readonly barHeight?: Measure;
  readonly barDepth?: Measure;
  readonly weightKg?: Measure;
  readonly weightLength?: Measure;
  readonly weightHeight?: Measure;
  readonly weightSetback?: Measure;
  readonly barKg?: Measure;
  readonly massKg?: Measure;
  readonly colors?: Readonly<Partial<Record<"foot" | "upright" | "weight" | "bar", string>>>;
} = {}): IAutoMoviePartAssembly {
  const heights: Record<string, number> = { men110: 1.067, women100: 0.838, men400: 0.914, women400: 0.762 };
  const kind = input.kind ?? "men110";
  const height = input.height ?? heights[kind]!;
  const width = input.width ?? 1.2;
  const footLength = input.footLength ?? 0.6;
  const post = input.postThickness ?? 0.03;
  const barHeight = input.barHeight ?? 0.04;
  const barDepth = input.barDepth ?? 0.02;
  const weightLength = input.weightLength ?? 0.12;
  const weightHeight = input.weightHeight ?? 0.12;
  const setback = input.weightSetback ?? 0.45;
  const halfBar = AutoMovieArchetypeMeasure.product([0.5, barDepth]);
  const halfTall = AutoMovieArchetypeMeasure.product([0.5, barHeight]);
  const middleY = AutoMovieArchetypeMeasure.difference(height, halfTall);
  const across = AutoMovieArchetypeMeasure.product([
    0.5,
    AutoMovieArchetypeMeasure.difference(width, post),
  ]);
  const colors = {
    foot: input.colors?.foot ?? "#d9d9d9",
    upright: input.colors?.upright ?? "#c0c0c0",
    weight: input.colors?.weight ?? "#333333",
    bar: input.colors?.bar ?? "#f2f2f2",
  };
  const parts: Record<string, {
    readonly shape: IAutoMovieModelDeclaration.IBind<import("@automovie/interface").IAutoMoviePartLeaf.Shape, string>;
    readonly at?: readonly [Measure, Measure, Measure];
    readonly frame?: IAutoMovieModelDeclaration.IBind<import("@automovie/interface").IAutoMoviePartDeclaredFrame, string>;
    readonly material?: string;
    readonly color?: string;
    readonly weight?: IAutoMovieModelDeclaration.IBind<import("@automovie/interface").IAutoMoviePartLeaf.Weight, string>;
    readonly motion?: {
      readonly type: "slide" | "hinge";
      readonly range: [Measure, Measure];
      readonly control?: string;
    };
  }> = {
    bar: {
      shape: { type: "box", width, height: barHeight, depth: barDepth },
      at: [0, middleY, 0],
      material: "plastic",
      color: colors.bar,
      weight: { type: "measured", kg: input.barKg ?? 0.35 },
    },
  };
  for (const [name, sign] of [["left", 1], ["right", -1]] as const) {
    const x = AutoMovieArchetypeMeasure.product([sign, across]);
    const zFoot = AutoMovieArchetypeMeasure.difference(
      AutoMovieArchetypeMeasure.product([-0.5, footLength]),
      AutoMovieArchetypeMeasure.product([0.5, post]),
    );
    parts[`${name}Foot`] = {
      shape: { type: "box", width: post, height: post, depth: footLength },
      at: [x, AutoMovieArchetypeMeasure.product([0.5, post]), zFoot],
      material: "steel",
      color: colors.foot,
      weight: { type: "allocated" },
    };
    parts[`${name}Upright`] = {
      shape: {
        type: "tube",
        stations: [
          { y: 0, outer: AutoMovieArchetypeMeasure.product([0.5, post]) },
          { y: AutoMovieArchetypeMeasure.difference(height, barHeight), outer: AutoMovieArchetypeMeasure.product([0.5, post]) },
        ],
      },
      at: [x, post, 0],
      material: "steel",
      color: colors.upright,
      weight: { type: "allocated" },
    };
    const weightX = x;
    parts[`${name}Weight`] = {
      shape: { type: "box", width: post, height: weightHeight, depth: weightLength },
      frame: AutoMovieArchetypeLocalFrame.turns(
        [weightX, AutoMovieArchetypeMeasure.sum([post, AutoMovieArchetypeMeasure.product([0.5, weightHeight])]), 0],
        [{ axis: "x", degrees: -90 }],
      ),
      material: "steel",
      color: colors.weight,
      weight: { type: "measured", kg: input.weightKg ?? 3.8 },
      motion: {
        type: "slide",
        range: [
          AutoMovieArchetypeMeasure.difference(0, setback),
          AutoMovieArchetypeMeasure.difference(
            AutoMovieArchetypeMeasure.difference(footLength, post),
            setback,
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
      top: AutoMovieArchetypeContact.point({
        frame: AutoMovieArchetypeLocalFrame.facing([0, height, 0], [0, 1, 0], [-1, 0, 0]),
      }),
      bar: AutoMovieArchetypeContact.grip({
        frame: AutoMovieArchetypeLocalFrame.facing([0, middleY, 0], [0, 0, -1], [1, 0, 0]),
        length: width,
        radius: halfBar,
      }),
    },
    rig: {
      symmetries: [AutoMovieArchetypeLocalFrame.mirrorSides({
        id: "hurdleSides",
        across: "x",
        pairs: [["leftWeight", "rightWeight"]],
        opposed: ["leftWeight", "rightWeight"],
      })],
    },
  });
}
