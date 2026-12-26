import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
  IAutoMovieModelElement,
  IAutoMovieModelFit,
  IAutoMovieModelRepeat,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeDragged } from "../../models/vehicles/land/AutoMovieArchetypeDragged";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { withReference } from "../authored-measures/withReference";
import { touching } from "../contact-surfaces/touching";
import { dressModel } from "../detail-forms/dressModel";
import { DRAGGED_DRESS } from "../vehicle-detail/DRAGGED_DRESS";
import { TIMBER_DRESS } from "../vehicle-detail/TIMBER_DRESS";
import { declareBars } from "../vehicle-structures/declareBars";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { DRAGGED_COLORS } from "./DRAGGED_COLORS";
import { DRAGGED_CONSTRAINTS } from "./DRAGGED_CONSTRAINTS";
import { DRAGGED_LIMITS } from "./DRAGGED_LIMITS";
import { DRAGGED_REFERENCE } from "./DRAGGED_REFERENCE";
import { DRAGGED_UNITS } from "./DRAGGED_UNITS";
import { paintSlots } from "./paintSlots";

type Dimension = AutoMovieArchetypeDragged.Dimension;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Site = IAutoMovieModelDeclaration.INode<
  IAutoMovieModelSite<AutoMovieArchetypeDragged.Affordance>,
  Dimension
>;

interface IForm {
  parts: IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension>[];
  fits?: IAutoMovieModelDeclaration.INode<IAutoMovieModelFit, Dimension>[];
  connections: IAutoMovieModelDeclaration.INode<
    IAutoMovieModelConnection,
    Dimension
  >[];
  repeats?: IAutoMovieModelDeclaration.INode<
    IAutoMovieModelRepeat,
    Dimension
  >[];
  sites?: Site[];

  /** High detail of parts that stand by a spread, which no table can dress. */
  drawings?: () => IAutoMovieModelDeclaration.INode<IAutoMovieModelDrawing, Dimension>[];

  /** Height of the clevis, chain ring or bar at the front. */
  hitch: Value;
}

const SIDES = [
  { side: "left", sign: 1, edge: "max" },
  { side: "right", sign: -1, edge: "min" },
] as const;

const LENGTH = quantity<Dimension>("length");
const WIDTH = quantity<Dimension>("width");
const HEIGHT = quantity<Dimension>("height");
const BED_LENGTH = quantity<Dimension>("bedLength");

const IRON = {
  color: "metal",
  density: MATERIAL_DENSITIES.wroughtIron,
} as const;
const WOOD = {
  color: "wood",
  density: MATERIAL_DENSITIES.oak,
} as const;

/** A plough, a harrow, a chained log or a sledge on runners. */
export function createDraggedArchetype(
  params: AutoMovieArchetypeDragged.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeDragged.Affordance,
  Dimension
> {
  const { id, kind, location } = params;
  const form: IForm = declareForm(params);
  const model: IAutoMovieModelDeclaration<AutoMovieArchetypeDragged.Affordance, Dimension> = {
    type: "model",
    id: id ?? "dragged",
    location,
    name: kind,
    draw: withReference<Dimension>(
      {
        family: "dragged",
        units: DRAGGED_UNITS,
        fixed: params,
        limits: DRAGGED_LIMITS[kind],
        constraints: DRAGGED_CONSTRAINTS[kind],
        choices: { kind: { value: kind, options: { [kind]: {} } } },
      },
      DRAGGED_REFERENCE[kind],
    ),
    parts: paintSlots(form.parts, { ...DRAGGED_COLORS, ...params.colors }),
    repeats: form.repeats,
    fits: form.fits,
    connections: form.connections,
    sites: touching([
      ...(form.sites ?? []),
      {
        id: "coupling",
        at: { part: null, offset: { y: form.hitch, z: scaled(0.5, LENGTH) } },
      },
    ]),
    physics: { mass: { dimension: "mass" }, material: "wood" },
  };
  return dressModel(model, params.detail, DRAGGED_DRESS, form.drawings);
}

function declareForm(params: AutoMovieArchetypeDragged.IParams): IForm {
  switch (params.kind) {
    case "plough":
      return declarePlough();
    case "harrow":
      return declareHarrow(params.tines ?? { bars: 5, each: 4 });
    case "log":
      return declareLog();
    case "sledge":
      return declareSledge();
  }
}

/**
 * An iron share on the furrow's bottom under a standard, with the mouldboard on
 * its right edge, and a wooden beam and two handles from the standard's top.
 */
function declarePlough(): IForm {
  const rise = quantity<Dimension>("beamRise");
  const shareLength = quantity<Dimension>("shareLength");
  const shareDepth = quantity<Dimension>("shareDepth");
  const handle = quantity<Dimension>("handleDiameter");
  const standard = quantity<Dimension>("standardWidth");
  const grip = (sign: number) => ({
    x: scaled(sign / 2, quantity<Dimension>("handleSpread")),
    y: quantity<Dimension>("handleHeight"),
    z: scaled(-0.5, LENGTH),
  });
  const { parts, connections } = declareBoxes<Dimension>([
    {
      id: "share",
      size: [WIDTH, shareDepth, shareLength],
      on: { part: null },
      by: { y: "min" },
      ...IRON,
    },
    {
      id: "standard",
      size: [standard, difference(rise, shareDepth), standard],
      on: { part: "share", align: { y: "max" } },
      by: { y: "min" },
      ...IRON,
    },
    {
      id: "mouldboard",
      size: [
        quantity("mouldboardSheet"),
        quantity("mouldboardHeight"),
        quantity("mouldboardLength"),
      ],
      on: {
        part: "share",
        align: { x: "min", y: "max" },
        offset: { z: scaled(-1, quantity<Dimension>("mouldboardBehind")) },
      },
      by: { y: "min" },
      ...IRON,
    },
  ]);
  return {
    // The beam and both handles end in the head of the standard.
    fits: [
      {
        parts: ["standard", "beam", ...SIDES.map(({ side }) => `handle-${side}`)],
        depth: {
          operator: "max",
          left: scaled(0.5, quantity<Dimension>("beamDiameter")),
          right: scaled(0.5, handle),
        },
      },
    ],
    hitch: HEIGHT,
    connections,
    parts: [
      ...parts,
      ...declareBars<Dimension>([
        {
          id: "beam",
          radius: scaled(0.5, quantity("beamDiameter")),
          from: { part: null, offset: { y: HEIGHT, z: scaled(0.5, LENGTH) } },
          to: { part: null, offset: { y: rise } },
          ...WOOD,
        },
        ...SIDES.map(({ side, sign }) => ({
          id: `handle-${side}`,
          radius: scaled<Dimension>(0.5, handle),
          from: { part: null, offset: { x: scaled<Dimension>(sign / 2, standard), y: rise } },
          to: { part: null, offset: grip(sign) },
          ...WOOD,
        })),
      ]),
    ],
    sites: [
      ...SIDES.map(
        ({ side, sign }): Site => ({
          id: `${side}Grip`,
          symmetry: "round",
          at: { part: null, offset: grip(sign) },
          aperture: handle,
          length: quantity<Dimension>("gripLength"),
        }),
      ),
      {
        id: "share",
        at: { part: "share", align: { y: "min" } },
        width: WIDTH,
        depth: shareLength,
      },
    ],
  };
}

/**
 * A frame of bars along the harrow between one across its front and one across
 * its rear, with iron tines through each bar down to the ground.
 */
function declareHarrow(tines: AutoMovieArchetypeDragged.ITines): IForm {
  const barWidth = quantity<Dimension>("barWidth");
  const barHeight = quantity<Dimension>("barHeight");
  const { parts, connections } = declareBoxes<Dimension>([
    ...(["max", "min"] as const).map((end) => ({
      id: end === "max" ? "frame-front" : "frame-rear",
      size: [WIDTH, barHeight, barWidth] as const,
      on: {
        part: null,
        offset: { y: HEIGHT, z: scaled<Dimension>(end === "max" ? 0.5 : -0.5, LENGTH) },
      },
      by: { z: end },
      ...WOOD,
    })),
    {
      id: "frame-bar",
      size: [barWidth, barHeight, difference(LENGTH, scaled(2, barWidth))],
      on: { part: null, offset: { y: HEIGHT } },
      ...WOOD,
    },
  ]);
  const top = sum(HEIGHT, scaled(0.5, barHeight));
  // Each tine in the middle of its share of the bar.
  const rows = Array.from({ length: tines.each }, (_, index) => ({
    id: `tine-${index}`,
    spread: {
      index,
      count: tines.each,
      course: {
        type: "line", along: "z", align: "center",
        length: difference(LENGTH, scaled(2, barWidth)), space: "around",
      },
    } as const,
  }));
  return {
    drawings: () => {
      const thick = quantity<Dimension>("tineDiameter");
      const form = TIMBER_DRESS.tine<Dimension>({ size: { x: thick, y: top, z: thick } });
      return rows.map(({ id }) => ({ part: id, form }));
    },
    // The tines go through the bars.
    fits: [
      { parts: ["frame-bar", ...rows.map(({ id }) => id)], depth: scaled(0.5, quantity<Dimension>("tineDiameter")) },
    ],
    hitch: HEIGHT,
    connections,
    parts: [
      ...parts,
      ...declareBars<Dimension>(
        rows.map(({ id, spread }) => ({
          id,
          radius: scaled<Dimension>(0.5, quantity<Dimension>("tineDiameter")),
          from: { part: null, spread, offset: { y: top } },
          to: { part: null, spread },
          ...IRON,
        })),
      ),
    ],
    repeats: [
      {
        parts: ["frame-bar", ...rows.map(({ id }) => id)],
        course: {
          type: "line", along: "x", align: "center", length: WIDTH, space: "around",
        },
        count: tines.bars,
      },
    ],
  };
}

/** A felled trunk as a round bar. */
function declareLog(): IForm {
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
        ...WOOD,
      },
    ]),
  };
}

/** A bed on two supports over the runners. */
function declareSledge(): IForm {
  const runnerWidth = quantity<Dimension>("runnerWidth");
  const runnerHeight = quantity<Dimension>("runnerHeight");
  const bed = quantity<Dimension>("bedThickness");
  // The supports fill what the runners and the bed leave of the height.
  const support = difference(HEIGHT, sum(runnerHeight, bed));
  return {
    hitch: HEIGHT,
    ...declareBoxes<Dimension>([
      {
        id: "bed",
        size: [WIDTH, bed, BED_LENGTH],
        on: { part: null, offset: { y: HEIGHT } },
        by: { y: "max" },
        ...WOOD,
      },
      ...SIDES.map(({ side, sign, edge }) => ({
        id: `support-${side}`,
        size: [runnerWidth, support, BED_LENGTH] as const,
        on: {
          part: null,
          offset: { x: scaled<Dimension>(sign / 2, WIDTH), y: runnerHeight },
        },
        by: { x: edge, y: "min" as const },
        ...WOOD,
      })),
      ...SIDES.map(({ side, sign, edge }) => ({
        id: `runner-${side}`,
        size: [runnerWidth, runnerHeight, LENGTH] as const,
        on: { part: null, offset: { x: scaled<Dimension>(sign / 2, WIDTH) } },
        by: { x: edge, y: "min" as const },
        ...WOOD,
      })),
    ]),
    sites: [
      {
        id: "inside",
        at: { part: "bed", align: { y: "max" } },
        width: WIDTH,
        depth: BED_LENGTH,
      },
    ],
  };
}
