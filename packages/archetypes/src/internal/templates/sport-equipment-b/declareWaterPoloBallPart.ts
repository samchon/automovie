import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { buildAssembly } from "./buildAssembly";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;

/** Declare a hollow water polo ball resting on its lowest point at the origin. */
export function declareWaterPoloBallPart(input: {
  readonly game?: "men" | "women";
  readonly circumference?: Measure;
  readonly massKg?: Measure;
  readonly material?: string;
  readonly color?: string;
  readonly wall?: Measure;
  readonly drawing?: IAutoMoviePartLeaf["drawing"];
} = {}): IAutoMoviePartAssembly {
  const women: boolean = input.game === "women";
  const circumference = input.circumference ??
    AutoMovieArchetypeMeasure.product([
      0.5,
      AutoMovieArchetypeMeasure.sum(women ? [0.65, 0.67] : [0.68, 0.71]),
    ]);
  const massKg = input.massKg ??
    AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([0.4, 0.45])]);
  const pi = Math.PI;
  const diameter = AutoMovieArchetypeMeasure.ratio(circumference, pi);
  const radius = AutoMovieArchetypeMeasure.product([0.5, diameter]);
  const topY = AutoMovieArchetypeMeasure.product([2, radius]);
  const center: readonly [Measure, Measure, Measure] = [0, radius, 0];
  return buildAssembly({
    totalKg: massKg,
    parts: {
      ball: {
        shape: { type: "sphere", radius },
        at: center,
        material: input.material ?? "rubber",
        color: input.color ?? "#edc93b",
        hollow: input.wall ?? true,
        weight: { type: "allocated" },
        ...(input.drawing === undefined ? {} : { drawing: input.drawing }),
      },
    },
    sites: {
      grip: AutoMovieArchetypeContact.grip({
        frame: AutoMovieArchetypeLocalFrame.turns(center, []),
        length: diameter,
        radius,
      }),
      top: AutoMovieArchetypeContact.point({
        frame: AutoMovieArchetypeLocalFrame.turns([0, topY, 0], []),
      }),
    },
    ports: {
      top: { frame: AutoMovieArchetypeLocalFrame.turns([0, topY, 0], []), accepts: "support" },
    },
  });
}
