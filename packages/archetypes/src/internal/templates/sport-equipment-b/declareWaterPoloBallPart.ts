import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { buildAssembly } from "./buildAssembly";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;

const UNITS = { circumference: "m", diameter: "m", mass: "kg", wall: "m" } as const;
type Dim = keyof typeof UNITS;

const RULES = {
  type: "web" as const,
  title: "World Aquatics June 2025, Part Six Appendix 4 §20.4.3",
  address: "https://resources.fina.org/fina/document/2025/07/01/ed3110a4-2291-411d-8526-6f641bd9237a/Competition-Regulations_June-2025_Clean-updated-01.07.2025-.pdf",
} as const;

/** Declare a hollow water polo ball resting on its lowest point at the origin. */
export function declareWaterPoloBallPart(input: {
  readonly sizes?: "published" | "specimen";
  readonly game?: "men" | "women";
  readonly circumference?: Measure;
  readonly massKg?: Measure;
  readonly material?: string;
  readonly color?: string;
  readonly wall?: Measure;
  readonly drawing?: IAutoMoviePartLeaf["drawing"];
} = {}): IAutoMoviePartAssembly {
  const sizes = input.sizes ?? "published";
  const hasGame = input.game !== undefined;
  const women: boolean = input.game === "women";
  const circumference = input.circumference ??
    AutoMovieArchetypeMeasure.product([
      0.5,
      AutoMovieArchetypeMeasure.sum(women ? [0.65, 0.67] : [0.68, 0.71]),
    ]);
  const massKg = input.massKg ??
    AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([0.4, 0.45])]);
  const fixed: Partial<Record<Dim, number>> = {};
  if (typeof input.circumference === "number") fixed.circumference = input.circumference;
  if (typeof input.massKg === "number") fixed.mass = input.massKg;
  if (typeof input.wall === "number") fixed.wall = input.wall;
  const draw = AutoMovieArchetypeDraw.draw<Dim>({
    family: "waterPoloBall",
    units: UNITS,
    fixed,
    laws: {
      diameter: AutoMovieArchetypeMeasure.ratio({ dimension: "circumference" }, Math.PI),
    },
    ...(input.wall === undefined ? {} : {
      limits: {
        wall: AutoMovieArchetypeDraw.limitPositive("m", "A hollow ball has a wall."),
      },
    }),
    choices: {
      sizes: AutoMovieArchetypeDraw.choice<Dim>({
        value: sizes,
        options: {
          published: {
            choices: {
              game: AutoMovieArchetypeDraw.choice<Dim>({
                value: input.game ?? "men",
                options: {
                  men: {
                    bands: {
                      circumference: AutoMovieArchetypeDraw.band("m", 0.68, 0.71, RULES),
                      mass: AutoMovieArchetypeDraw.band("kg", 0.4, 0.45, RULES),
                    },
                  },
                  women: {
                    bands: {
                      circumference: AutoMovieArchetypeDraw.band("m", 0.65, 0.67, RULES),
                      mass: AutoMovieArchetypeDraw.band("kg", 0.4, 0.45, RULES),
                    },
                  },
                },
              }),
            },
          },
          specimen: {
            limits: {
              circumference: AutoMovieArchetypeDraw.limitPositive("m", "The ball has a circumference."),
              mass: AutoMovieArchetypeDraw.limitPositive("kg", "Weigh the ball in kilograms."),
            },
            ...(hasGame ? {
              choices: {
                game: AutoMovieArchetypeDraw.choice<Dim>({
                  value: undefined,
                  options: {},
                }),
              },
            } : {}),
          },
        },
      }),
    },
  });
  const pi = Math.PI;
  const diameter = AutoMovieArchetypeMeasure.ratio(circumference, pi);
  const radius = AutoMovieArchetypeMeasure.product([0.5, diameter]);
  const topY = AutoMovieArchetypeMeasure.product([2, radius]);
  const center: readonly [Measure, Measure, Measure] = [0, radius, 0];
  return buildAssembly({
    draw,
    parts: {
      ball: {
        shape: { type: "sphere", radius },
        at: center,
        material: input.material ?? "rubber",
        color: input.color ?? "#edc93b",
        hollow: input.wall ?? true,
        weight: { type: "measured", kg: massKg },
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
