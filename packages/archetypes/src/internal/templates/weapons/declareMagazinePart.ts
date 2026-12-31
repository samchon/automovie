import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { buildAssembly } from "./buildAssembly";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Part = Parameters<typeof buildAssembly>[0]["parts"][string];

/** Declare a detachable box magazine with feed lips, follower travel and optional top round. */
export function declareMagazinePart(input: {
  readonly kind?: "pistol" | "rifle";
  readonly loaded?: boolean;
  readonly length?: Measure;
  readonly width?: Measure;
  readonly depth?: Measure;
  readonly wall?: Measure;
  readonly basePlate?: Measure;
  readonly curve?: Measure;
  readonly upperCurve?: Measure;
  readonly lip?: Measure;
  readonly lipLength?: Measure;
  readonly front?: Measure;
  readonly follower?: Measure;
  readonly followerDrop?: Measure;
  readonly roundDiameter?: Measure;
  readonly roundLength?: Measure;
  readonly noseLength?: Measure;
  readonly tipDiameter?: Measure;
  readonly rounds?: Measure;
  readonly kg?: Measure;
  readonly build?: Readonly<Record<string, unknown>>;
  readonly colors?: Readonly<Partial<Record<"shell" | "follower" | "round", string>>>;
} = {}): IAutoMoviePartAssembly {
  const kind = input.kind ?? "pistol";
  const defaults = kind === "rifle"
    ? { length: 0.1905, width: 0.022098, depth: 0.06604, mass: 0.1438, roundDiameter: 0.00762, roundLength: 0.045, noseLength: 0.015 }
    : { length: 0.12555, width: 0.0285, depth: 0.04188, mass: 0.0397, roundDiameter: 0.0098, roundLength: 0.029, noseLength: 0.01 };
  const length = input.length ?? defaults.length;
  const width = input.width ?? defaults.width;
  const depth = input.depth ?? defaults.depth;
  const wall = input.wall ?? 0.0015;
  const basePlate = input.basePlate ?? 0.005;
  const colors = {
    shell: input.colors?.shell ?? "#3f4246",
    follower: input.colors?.follower ?? "#55595f",
    round: input.colors?.round ?? "#b08d57",
  };
  const halfLength = AutoMovieArchetypeMeasure.product([0.5, length]);
  const twiceWall = AutoMovieArchetypeMeasure.product([2, wall]);
  const innerWidth = AutoMovieArchetypeMeasure.difference(width, twiceWall);
  const innerDepth = AutoMovieArchetypeMeasure.difference(depth, twiceWall);
  const followerY = AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.sum([length, wall]), wall);
  const parts: Record<string, Part> = {
    shell: {
      shape: { type: "box", width, height: length, depth },
      at: [0, halfLength, 0],
      material: "plastic", color: colors.shell, hollow: wall, weight: { type: "allocated" },
    },
    basePlate: {
      shape: { type: "box", width: AutoMovieArchetypeMeasure.sum([width, 0.004]), height: basePlate, depth: AutoMovieArchetypeMeasure.sum([depth, 0.004]) },
      at: [0, AutoMovieArchetypeMeasure.product([0.5, basePlate]), 0],
      material: "steel", color: colors.shell, weight: { type: "allocated" },
    },
    follower: {
      shape: { type: "box", width: innerWidth, height: input.follower ?? 0.012, depth: innerDepth },
      at: [0, AutoMovieArchetypeMeasure.difference(followerY, 0.012), 0],
      material: "plastic", color: colors.follower, weight: { type: "allocated" },
      motion: { type: "slide", range: [AutoMovieArchetypeMeasure.product([-0.5, AutoMovieArchetypeMeasure.difference(length, basePlate)]), 0], control: "follower" },
    },
  };
  const sites: Record<string, IAutoMovieModelDeclaration.IBind<import("@automovie/interface").IAutoMoviePartLeaf.ISurface, string>> = {
    feed: AutoMovieArchetypeContact.pad({
      frame: AutoMovieArchetypeLocalFrame.turns([0, length, 0], []),
      width: innerWidth,
      depth,
    }),
    grip: AutoMovieArchetypeContact.grip({
      frame: AutoMovieArchetypeLocalFrame.facing([0, halfLength, 0], [-1, 0, 0], [0, 1, 0]),
      length: AutoMovieArchetypeMeasure.difference(length, basePlate),
      radius: AutoMovieArchetypeMeasure.product([0.5, width]),
    }),
    rest: AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, -1, 0], [1, 0, 0]),
    }),
    follower: AutoMovieArchetypeContact.pad({
      frame: AutoMovieArchetypeLocalFrame.turns([0, followerY, 0], []),
      width: innerWidth,
      depth: innerDepth,
    }),
    column: AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.turns([0, followerY, AutoMovieArchetypeMeasure.product([-0.5, innerDepth])], []),
    }),
  };
  if (input.loaded === true) {
    const roundDiameter = input.roundDiameter ?? defaults.roundDiameter;
    const roundLength = input.roundLength ?? defaults.roundLength;
    parts.round = {
      shape: {
        type: "tube",
        stations: [
          { y: 0, outer: AutoMovieArchetypeMeasure.product([0.5, roundDiameter]) },
          { y: roundLength, outer: AutoMovieArchetypeMeasure.product([0.5, roundDiameter]) },
        ],
      },
      frame: AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.difference(followerY, roundDiameter), 0], [{ axis: "x", degrees: 90 }]),
      material: "steel", color: colors.round, weight: { type: "drawing" },
    };
  }
  const rounds = input.loaded === true ? (input.rounds ?? (kind === "rifle" ? 0.357 : 0.237)) : 0;
  const empty = input.kg ?? defaults.mass;
  return buildAssembly({
    parts,
    sites,
    totalKg: AutoMovieArchetypeMeasure.sum([empty, rounds]),
  });
}
