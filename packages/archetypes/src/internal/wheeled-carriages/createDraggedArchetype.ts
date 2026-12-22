import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeDragged } from "../../models/vehicles/land/AutoMovieArchetypeDragged";
import { declareBars } from "../vehicle-structures/declareBars";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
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

/** Authored thickness of a harrow's frame, metres. */
const FRAME: number = 0.06;

/** Authored section of a sledge's runners and thickness of its bed, metres. */
const SLEDGE = { runner: { width: 0.06, height: 0.08 }, bed: 0.05 } as const;

/** A plough, a harrow, a chained log or a sledge on runners. */
export function createDraggedArchetype(
  params: AutoMovieArchetypeDragged.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeDragged.Affordance,
  Dimension
> {
  const { id, kind, location, ...fixed } = params;
  const span = {
    required: true, minimum: 0, maximum: null, open: "minimum",
    unit: "m", source: "Measured implement dimension.",
  } as const;
  const form = params.kind === "plough" ? FORMS.plough(params)
    : params.kind === "sledge" ? FORMS.sledge(params)
    : params.kind === "harrow" ? FORMS.harrow(params)
    : FORMS.log(params);
  return {
    type: "model", id: id ?? "dragged", location,
    name: kind,
    draw: {
      family: "dragged",
      units: DRAGGED_UNITS,
      fixed,
      limits: {
        length: span,
        width: kind === "sledge" ? {
          required: true, minimum: 2 * SLEDGE.runner.width, maximum: null, unit: "m",
          source: "Two runners fit under the bed.",
        } : span,
        mass: { ...span, unit: "kg", source: "Measured implement mass." },
      },
      choices: { kind: { value: kind, options: {
        plough: { limits: { height: span, handleSpread: span, handleHeight: span } },
        harrow: { limits: { height: { ...span, minimum: FRAME / 2 } } },
        log: {},
        sledge: {
          limits: {
            height: { ...span, minimum: SLEDGE.runner.height + SLEDGE.bed },
            bedLength: { ...span, maximum: "length" },
          },
        },
      } } },
    },
    parts: form.parts,
    connections: form.connections,
    sites: [
      ...(form.sites ?? []),
      {
        id: "coupling", kind: "hook",
        at: { part: null, offset: { y: form.hitch, z: 0.5 * params.length } },
      },
    ],
    physics: { mass: { dimension: "mass" }, material: "wood" },
  };
}
const FORMS: {
  [K in AutoMovieArchetypeDragged.Kind]: (
    d: Extract<AutoMovieArchetypeDragged.IParams, { kind: K }>,
  ) => IForm;
} = {
  plough: (d) => {
    const nose: number = 0.5 * d.length;
    const tail: number = -0.5 * d.length;
    const heel = 0;
    const grip = (sign: number) => ({
      x: (sign / 2) * d.handleSpread,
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
        id: "standard",
        size: [0.05, 0.25, 0.05],
        on: { part: "share", align: { y: "max" } },
        by: { y: "min" },
      },
      {
        id: "mouldboard",
        size: [0.03, 0.25, 0.4],
        on: {
          part: null,
          offset: {
            x: -0.5 * d.width,
            y: 0.175,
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
        size: [d.width, FRAME, d.length],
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
              const x: number = ((across + 0.5) / 5 - 0.5) * d.width;
              const z: number = ((along + 0.5) / 4 - 0.5) * d.length;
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
    const radius: number = 0.5 * d.width;
    return {
      hitch: radius,
      connections: [],
      parts: declareBars([
        {
          id: "log",
          radius,
          from: {
            part: null,
            offset: { y: radius, z: -0.5 * d.length },
          },
          to: {
            part: null,
            offset: { y: radius, z: 0.5 * d.length },
          },
        },
      ]),
    };
  },
  sledge: (d) => {
    const bed = d.bedLength;
    const { runner } = SLEDGE;
    // The supports fill what the runners and the bed leave of the height.
    const support: number = d.height - runner.height - SLEDGE.bed;
    return {
      hitch: d.height,
      ...declareBoxes([
        {
          id: "bed",
          size: [d.width, SLEDGE.bed, bed],
          on: { part: null, offset: { y: d.height } },
          by: { y: "max" },
        },
        ...SIDES.map(({ side, sign, edge }) => ({
          id: `support-${side}`,
          size: [runner.width, support, bed] as const,
          on: {
            part: null,
            offset: { x: (sign / 2) * d.width, y: runner.height },
          },
          by: { x: edge, y: "min" as const },
        })),
        ...SIDES.map(({ side, sign, edge }) => ({
          id: `runner-${side}`,
          size: [runner.width, runner.height, d.length] as const,
          on: {
            part: null,
            offset: { x: (sign / 2) * d.width },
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
