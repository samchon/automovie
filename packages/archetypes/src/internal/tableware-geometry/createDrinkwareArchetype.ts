import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  AutoMovieModelMaterial,
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelOption,
  IAutoMovieModelSite,
} from "@automovie/interface";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeDrinkware } from "../../props/container/AutoMovieArchetypeDrinkware";
import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
import { DRINKWARE_BANDS } from "./DRINKWARE_BANDS";
import { DRINKWARE_BREAKING } from "./DRINKWARE_BREAKING";
import { DRINKWARE_CAPACITY } from "./DRINKWARE_CAPACITY";
import { DRINKWARE_COLORS } from "./DRINKWARE_COLORS";
import { DRINKWARE_MODELS } from "./DRINKWARE_MODELS";
import { DRINKWARE_NAMES } from "./DRINKWARE_NAMES";
import { DRINKWARE_UNITS } from "./DRINKWARE_UNITS";

interface IChoices {
  kind: AutoMovieArchetypeDrinkware.Kind;
  model?: AutoMovieArchetypeDrinkware.Model;
}

/** What a vessel has besides its body, and the part the body stands on. */
interface IFittings {
  parts: readonly IAutoMovieModelElement[];
  connections: readonly IAutoMovieModelConnection[];
  sites: readonly IAutoMovieModelSite<AutoMovieArchetypeDrinkware.Affordance>[];
}

const NOTHING: IFittings = { parts: [], connections: [], sites: [] };

/** A wine glass's foot thickness, metres. */
const FOOT: number = 0.004;

/** A bottle's neck as a share of its height. */
const NECK: number = 0.3;

/** A grip round an upright cylinder, taken from its `-X` side. */
const ROUND = {
  out: { x: -1, y: 0, z: 0 },
  along: { x: 0, y: 1, z: 0 },
};
const MATERIALS: Readonly<
  Record<AutoMovieArchetypeDrinkware.Kind, AutoMovieModelMaterial>
> = {
  mug: "ceramic",
  cup: "ceramic",
  glass: "glass",
  wineGlass: "glass",
  beerBottle: "glass",
  waterBottle: "plastic",
  wineBottle: "glass",
};
const SOUNDS = {
  mug: "stone",
  cup: "stone",
  glass: "glass",
  wineGlass: "glass",
  beerBottle: "glass",
  waterBottle: "plastic",
  wineBottle: "glass",
} as const;

/** A mug, cup, glass or bottle, empty or filled. */
export function createDrinkwareArchetype(
  params: AutoMovieArchetypeDrinkware.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeDrinkware.Affordance,
  AutoMovieArchetypeDrinkware.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawDrinkware(params, seed),
  );
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareDrinkware(dimensions.value, params.id),
  );
}

function drawDrinkware(
  params: AutoMovieArchetypeDrinkware.IParams,
  seed: number | undefined,
): IAutoMovieModelDraw<AutoMovieArchetypeDrinkware.Dimension, IChoices> {
  const option = (
    kind: AutoMovieArchetypeDrinkware.Kind,
  ): IAutoMovieModelOption<AutoMovieArchetypeDrinkware.Dimension> => ({
    bands: DRINKWARE_BANDS[kind],
    choices: {
      model: {
        value: params.model,
        options: Object.fromEntries(
          Object.entries<AutoMovieArchetypeDrinkware.Figures>(
            DRINKWARE_MODELS[kind] ?? {},
          ).map(
            ([model, figures]) => [model, { figures }],
          ),
        ),
      },
    },
  });
  return {
    family: "drinkware",
    units: DRINKWARE_UNITS,
    seed,
    fixed: { ...params, fill: params.fill ?? 0 },
    choices: {
      kind: {
        value: params.kind,
        options: {
          mug: option("mug"),
          cup: option("cup"),
          glass: option("glass"),
          wineGlass: option("wineGlass"),
          beerBottle: option("beerBottle"),
          waterBottle: option("waterBottle"),
          wineBottle: option("wineBottle"),
        },
      },
    },
  };
}

function declareDrinkware(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeDrinkware.Dimension,
    IChoices
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeDrinkware.Affordance,
  AutoMovieArchetypeDrinkware.Dimension
> {
  const { kind } = dimensions.choices;
  const d = dimensions.values as Readonly<
    Record<AutoMovieArchetypeDrinkware.Dimension, number>
  >;
  const color: string = DRINKWARE_COLORS[kind];
  const bottle: boolean =
    kind === "beerBottle" || kind === "waterBottle" || kind === "wineBottle";
  const stemmed: boolean = kind === "wineGlass";
  const rise: number = sumArchetypeTerms([bottle ? 1 - NECK : 1, d.height]);
  const body: number = stemmed
    ? sumArchetypeTerms([1, rise], [-1, d.stemLength])
    : rise;
  const fittings: IFittings = bottle
    ? declareNeck(d, color)
    : stemmed
      ? declareStem(d, color)
      : kind === "glass"
        ? NOTHING
        : declareHandle(d, color);
  const breaking: number | undefined =
    kind === "beerBottle" ? DRINKWARE_BREAKING[d.fill] : undefined;
  return {
    id,
    name: DRINKWARE_NAMES[kind],
    dimensions,
    parts: [
      {
        id: "body",
        shape: {
          type: "cylinder",
          radius: sumArchetypeTerms([0.5, d.diameter]),
          height: body,
        },
        color,
      },
      ...fittings.parts,
    ],
    connections: [
      {
        parent: stemmed
          ? { part: "stem", align: { y: "max" } }
          : { part: null },
        child: { part: "body", align: { y: "min" } },
      },
      ...fittings.connections,
    ],
    sites: [
      {
        id: "body",
        kind: "handle",
        symmetry: "round",
        at: { part: "body", facing: ROUND },
        grip: "power",
        aperture: d.diameter,
        length: body,
      },
      ...fittings.sites,
      {
        id: "lip",
        kind: "ledge",
        direction: "along",
        at: {
          part: null,
          offset: {
            y: d.height,
            z: sumArchetypeTerms([
              0.5,
              bottle ? d.neckDiameter : d.diameter,
            ]),
          },
        },
      },
    ],
    // A struck beer bottle's body leaves as shards and its neck stays in the hand.
    ...(breaking === undefined
      ? {}
      : { fragments: [{ id: "shards", parts: ["body"], sites: ["body"] }] }),
    physics: {
      // One kilogram a litre.
      mass: sumArchetypeTerms(
        [1, d.mass],
        [DRINKWARE_CAPACITY[kind], d.fill],
      ),
      material: d.fill > 0 ? "composite" : MATERIALS[kind],
      acoustic: SOUNDS[kind],
      ...(breaking === undefined ? {} : { outcome: { fracture: breaking } }),
    },
  };
}

/**
 * A mug's or a cup's upright bar on two stubs whose inner faces bound the loop.
 * It is centred on the body, or its lower stub rests at the base when the loop
 * is too tall for that.
 */
function declareHandle(
  d: Readonly<Record<AutoMovieArchetypeDrinkware.Dimension, number>>,
  color: string,
): IFittings {
  const bar: number = sumArchetypeTerms([0.5, d.handleDiameter]);
  const out: number = sumArchetypeTerms([1, d.handleOpening], [1, bar]);
  const centred: number = sumArchetypeTerms(
    [0.5, d.height],
    [-0.5, d.handleLoop],
    [-1, bar],
  );
  // The greater of the centred stub and one bar above the base.
  const short: number = sumArchetypeTerms([1, bar], [-1, centred]);
  const low: number = AutoMovieCoreModelCompiler.derive(
    {
      terms: [
        { factor: 1, powers: { centred: 1 } },
        { factor: -1, powers: { centred: 1 }, above: { short: 0 } },
        { factor: 1, powers: { bar: 1 }, above: { short: 0 } },
      ],
    },
    { centred, bar, short },
  );
  const high: number = sumArchetypeTerms(
    [1, low],
    [1, d.handleLoop],
    [2, bar],
  );
  const wall = { part: "body", align: { x: "max", y: "min" } } as const;
  return {
    parts: [
      {
        id: "handle",
        shape: {
          type: "strut",
          radius: bar,
          round: true,
          from: { ...wall, offset: { x: out, y: low } },
          to: { ...wall, offset: { x: out, y: high } },
        },
        color,
      },
      {
        id: "handle-low",
        shape: {
          type: "strut",
          radius: bar,
          from: { ...wall, offset: { y: low } },
          to: { ...wall, offset: { x: out, y: low } },
        },
        color,
      },
      {
        id: "handle-high",
        shape: {
          type: "strut",
          radius: bar,
          from: { ...wall, offset: { y: high } },
          to: { ...wall, offset: { x: out, y: high } },
        },
        color,
      },
    ],
    connections: [],
    sites: [
      {
        id: "handle",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "handle",
          axes: "model",
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "hook",
        aperture: d.handleDiameter,
        length: d.handleLoop,
      },
    ],
  };
}

/** A wine glass's foot and the stem pinched between it and the bowl. */
function declareStem(
  d: Readonly<Record<AutoMovieArchetypeDrinkware.Dimension, number>>,
  color: string,
): IFittings {
  const stem: number = sumArchetypeTerms([1, d.stemLength], [-FOOT]);
  return {
    parts: [
      {
        id: "foot",
        shape: {
          type: "cylinder",
          radius: sumArchetypeTerms([0.5, d.baseDiameter]),
          height: FOOT,
        },
        color,
      },
      {
        id: "stem",
        shape: {
          type: "cylinder",
          radius: sumArchetypeTerms([0.5, d.stemDiameter]),
          height: stem,
        },
        color,
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "foot", align: { y: "min" } } },
      {
        parent: { part: "foot", align: { y: "max" } },
        child: { part: "stem", align: { y: "min" } },
      },
    ],
    sites: [
      {
        id: "stem",
        kind: "handle",
        symmetry: "round",
        at: { part: "stem", facing: ROUND },
        grip: "precision",
        aperture: d.stemDiameter,
        length: stem,
      },
    ],
  };
}

/** A bottle's neck and its mouth. */
function declareNeck(
  d: Readonly<Record<AutoMovieArchetypeDrinkware.Dimension, number>>,
  color: string,
): IFittings {
  const neck: number = sumArchetypeTerms([NECK, d.height]);
  return {
    parts: [
      {
        id: "neck",
        shape: {
          type: "cylinder",
          radius: sumArchetypeTerms([0.5, d.neckDiameter]),
          height: neck,
        },
        color,
      },
    ],
    connections: [
      {
        parent: { part: "body", align: { y: "max" } },
        child: { part: "neck", align: { y: "min" } },
      },
    ],
    sites: [
      {
        id: "neck",
        kind: "handle",
        symmetry: "round",
        at: { part: "neck", facing: ROUND },
        grip: "power",
        aperture: d.neckDiameter,
        length: neck,
      },
      {
        id: "mouth",
        kind: "socket",
        direction: "along",
        at: { part: "neck", align: { y: "max" } },
      },
    ],
  };
}
