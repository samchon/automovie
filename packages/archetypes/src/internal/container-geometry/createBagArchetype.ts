import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelOption,
  IAutoMovieModelSite,
} from "@automovie/interface";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeBag } from "../../models/props/container/AutoMovieArchetypeBag";
import { BAG_BANDS } from "../handheld-accessories/BAG_BANDS";
import { BAG_HANDLE } from "./BAG_HANDLE";
import { BAG_MODELS } from "./BAG_MODELS";
import { BAG_PULLS } from "./BAG_PULLS";
import { BAG_UNITS } from "./BAG_UNITS";
import { BAG_WALL } from "./BAG_WALL";

interface IChoices {
  kind: AutoMovieArchetypeBag.Kind;
  model?: AutoMovieArchetypeBag.Model;
  pull?: AutoMovieArchetypeBag.Pull;
}

/** What a bag has besides its body. */
type Fittings = Required<
  Pick<
    IAutoMovieModelDeclaration<
      AutoMovieArchetypeBag.Affordance,
      AutoMovieArchetypeBag.Dimension
    >,
    "parts" | "connections" | "joints" | "sites"
  >
>;

const WEBBING: string = "#5a4630";
const SIDES = [
  { id: "left", out: 1 },
  { id: "right", out: -1 },
] as const;
const COLORS: Readonly<Record<AutoMovieArchetypeBag.Kind, string>> = {
  tote: "#b08d57",
  backpack: "#b08d57",
  suitcase: "#3d4a5c",
  briefcase: "#3d4a5c",
  toolbox: "#c8a020",
  handbag: "#b08d57",
  duffel: "#b08d57",
};

/** A retracted pull bar above a suitcase's top, and in from its back, metres. */
const PULL_RISE: number = 0.02;
const PULL_INSET: number = 0.03;

const law = (
  terms: Parameters<typeof AutoMovieCoreModelCompiler.derive>[0]["terms"],
  values: Parameters<typeof AutoMovieCoreModelCompiler.derive>[1],
): number => AutoMovieCoreModelCompiler.derive({ terms }, values);

/** A value scaled by a constant. */
const scaled = (value: number, factor: number): number =>
  law([{ factor, powers: { value: 1 } }], { value });

/** The sum of a value and another, the other scaled. */
const summed = (value: number, other: number, factor: number = 1): number =>
  law(
    [
      { factor: 1, powers: { value: 1 } },
      { factor, powers: { other: 1 } },
    ],
    { value, other },
  );

/** A bag, case or toolbox with the handles and straps it is carried by. */
export function createBagArchetype(
  params: AutoMovieArchetypeBag.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeBag.Affordance,
  AutoMovieArchetypeBag.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(drawBag(params, seed));
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(declareBag(dimensions.value, params.id));
}

function drawBag(
  params: AutoMovieArchetypeBag.IParams,
  seed: number | undefined,
): IAutoMovieModelDraw<AutoMovieArchetypeBag.Dimension, IChoices> {
  const option = (
    kind: AutoMovieArchetypeBag.Kind,
  ): IAutoMovieModelOption<AutoMovieArchetypeBag.Dimension> => ({
    bands: BAG_BANDS[kind],
    choices: {
      model: {
        value: params.model,
        options: Object.fromEntries(
          Object.entries(BAG_MODELS[kind] ?? {}).map(([model, figures]) => [
            model,
            { figures },
          ]),
        ),
      },
      pull: {
        value: params.pull,
        options: Object.fromEntries(
          Object.entries(BAG_PULLS[kind] ?? {}).map(([pull, figures]) => [
            pull,
            { figures },
          ]),
        ),
      },
    },
  });
  return {
    family: "bag",
    units: BAG_UNITS,
    seed,
    fixed: { ...params, load: params.load ?? 0 },
    choices: {
      kind: {
        value: params.kind,
        options: {
          tote: option("tote"),
          backpack: option("backpack"),
          suitcase: option("suitcase"),
          briefcase: option("briefcase"),
          toolbox: option("toolbox"),
          handbag: option("handbag"),
          duffel: option("duffel"),
        },
      },
    },
  };
}

function declareBag(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeBag.Dimension,
    IChoices
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBag.Affordance,
  AutoMovieArchetypeBag.Dimension
> {
  const { kind } = dimensions.choices;
  const d = dimensions.values as Readonly<
    Record<AutoMovieArchetypeBag.Dimension, number>
  >;
  const fittings: Fittings = declareFittings(kind, d);
  return {
    id,
    name: kind,
    dimensions,
    parts: [
      {
        id: "body",
        shape: {
          type: "box",
          width: d.width,
          height: kind === "tote" ? BAG_WALL : d.height,
          depth: d.depth,
        },
        color: COLORS[kind],
      },
      ...fittings.parts,
    ],
    connections: [
      { parent: { part: null }, child: { part: "body", align: { y: "min" } } },
      ...fittings.connections,
    ],
    joints: fittings.joints,
    sites: fittings.sites,
    physics: {
      mass: summed(d.mass, d.load),
      material: "composite",
      acoustic:
        kind === "toolbox" ? "metal" : kind === "suitcase" ? "plastic" : "soft",
    },
  };
}

function declareFittings(
  kind: AutoMovieArchetypeBag.Kind,
  d: Readonly<Record<AutoMovieArchetypeBag.Dimension, number>>,
): Fittings {
  const bar: number = scaled(d.handleDiameter, 0.5);
  const grip: Fittings = declareCarry(
    "handle",
    d.height,
    summed(BAG_HANDLE.clearance, bar),
    BAG_HANDLE.length,
    bar,
  );
  switch (kind) {
    case "tote":
      return join(
        declareToteWalls(d),
        declareCarry(
          "handle",
          d.height,
          d.handleDrop,
          scaled(d.width, 0.4),
          bar,
        ),
        declareCarry(
          "strap",
          d.height,
          d.strapDrop,
          scaled(d.width, 0.3),
          bar,
        ),
      );
    case "backpack":
      return join(
        declareCarry("handle", d.height, 0.03, 0.08, bar),
        declareShoulderStraps(d, bar),
      );
    case "handbag":
      return declareCarry(
        "handle",
        d.height,
        summed(d.handleDrop, bar, -1),
        BAG_HANDLE.length,
        bar,
      );
    case "suitcase":
      return join(grip, declarePull(d, bar));
    case "briefcase":
    case "duffel":
    case "toolbox":
    default:
      return grip;
  }
}

function join(...fittings: readonly Fittings[]): Fittings {
  return {
    parts: fittings.flatMap((each) => each.parts),
    connections: fittings.flatMap((each) => each.connections),
    joints: fittings.flatMap((each) => each.joints),
    sites: fittings.flatMap((each) => each.sites),
  };
}

/** A bar across the top, `rise` above it, on a riser at each end. */
function declareCarry(
  id: "handle" | "strap",
  height: number,
  rise: number,
  span: number,
  radius: number,
): Fittings {
  const top: number = summed(height, rise);
  const half: number = scaled(span, 0.5);
  return {
    parts: [
      {
        id,
        shape: {
          type: "strut",
          radius,
          from: { part: null, offset: { x: scaled(half, -1), y: top } },
          to: { part: null, offset: { x: half, y: top } },
        },
        color: WEBBING,
      },
      ...SIDES.map(
        (side): IAutoMovieModelElement => ({
          id: `${id}-riser-${side.id}`,
          shape: {
            type: "strut",
            radius: scaled(radius, 0.5),
            from: {
              part: null,
              offset: { x: scaled(half, side.out), y: height },
            },
            to: {
              part: null,
              offset: { x: scaled(half, side.out), y: top },
            },
          },
          color: WEBBING,
        }),
      ),
    ],
    connections: [],
    joints: [],
    sites: [
      {
        id,
        kind: "handle",
        symmetry: "round",
        at: {
          part: id,
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: id === "strap" ? "hook" : "power",
        aperture: scaled(radius, 2),
        length: span,
      },
    ],
  };
}

/** An open tote's four walls on its bottom, its opening and its inside. */
function declareToteWalls(
  d: Readonly<Record<AutoMovieArchetypeBag.Dimension, number>>,
): Fittings {
  const walls = [
    { id: "wall-front", edge: { z: "max" } },
    { id: "wall-back", edge: { z: "min" } },
    { id: "wall-left", edge: { x: "max" } },
    { id: "wall-right", edge: { x: "min" } },
  ] as const;
  const tall: number = summed(d.height, BAG_WALL, -1);
  const span: number = summed(d.width, BAG_WALL, -2);
  const reach: number = summed(d.depth, BAG_WALL, -2);
  return {
    parts: walls.map(
      (wall): IAutoMovieModelElement => ({
        id: wall.id,
        shape: {
          type: "box",
          width: "z" in wall.edge ? d.width : BAG_WALL,
          height: tall,
          depth: "z" in wall.edge ? BAG_WALL : reach,
        },
        color: COLORS.tote,
      }),
    ),
    connections: walls.map(
      (wall): IAutoMovieModelConnection => ({
        parent: { part: "body", align: { ...wall.edge, y: "max" } },
        child: { part: wall.id, align: { ...wall.edge, y: "min" } },
      }),
    ),
    joints: [],
    sites: [
      {
        id: "opening",
        kind: "aperture",
        at: {
          part: null,
          offset: { y: d.height },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: span,
        height: reach,
      },
      {
        id: "inside",
        kind: "surface",
        at: { part: "body", align: { y: "max" } },
        width: span,
        depth: reach,
      },
    ],
  };
}

/**
 * A backpack's two straps up its back. The wearer faces `-Z`, so the wearer's
 * left is `-X`.
 */
function declareShoulderStraps(
  d: Readonly<Record<AutoMovieArchetypeBag.Dimension, number>>,
  radius: number,
): Fittings {
  const straps = [
    { id: "strap-left", site: "leftStrap", x: scaled(d.width, -0.25) },
    { id: "strap-right", site: "rightStrap", x: scaled(d.width, 0.25) },
  ] as const;
  const low: number = scaled(d.height, 0.15);
  const high: number = scaled(d.height, 0.95);
  const behind: number = scaled(radius, -1);
  return {
    parts: straps.map((strap): IAutoMovieModelElement => {
      const back = {
        part: "body",
        align: { y: "min", z: "min" },
      } as const;
      return {
        id: strap.id,
        shape: {
          type: "strut",
          radius,
          from: {
            ...back,
            offset: { x: strap.x, y: low, z: behind },
          },
          to: {
            ...back,
            offset: { x: strap.x, y: high, z: behind },
          },
        },
        color: WEBBING,
      };
    }),
    connections: [],
    joints: [],
    sites: straps.map(
      (strap): IAutoMovieModelSite<AutoMovieArchetypeBag.Affordance> => ({
        id: strap.site,
        kind: "handle",
        symmetry: "none",
        at: {
          part: strap.id,
          axes: "model",
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "hook",
        aperture: scaled(radius, 2),
        length: scaled(d.height, 0.8),
      }),
    ),
  };
}

/** A suitcase's pull bar on two posts that slide up out of its back. */
function declarePull(
  d: Readonly<Record<AutoMovieArchetypeBag.Dimension, number>>,
  radius: number,
): Fittings {
  const back = { part: "body", align: { y: "max", z: "min" } } as const;
  const travel: number = summed(
    d.pullHeight,
    summed(d.height, PULL_RISE),
    -1,
  );
  const offset = { y: PULL_RISE, z: PULL_INSET };
  const half: number = scaled(d.width, 0.2);
  const foot: number = summed(PULL_RISE, travel, -1);
  return {
    parts: [
      {
        id: "pull",
        shape: {
          type: "strut",
          radius,
          from: { ...back, offset: { ...offset, x: scaled(half, -1) } },
          to: { ...back, offset: { ...offset, x: half } },
        },
        color: "#22262b",
      },
      ...SIDES.map(
        (side): IAutoMovieModelElement => ({
          id: `pull-post-${side.id}`,
          shape: {
            type: "strut",
            radius: 0.008,
            from: {
              ...back,
              offset: {
                x: scaled(half, side.out),
                y: foot,
                z: PULL_INSET,
              },
            },
            to: {
              ...back,
              offset: { ...offset, x: scaled(half, side.out) },
            },
          },
          color: "#8a8d91",
        }),
      ),
    ],
    connections: [],
    joints: [
      {
        id: "telescope",
        kind: "slider",
        at: {
          ...back,
          offset,
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        travel,
        carries: ["pull", "pull-post-left", "pull-post-right"],
      },
    ],
    sites: [
      {
        id: "pull",
        kind: "bar",
        symmetry: "none",
        at: {
          part: "pull",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "power",
        aperture: scaled(radius, 2),
        length: scaled(d.width, 0.4),
      },
    ],
  };
}
