import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelRepeat,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeDragged } from "../../models/vehicles/land/AutoMovieArchetypeDragged";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { declareBars } from "../vehicle-structures/declareBars";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { DRAGGED_UNITS } from "./DRAGGED_UNITS";

type Dimension = AutoMovieArchetypeDragged.Dimension;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Site = IAutoMovieModelDeclaration.INode<
  IAutoMovieModelSite<AutoMovieArchetypeDragged.Affordance>,
  Dimension
>;

interface IForm {
  parts: IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension>[];
  connections: IAutoMovieModelDeclaration.INode<
    IAutoMovieModelConnection,
    Dimension
  >[];
  repeats?: IAutoMovieModelDeclaration.INode<
    IAutoMovieModelRepeat,
    Dimension
  >[];
  sites?: Site[];

  /** Height of the clevis, chain ring or bar at the front. */
  hitch: Value;
}

const SIDES = [
  { side: "left", sign: 1, edge: "max" },
  { side: "right", sign: -1, edge: "min" },
] as const;

const LENGTH = { dimension: "length" } as const;
const WIDTH = { dimension: "width" } as const;
const HEIGHT = { dimension: "height" } as const;
const BED_LENGTH = { dimension: "bedLength" } as const;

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
  const form: IForm = FORMS[kind];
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
    repeats: form.repeats,
    connections: form.connections,
    sites: [
      ...(form.sites ?? []),
      {
        id: "coupling", kind: "hook",
        at: { part: null, offset: { y: form.hitch, z: scaled(0.5, LENGTH) } },
      },
    ],
    physics: { mass: { dimension: "mass" }, material: "wood" },
  };
}

const PLOUGH: IForm = (() => {
  const grip = (sign: number) => ({
    x: scaled(sign / 2, { dimension: "handleSpread" }),
    y: { dimension: "handleHeight" } as const,
    z: scaled(-0.5, LENGTH),
  });
  // The share, its standard and mouldboard, and where the beam and handles meet
  // them are authored; the author states the spans.
  const { parts, connections } = declareBoxes<Dimension>([
    {
      id: "share",
      size: [WIDTH, 0.05, 0.35],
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
        offset: { x: scaled(-0.5, WIDTH), y: 0.175, z: -0.05 },
      },
    },
  ]);
  return {
    hitch: HEIGHT,
    connections,
    parts: [
      ...parts,
      ...declareBars<Dimension>([
        {
          id: "beam",
          radius: 0.04,
          from: { part: null, offset: { y: HEIGHT, z: scaled(0.5, LENGTH) } },
          to: { part: null, offset: { y: 0.3 } },
        },
        ...SIDES.map(({ side, sign }) => ({
          id: `handle-${side}`,
          radius: 0.02,
          from: { part: null, offset: { x: sign * 0.025, y: 0.3 } },
          to: { part: null, offset: grip(sign) },
        })),
      ]),
    ],
    sites: [
      ...SIDES.map(
        ({ side, sign }): Site => ({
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
        width: WIDTH,
        depth: 0.35,
      },
    ],
  };
})();

const HARROW: IForm = (() => {
  const { parts, connections } = declareBoxes<Dimension>([
    {
      id: "frame",
      size: [WIDTH, FRAME, LENGTH],
      on: { part: null, offset: { y: HEIGHT } },
    },
  ]);
  // Five files of four tines, each tine in the middle of its share of the frame.
  const rows = [0, 1, 2, 3].map((index) => ({
    id: `tine-${index}`,
    spread: {
      index,
      count: 4,
      course: {
        type: "line", along: "z", align: "center", length: LENGTH, space: "around",
      },
    } as const,
  }));
  return {
    hitch: HEIGHT,
    connections,
    parts: [
      ...parts,
      ...declareBars<Dimension>(
        rows.map(({ id, spread }) => ({
          id,
          radius: 0.012,
          from: { part: null, spread, offset: { y: HEIGHT } },
          to: { part: null, spread },
        })),
      ),
    ],
    repeats: [
      {
        parts: rows.map(({ id }) => id),
        course: {
          type: "line", along: "x", align: "center", length: WIDTH, space: "around",
        },
        count: 5,
      },
    ],
  };
})();

const LOG: IForm = (() => {
  const radius = scaled(0.5, WIDTH);
  return {
    hitch: radius,
    connections: [],
    parts: declareBars<Dimension>([
      {
        id: "log",
        radius,
        from: { part: null, offset: { y: radius, z: scaled(-0.5, LENGTH) } },
        to: { part: null, offset: { y: radius, z: scaled(0.5, LENGTH) } },
      },
    ]),
  };
})();

const SLEDGE_FORM: IForm = (() => {
  const { runner } = SLEDGE;
  // The supports fill what the runners and the bed leave of the height.
  const support = difference(HEIGHT, runner.height + SLEDGE.bed);
  return {
    hitch: HEIGHT,
    ...declareBoxes<Dimension>([
      {
        id: "bed",
        size: [WIDTH, SLEDGE.bed, BED_LENGTH],
        on: { part: null, offset: { y: HEIGHT } },
        by: { y: "max" },
      },
      ...SIDES.map(({ side, sign, edge }) => ({
        id: `support-${side}`,
        size: [runner.width, support, BED_LENGTH] as const,
        on: {
          part: null,
          offset: { x: scaled(sign / 2, WIDTH), y: runner.height },
        },
        by: { x: edge, y: "min" as const },
      })),
      ...SIDES.map(({ side, sign, edge }) => ({
        id: `runner-${side}`,
        size: [runner.width, runner.height, LENGTH] as const,
        on: { part: null, offset: { x: scaled(sign / 2, WIDTH) } },
        by: { x: edge, y: "min" as const },
      })),
    ]),
    sites: [
      {
        id: "bed",
        kind: "surface",
        at: { part: "bed", align: { y: "max" } },
        width: WIDTH,
        depth: BED_LENGTH,
      },
    ],
  };
})();

const FORMS: Readonly<Record<AutoMovieArchetypeDragged.Kind, IForm>> = {
  plough: PLOUGH,
  harrow: HARROW,
  log: LOG,
  sledge: SLEDGE_FORM,
};
