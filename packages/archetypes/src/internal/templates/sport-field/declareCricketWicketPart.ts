import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { buildAssembly } from "./buildAssembly";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;

/** Declare a three-stump cricket wicket with optional bails across local X. */
export function declareCricketWicketPart(input: {
  readonly height?: Measure;
  readonly width?: Measure;
  readonly diameter?: Measure;
  readonly massKg?: Measure;
  readonly bails?: boolean;
  readonly colors?: Readonly<Partial<Record<"wood", string>>>;
} = {}): IAutoMoviePartAssembly {
  const height = input.height ?? 0.71;
  const width = input.width ?? 0.2286;
  const diameter = input.diameter ?? 0.038;
  const radius = AutoMovieArchetypeMeasure.product([0.5, diameter]);
  const outerX = AutoMovieArchetypeMeasure.product([
    0.5,
    AutoMovieArchetypeMeasure.difference(width, diameter),
  ]);
  const color = input.colors?.wood ?? "#d2a679";
  const parts: Record<string, {
    readonly shape: IAutoMovieModelDeclaration.IBind<import("@automovie/interface").IAutoMoviePartLeaf.Shape, string>;
    readonly at?: readonly [Measure, Measure, Measure];
    readonly frame?: IAutoMovieModelDeclaration.IBind<import("@automovie/interface").IAutoMoviePartDeclaredFrame, string>;
    readonly material?: string;
    readonly color?: string;
    readonly weight?: IAutoMovieModelDeclaration.IBind<import("@automovie/interface").IAutoMoviePartLeaf.Weight, string>;
  }> = {};
  const sites: Record<string, IAutoMovieModelDeclaration.IBind<import("@automovie/interface").IAutoMoviePartLeaf.ISurface, string>> = {};
  const pigs: Array<readonly [string, Measure]> = [["leftStump", outerX], ["middleStump", 0], ["rightStump", outerX]];
  for (const index of [0, 1, 2] as const) {
    const [name, magnitude] = pigs[index]!;
    const x = name === "leftStump" ? AutoMovieArchetypeMeasure.difference(0, magnitude) : magnitude;
    parts[name] = {
      shape: { type: "tube", stations: [{ y: 0, outer: radius }, { y: height, outer: radius }] },
      at: [x, 0, 0],
      material: "wood",
      color,
      weight: { type: "allocated" },
    };
    sites[name] = AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.turns([x, AutoMovieArchetypeMeasure.product([0.5, height]), 0], []),
    });
  }
  if (input.bails !== false) {
    const bailRadius = AutoMovieArchetypeMeasure.product([0.5, 0.02]);
    for (const [name, sign] of [["leftBail", -1], ["rightBail", 1]] as const) {
      const x = AutoMovieArchetypeMeasure.product([sign, AutoMovieArchetypeMeasure.product([0.5, outerX])]);
      parts[name] = {
        shape: {
          type: "tube",
          stations: [{ y: 0, outer: bailRadius }, { y: outerX, outer: bailRadius }],
        },
        frame: AutoMovieArchetypeLocalFrame.turns([x, height, 0], [{ axis: "z", degrees: 90 }]),
        material: "wood",
        color,
        weight: { type: "allocated" },
      };
      sites[name] = AutoMovieArchetypeContact.point({
        frame: AutoMovieArchetypeLocalFrame.turns([x, height, 0], []),
      });
    }
  }
  return buildAssembly({
    parts,
    sites,
    totalKg: input.massKg ?? 1.5,
    rig: {
      symmetries: [AutoMovieArchetypeLocalFrame.mirrorSides({
        id: "wicketSides",
        across: "x",
        pairs: [
          ["leftStump", "rightStump"],
          ...(input.bails !== false ? [["leftBail", "rightBail"] as const] : []),
        ],
      })],
    },
  });
}
