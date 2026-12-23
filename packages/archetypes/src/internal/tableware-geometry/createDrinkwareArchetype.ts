import type {
  AutoMovieModelMaterial,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelLimit,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeDrinkware } from "../../models/props/container/AutoMovieArchetypeDrinkware";
import { DRINKWARE_BANDS } from "./DRINKWARE_BANDS";
import { DRINKWARE_COLORS } from "./DRINKWARE_COLORS";
import { DRINKWARE_MODELS } from "./DRINKWARE_MODELS";
import { DRINKWARE_NAMES } from "./DRINKWARE_NAMES";
import { DRINKWARE_UNITS } from "./DRINKWARE_UNITS";

type Dimension = AutoMovieArchetypeDrinkware.Dimension;
type Kind = AutoMovieArchetypeDrinkware.Kind;
type Declaration = IAutoMovieModelDeclaration<AutoMovieArchetypeDrinkware.Affordance, Dimension>;
type Length = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type IFittings = Pick<Declaration, "parts"> & Required<Pick<Declaration, "connections" | "sites">>;

interface IChoices {
  kind: Kind;
  model?: AutoMovieArchetypeDrinkware.IKindModels["beerBottle"];
}

const LENGTH: IAutoMovieModelLimit<Dimension> = {
  unit: "m", minimum: 0, maximum: null, open: "minimum", required: true,
  source: "Positive vessel dimensions in metres.",
};
const WALL_LIMIT: IAutoMovieModelLimit<Dimension> = {
  ...LENGTH, maximum: "height", open: "both",
  source: "Positive vessel wall thickness less than total height.",
};
const MASS: IAutoMovieModelLimit<Dimension> = {
  ...LENGTH, unit: "kg", source: "Positive measured mass in kilograms.",
};
const NOTHING: IFittings = { parts: [], connections: [], sites: [] };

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

/** A vessel with an open rim and a separate bottom. */
export function createDrinkwareArchetype(
  params: AutoMovieArchetypeDrinkware.IParams,
  seed?: number,
): Declaration {
  const { kind, location, id, fracture, fill } = params;
  const empty: boolean = fill === undefined || fill === 0;
  const color = DRINKWARE_COLORS[kind];
  const bottle = kind === "beerBottle" || kind === "waterBottle" || kind === "wineBottle";
  const stemmed = kind === "wineGlass";
  const handled = kind === "mug" || kind === "cup";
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
    : stemmed ? declareStem(color, wall)
    : handled ? declareHandle(color) : NOTHING;
  return {
    type: "model",
    id: id ?? "drinkware",
    location,
    name: DRINKWARE_NAMES[kind],
    draw: drawDrinkware(params, seed),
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
        at: {
          part: "body", align: { y: "center" }, facing: ROUND,
          ...(bottle ? { offset: { y: { operator: "*" as const, left: -0.5, right: wall } } } : {}),
        },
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
      mass: empty ? { dimension: "mass" } : {
        operator: "+", left: { dimension: "mass" },
        right: { operator: "*", left: { dimension: "fullContents" }, right: { dimension: "fill" } },
      },
      material: empty ? MATERIALS[kind] : "composite",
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
function declareStem(color: string, wall: Length): IFittings {
  const stem = { operator: "-", left: { dimension: "stemLength" }, right: wall } as const;
  return {
    parts: [
      {
        id: "foot",
        shape: {
          type: "cylinder",
          radius: { operator: "*", left: 0.5, right: { dimension: "baseDiameter" } },
          height: wall,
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

/** Resolve kind-scoped bands, limits, stock bottle models and fit constraints. */
function drawDrinkware(
  params: AutoMovieArchetypeDrinkware.IParams,
  seed: number | undefined,
): IAutoMovieModelDraw<Dimension, IChoices> {
  const {
    kind,
    model,
    id: _id,
    location: _location,
    fracture: _fracture,
    fill,
    ...fixed
  } = params;
  const catalogue = DRINKWARE_MODELS.beerBottle!;
  const fullContentsLimit: Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>> =
    (fill === undefined || fill === 0) && fixed.fullContents === undefined ? {} : { fullContents: MASS };
  // An empty vessel has no fill to draw.
  const bandsOf = (of: Kind): IAutoMovieModelOption<Dimension>["bands"] => {
    const { fill: share, ...sizes } = DRINKWARE_BANDS[of];
    return fill === undefined ? sizes : { ...sizes, fill: share };
  };
  const neckHeight: IAutoMovieModelLimit<Dimension> = {
    ...LENGTH,
    maximum: "height",
    open: "both",
  };
  const options: Readonly<Record<Kind, IAutoMovieModelOption<Dimension>>> = {
    mug: {
      bands: bandsOf("mug"),
      limits: {
        wall: WALL_LIMIT,
        mass: MASS,
        handleDiameter: LENGTH,
        handleOpening: LENGTH,
        handleLoop: LENGTH,
        ...fullContentsLimit,
      },
    },
    cup: {
      bands: bandsOf("cup"),
      limits: {
        wall: WALL_LIMIT,
        handleDiameter: LENGTH,
        handleOpening: LENGTH,
        handleLoop: LENGTH,
        ...fullContentsLimit,
      },
    },
    glass: {
      bands: bandsOf("glass"),
      limits: {
        wall: WALL_LIMIT,
        mass: MASS,
        height: LENGTH,
        diameter: LENGTH,
        ...fullContentsLimit,
      },
    },
    wineGlass: {
      bands: bandsOf("wineGlass"),
      limits: {
        wall: WALL_LIMIT,
        mass: MASS,
        ...fullContentsLimit,
      },
    },
    beerBottle: {
      bands: bandsOf("beerBottle"),
      limits: {
        wall: WALL_LIMIT,
        neckHeight,
        ...fullContentsLimit,
      },
      choices: {
        model: {
          value: model,
          options: {
            specimen: {
              limits: { height: LENGTH, diameter: LENGTH, mass: MASS },
            },
            oi30416: { figures: catalogue.oi30416 },
            oi30242: { figures: catalogue.oi30242 },
            oi30001: { figures: catalogue.oi30001 },
            berlinSE330: { figures: catalogue.berlinSE330 },
          },
        },
      },
    },
    waterBottle: {
      bands: bandsOf("waterBottle"),
      limits: {
        wall: WALL_LIMIT,
        mass: MASS,
        height: LENGTH,
        diameter: LENGTH,
        neckDiameter: LENGTH,
        neckHeight,
        ...fullContentsLimit,
      },
    },
    wineBottle: {
      bands: bandsOf("wineBottle"),
      limits: {
        wall: WALL_LIMIT,
        mass: MASS,
        height: LENGTH,
        diameter: LENGTH,
        neckDiameter: LENGTH,
        neckHeight,
        ...fullContentsLimit,
      },
    },
  };
  return {
    family: "drinkware",
    units: DRINKWARE_UNITS,
    seed,
    fixed: { ...fixed, fill },
    choices: {
      kind: {
        value: kind,
        options,
      },
    },
    constraints: [
      {
        terms: { wall: 2, diameter: -1 },
        maximum: 0,
        reason: "Vessel walls must fit inside the body diameter.",
      },
      {
        terms: { wall: 2, neckDiameter: -1 },
        maximum: 0,
        reason: "Bottle neck walls must fit inside the neck diameter.",
      },
      {
        terms: { neckHeight: 1, wall: 2, height: -1 },
        maximum: 0,
        reason: "Bottle neck and wall thickness must fit inside the total height.",
      },
      {
        terms: { wall: 1, stemLength: -1 },
        maximum: 0,
        reason: "Wine glass foot thickness must fit inside the stem length.",
      },
      {
        terms: { stemLength: 1, wall: 1, height: -1 },
        maximum: 0,
        reason: "Wine glass stem and bowl floor must fit inside the total height.",
      },
      {
        // @todo The compiler has no check that a mount rests wholly on the
        // part that carries it. Once it has, the loop's two mounts are
        // declared on the body and this sum goes.
        terms: { handleLoop: 1, handleDiameter: 2, height: -1 },
        maximum: 0,
        reason: "Both handle mounts must fit on the body.",
      },
    ],
  };
}
