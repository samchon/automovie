import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { buildAssembly } from "./buildAssembly";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;

/** Declare a race rail round an oval infield with its home straight at -X. */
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
  const radius = input.radius ?? 30;
  const height = input.height ?? 1;
  const post = input.post ?? 0.05;
  const spacing = input.spacing ?? 2.5;
  const color = input.colors?.rail ?? "#f4f4f4";
  const halfLap = AutoMovieArchetypeMeasure.product([0.5, lap]);
  const turn = AutoMovieArchetypeMeasure.product([Math.PI, radius]);
  const straight = AutoMovieArchetypeMeasure.difference(halfLap, turn);
  const halfStraight = AutoMovieArchetypeMeasure.product([0.5, straight]);
  const rail = AutoMovieArchetypeMeasure.product([0.5, post]);
  const parts: Record<string, {
    readonly shape: IAutoMovieModelDeclaration.IBind<import("@automovie/interface").IAutoMoviePartLeaf.Shape, string>;
    readonly at?: readonly [Measure, Measure, Measure];
    readonly frame?: IAutoMovieModelDeclaration.IBind<import("@automovie/interface").IAutoMoviePartDeclaredFrame, string>;
    readonly material?: string;
    readonly color?: string;
    readonly weight?: IAutoMovieModelDeclaration.IBind<import("@automovie/interface").IAutoMoviePartLeaf.Weight, string>;
  }> = {
    ring: {
      shape: { type: "torus", radius, tube: rail },
      at: [0, height, 0],
      material: "aluminium", color, weight: { type: "allocated" },
    },
    homeStraight: {
      shape: { type: "box", width: rail, height: rail, depth: straight },
      at: [AutoMovieArchetypeMeasure.product([-1, radius]), height, 0],
      material: "aluminium", color, weight: { type: "allocated" },
    },
    farStraight: {
      shape: { type: "box", width: rail, height: rail, depth: straight },
      at: [radius, height, 0],
      material: "aluminium", color, weight: { type: "allocated" },
    },
  };
  for (const [name, x, z] of [
    ["postHomeNear", AutoMovieArchetypeMeasure.product([-1, radius]), AutoMovieArchetypeMeasure.product([-1, halfStraight])],
    ["postHomeFar", AutoMovieArchetypeMeasure.product([-1, radius]), halfStraight],
    ["postFarNear", radius, AutoMovieArchetypeMeasure.product([-1, halfStraight])],
    ["postFarFar", radius, halfStraight],
  ] as const) {
    parts[name] = {
      shape: {
        type: "tube",
        stations: [
          { y: 0, outer: rail },
          { y: height, outer: rail },
        ],
      },
      at: [x, 0, z],
      material: "aluminium", color, weight: { type: "allocated" },
    };
  }
  parts.nearPost = {
    shape: {
      type: "tube",
      stations: [
        { y: 0, outer: rail },
        { y: height, outer: rail },
      ],
    },
    at: [
      AutoMovieArchetypeMeasure.product([-1, radius]),
      0,
      AutoMovieArchetypeMeasure.product([-1, spacing]),
    ],
    material: "aluminium", color, weight: { type: "allocated" },
  };
  return buildAssembly({
    parts,
    sites: {
      start: AutoMovieArchetypeContact.point({
        frame: AutoMovieArchetypeLocalFrame.facing(
          [AutoMovieArchetypeMeasure.product([-1, radius]), 0, AutoMovieArchetypeMeasure.product([-0.5, straight])],
          [0, 0, 1],
          [0, 1, 0],
        ),
      }),
    },
    totalKg: input.massKg ?? 15,
  });
}
