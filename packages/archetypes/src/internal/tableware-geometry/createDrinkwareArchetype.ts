import type {
  AutoMovieModelMaterial,
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeDrinkware } from "../../models/props/container/AutoMovieArchetypeDrinkware";
import { DRINKWARE_BANDS } from "./DRINKWARE_BANDS";
import { DRINKWARE_COLORS } from "./DRINKWARE_COLORS";
import { DRINKWARE_MODELS } from "./DRINKWARE_MODELS";
import { DRINKWARE_NAMES } from "./DRINKWARE_NAMES";
import { DRINKWARE_UNITS } from "./DRINKWARE_UNITS";

type Dimension = AutoMovieArchetypeDrinkware.Dimension;
type Declaration = IAutoMovieModelDeclaration<AutoMovieArchetypeDrinkware.Affordance, Dimension>;
type Length = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type IFittings = Pick<Declaration, "parts"> & Required<Pick<Declaration, "connections" | "sites">>;

const LENGTH = {
  unit: "m", minimum: 0, maximum: null, open: "minimum", required: true,
  source: "Positive vessel dimensions in metres.",
} as const;
const MASS = { ...LENGTH, unit: "kg", source: "Positive measured mass in kilograms." } as const;
const NOTHING: IFittings = { parts: [], connections: [], sites: [] };

/** A wine glass's foot thickness, metres. */
const FOOT: number = 0.004;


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
    fixed: { ...params, fill:/** A vessel with an open rim and a separate bottom. */
export function createDrinkwareArchetype(
  params: AutoMovieArchetypeDrinkware.IParams,
  seed?: number,
): Declaration {
  const { kind, model, location, id, fracture, fill = 0, ...fixed } = params;
  const color = DRINKWARE_COLORS[kind];
  const bottle = kind === "beerBottle" || kind === "waterBottle" || kind === "wineBottle";
  const stemmed = kind === "wineGlass";
  const handled = kind === "mug" || kind === "cup";
  const stock = kind === "beerBottle" && model !== "specimen";
  const limits: Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>> = {
    wall: LENGTH,
    ...(kind === "cup" || stock ? {} : { mass: MASS }),
    ...(kind === "glass" || kind === "waterBottle" || kind === "wineBottle" || model === "specimen"
      ? { height: LENGTH, diameter: LENGTH } : {}),
    ...(bottle ? { neckHeight: { ...LENGTH, maximum: "height", open: "both" } } : {}),
    ...(bottle && kind !== "beerBottle" ? { neckDiameter: LENGTH } : {}),
    ...(handled ? { handleDiameter: LENGTH, handleOpening: LENGTH, handleLoop: LENGTH } : {}),
    ...(fill === 0 && fixed.fullContents === undefined ? {} : { fullContents: MASS }),
  };
  const height = { dimension: "height" } as const;
  const radius = { operator: "*", left: 0.5, right: { dimension: "diameter" } } as const;
  const neckRadius = { operator: "*", left: 0.5, right: { dimension: "neckDiameter" } } as const;
  const wall = { dimension: "wall" } as const;
  const inner = { operator: "-", left: radius, right: wall } as const;
  const rise: Length = bottle || stemmed
    ? { operator: "-", left: height, right: { dimension: bottle ? "neckHeight" : "stemLength" } }
    : height;
  const body: Length = { operator: "-", left: rise, right: wall };
  const shoulder: Length = { operator: "-", left: body, right: wall };
  const fittings = bottle ? declareNeck(color, neckRadius, wall)
    : stemmed ? declareStem(color)
    : handled ? declareHandle(color) : NOTHING;
  const catalogue = DRINKWARE_MODELS.beerBottle!;
  return {
    type: "model",
    id: id ?? "drinkware",
    location,
    name: DRINKWARE_NAMES[kind],
    draw: {
      family: "drinkware",
      units: DRINKWARE_UNITS,
      seed,
      fixed: { ...fixed, fill },
      bands: DRINKWARE_BANDS[kind],
      limits,
      ...(stock ? { choices: { model: { value: model, options: {
        oi30416: { figures: catalogue.oi30416 },
        oi30242: { figures: catalogue.oi30242 },
        oi30001: { figures: catalogue.oi30001 },
        berlinSE330: { figures: catalogue.berlinSE330 },
      } } } } : {}),
      constraints: [
        ...(handled ? [{
          terms: { handleLoop: 1, handleDiameter: 2, height: -1 },
          maximum: 0, reason: "Both handle mounts must fit on the body.",
        }] : []),
      ],
    },
    parts: [
      { id: "bottom", shape: { type: "cylinder", radius, height: wall }, color },
      {
        id: "body",
        shape: {
          type: "tube", segments: 32,
          stations: [
            { y: 0, outer: radius, inner },
            { y: bottle ? shoulder : body, outer: radius, inner },
            ...(bottle ? [{
              y: body, outer: neckRadius,
              inner: { operator: "-" as const, left: neckRadius, right: wall },
            }] : []),
          ],
        },
        color,
      },
      ...fittings.parts,
    ],
    connections: [
      {
        parent: stemmed ? { part: "stem", align: { y: "max" } } : { part: null },
        child: { part: "bottom", align: { y: "min" } },
      },
      { parent: { part: "bottom", align: { y: "max" } }, child: { part: "body", align: { y: "min" } } },
      ...fittings.connections,
    ],
    sites: [
      {
        id: "body", kind: "handle", symmetry: "round",
        at: { part: "body", align: { y: "center" }, facing: ROUND },
        grip: "power", aperture: { dimension: "diameter" }, length: bottle ? shoulder : body,
      },
      ...fittings.sites,
      {
        id: "lip", kind: "ledge", direction: "along",
        at: { part: bottle ? "neck" : "body", align: { y: "max" }, offset: { z: bottle ? neckRadius : radius } },
      },
    ],
    ...(fracture === undefined ? {} : {
      fragments: [{ id: "shards", parts: ["body", "bottom"], sites: ["body"] }],
    }),
    physics: {
      mass: fill === 0 ? { dimension: "mass" } : {
        operator: "+", left: { dimension: "mass" },
        right: { operator: "*", left: { dimension: "fullContents" }, right: { dimension: "fill" } },
      },
      material: fill > 0 ? "composite" : MATERIALS[kind],
      acoustic: SOUNDS[kind],
      ...(fracture === undefined ? {} : { outcome: { fracture } }),
    },
  };
}

/** A clear loop between two mounts, centred on the outside of the vessel. */
function declareHandle(color: string): IFittings {
  const bar = { operator: "*", left: 0.5, right: { dimension: "handleDiameter" } } as const;
  const out = { operator: "+", left: { dimension: "handleOpening" }, right: bar } as const;
  const half = { operator: "*", left: 0.5, right: { dimension: "height" } } as const;
  const span = { operator: "+", left: { dimension: "handleLoop" }, right: { dimension: "handleDiameter" } } as const;
  const offset = { operator: "*", left: 0.5, right: span } as const;
  const low = { operator: "-", left: half, right: offset } as const;
  const high = { operator: "+", left: half, right: offset } as const;
  const wall = { part: "bottom", align: { x: "max", y: "min" } } as const;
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
        aperture: { dimension: "handleDiameter" },
        length: { dimension: "handleLoop" },
      },
    ],
  };
}

/** A wine glass's foot and the stem pinched between it and the bowl. */
function declareStem(color: string): IFittings {
  const stem = { operator: "-", left: { dimension: "stemLength" }, right: FOOT } as const;
  return {
    parts: [
      {
        id: "foot",
        shape: {
          type: "cylinder",
          radius: { operator: "*", left: 0.5, right: { dimension: "baseDiameter" } },
          height: FOOT,
        },
        color,
      },
      {
        id: "stem",
        shape: {
          type: "cylinder",
          radius: { operator: "*", left: 0.5, right: { dimension: "stemDiameter" } },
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
        aperture: { dimension: "stemDiameter" },
        length: stem,
      },
    ],
  };
}

/** A bottle's neck and its mouth. */
function declareNeck(color: string, outer: Length, wall: Length): IFittings {
  const neck = { dimension: "neckHeight" } as const;
  const inner = { operator: "-", left: outer, right: wall } as const;
  return {
    parts: [
      {
        id: "neck",
        shape: {
          type: "tube",
          segments: 32,
          stations: [{ y: 0, outer, inner }, { y: neck, outer, inner }],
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
        at: { part: "neck", align: { y: "center" }, facing: ROUND },
        grip: "power",
        aperture: { dimension: "neckDiameter" },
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
