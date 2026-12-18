import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelBand,
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieModelOption,
  IAutoMovieModelSite,
} from "@automovie/interface";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeDragged } from "../../vehicles/land/AutoMovieArchetypeDragged";
import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
import { declareBars } from "../vehicle-structures/declareBars";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { DRAGGED_DIMENSIONS } from "./DRAGGED_DIMENSIONS";
import { DRAGGED_SIZES } from "./DRAGGED_SIZES";
import { DRAGGED_UNITS } from "./DRAGGED_UNITS";

type Dimension = AutoMovieArchetypeDragged.Dimension;

interface IForm {
  parts: IAutoMovieModelElement[];
  connections: IAutoMovieModelConnection[];
  sites?: IAutoMovieModelSite<AutoMovieArchetypeDragged.Affordance>[];

  /** Height of the clevis, chain ring or bar at the front. */
  hitch: number;
}

const SIDES = [
  { side: "left", sign: 1, edge: "max" },
  { side: "right", sign: -1, edge: "min" },
] as const;

/** A plough, a harrow, a chained log or a sledge on runners. */
export function createDraggedArchetype(
  params: AutoMovieArchetypeDragged.IParams,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeDragged.Affordance,
  Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    Dimension,
    { kind: AutoMovieArchetypeDragged.Kind }
  >({
    family: "dragged",
    units: DRAGGED_UNITS,
    choices: {
      kind: {
        value: params.kind,
        options: {
          plough: sizesOf("plough", params),
          harrow: sizesOf("harrow", params),
          log: sizesOf("log", params),
          sledge: sizesOf("sledge", params),
        },
      },
    },
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareDragged(dimensions.value, params.id),
  );
}

/** A kind's sizes: the author's where given, else the estimate. */
function sizesOf(
  kind: AutoMovieArchetypeDragged.Kind,
  params: AutoMovieArchetypeDragged.IParams,
): IAutoMovieModelOption<Dimension> {
  return {
    bands: Object.fromEntries(
      DRAGGED_DIMENSIONS.map((key: Dimension) => {
        const size: number = params[key] ?? DRAGGED_SIZES[kind][key];
        return [
          key,
          AutoMovieArchetypeBand.of(
            DRAGGED_UNITS[key],
            size,
            size,
            params[key] === undefined
              ? "a construction estimate, none read from a maker"
              : "the author's size",
            true,
          ),
        ];
      }),
    ) as Record<Dimension, IAutoMovieModelBand>,
  };
}

function declareDragged(
  dimensions: IAutoMovieModelDimensions<
    Dimension,
    { kind: AutoMovieArchetypeDragged.Kind }
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<AutoMovieArchetypeDragged.Affordance, Dimension> {
  const d = dimensions.values as Readonly<Record<Dimension, number>>;
  const { kind } = dimensions.choices;
  const form: IForm = FORMS[kind](d);
  return {
    id,
    name: kind,
    dimensions,
    parts: form.parts,
    connections: form.connections,
    sites: [
      ...(form.sites ?? []),
      {
        id: "coupling",
        kind: "hook",
        at: {
          part: null,
          offset: { y: form.hitch, z: sumArchetypeTerms([0.5, d.length]) },
        },
      },
    ],
    physics: { mass: d.mass, material: "wood" },
  };
}

const FORMS: Readonly<
  Record<
    AutoMovieArchetypeDragged.Kind,
    (d: Readonly<Record<Dimension, number>>) => IForm
  >
> = {
  plough: (d) => {
    const nose: number = sumArchetypeTerms([0.5, d.length]);
    const tail: number = sumArchetypeTerms([-0.5, d.length]);
    const heel: number = sumArchetypeTerms([-0.125, d.length]);
    const grip = (sign: number) => ({
      x: sumArchetypeTerms([sign / 2, d.handleSpread]),
      y: d.handleHeight,
      z: tail,
    });
    const { parts, connections } = declareBoxes([
      {
        id: "share",
        size: [d.width, 0.05, 0.35],
        on: { part: null },
        by: { y: "min" },
      },
      {
        id: "mouldboard",
        size: [0.03, 0.25, 0.4],
        on: {
          part: null,
          offset: {
            x: sumArchetypeTerms([-0.5, d.width]),
            y: 0.15,
            z: -0.05,
          },
        },
      },
    ]);
    return {
      hitch: d.height,
      connections,
      parts: [
        ...parts,
        ...declareBars([
          {
            id: "beam",
            radius: 0.04,
            from: { part: null, offset: { y: d.height, z: nose } },
            to: { part: null, offset: { y: 0.3, z: heel } },
          },
          ...SIDES.map(({ side, sign }) => ({
            id: `handle-${side}`,
            radius: 0.02,
            from: {
              part: null,
              offset: { x: sign * 0.025, y: 0.3, z: heel },
            },
            to: { part: null, offset: grip(sign) },
          })),
        ]),
      ],
      sites: [
        ...SIDES.map(
          ({
            side,
            sign,
          }): IAutoMovieModelSite<AutoMovieArchetypeDragged.Affordance> => ({
            id: `${side}Handle`,
            kind: "bar",
            symmetry: "round",
            at: { part: null, offset: grip(sign) },
            grip: "power",
            aperture: 0.04,
            length: 0.12,
          }),
        ),
        {
          id: "share",
          kind: "surface",
          at: { part: "share", align: { y: "min" } },
          width: d.width,
          depth: 0.35,
        },
      ],
    };
  },
  harrow: (d) => {
    const { parts, connections } = declareBoxes([
      {
        id: "frame",
        size: [d.width, 0.06, d.length],
        on: { part: null, offset: { y: d.height } },
      },
    ]);
    return {
      hitch: d.height,
      connections,
      parts: [
        ...parts,
        // Five tines across by four along, each in the middle of its share.
        ...declareBars(
          [0, 1, 2, 3, 4].flatMap((across: number) =>
            [0, 1, 2, 3].map((along: number) => {
              const x: number = sumArchetypeTerms([
                (across + 0.5) / 5 - 0.5,
                d.width,
              ]);
              const z: number = sumArchetypeTerms([
                (along + 0.5) / 4 - 0.5,
                d.length,
              ]);
              return {
                id: `tine-${across}-${along}`,
                radius: 0.012,
                from: { part: "frame", offset: { x, z } },
                to: { part: null, offset: { x, z } },
              };
            }),
          ),
        ),
      ],
    };
  },
  log: (d) => {
    const radius: number = sumArchetypeTerms([0.5, d.width]);
    return {
      hitch: radius,
      connections: [],
      parts: declareBars([
        {
          id: "log",
          radius,
          from: {
            part: null,
            offset: { y: radius, z: sumArchetypeTerms([-0.5, d.length]) },
          },
          to: {
            part: null,
            offset: { y: radius, z: sumArchetypeTerms([0.5, d.length]) },
          },
        },
      ]),
    };
  },
  sledge: (d) => {
    const bed: number = sumArchetypeTerms([0.9, d.length]);
    return {
      hitch: d.height,
      ...declareBoxes([
        {
          id: "bed",
          size: [d.width, 0.05, bed],
          on: { part: null, offset: { y: d.height } },
          by: { y: "max" },
        },
        ...SIDES.map(({ side, sign, edge }) => ({
          id: `runner-${side}`,
          size: [0.06, 0.08, d.length] as const,
          on: {
            part: null,
            offset: { x: sumArchetypeTerms([sign / 2, d.width]) },
          },
          by: { x: edge, y: "min" as const },
        })),
      ]),
      sites: [
        {
          id: "bed",
          kind: "surface",
          at: { part: "bed", align: { y: "max" } },
          width: d.width,
          depth: bed,
        },
      ],
    };
  },
};
