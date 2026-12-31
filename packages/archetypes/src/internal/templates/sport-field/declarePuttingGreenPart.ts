import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { buildAssembly } from "./buildAssembly";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;

/** Declare a square putting green with a sunken central cup. */
export function declarePuttingGreenPart(input: {
  readonly side?: Measure;
  readonly massKg?: Measure;
  readonly hole?: Readonly<{ readonly diameter?: Measure; readonly depth?: Measure; readonly floor?: Measure }>;
  readonly colors?: Readonly<Partial<Record<"turf" | "cup", string>>>;
} = {}): IAutoMoviePartAssembly {
  const side = input.side ?? 6;
  const massKg = input.massKg ?? 1000;
  const diameter = input.hole?.diameter ?? 0.10795;
  const depth = input.hole?.depth ?? 0.1016;
  const floor = input.hole?.floor ?? 0.02;
  const cupR = AutoMovieArchetypeMeasure.product([0.5, diameter]);
  const turfDepth = AutoMovieArchetypeMeasure.sum([depth, floor]);
  const colors = {
    turf: input.colors?.turf ?? "#3f8a3a",
    cup: input.colors?.cup ?? "#e9e9e4",
  };
  return buildAssembly({
    totalKg: massKg,
    parts: {
      turf: {
        shape: { type: "box", width: side, height: turfDepth, depth: side },
        at: [0, AutoMovieArchetypeMeasure.product([-0.5, turfDepth]), 0],
        material: "fabric",
        color: colors.turf,
        weight: { type: "allocated" },
      },
      cupBottom: {
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: cupR },
            { y: floor, outer: cupR },
          ],
        },
        at: [0, AutoMovieArchetypeMeasure.product([-1, turfDepth]), 0],
        material: "plastic",
        color: colors.cup,
        weight: { type: "allocated" },
      },
    },
    sites: {
      green: AutoMovieArchetypeContact.top({
        frame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []),
        width: side,
        depth: side,
      }),
      cup: AutoMovieArchetypeContact.round({
        frame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []),
        radius: cupR,
      }),
    },
  });
}
