import type {
  AutoMovieModelMaterial,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeDrinkware } from "../../models/props/container/AutoMovieArchetypeDrinkware";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { DRINKWARE_COLORS } from "./DRINKWARE_COLORS";
import { DRINKWARE_NAMES } from "./DRINKWARE_NAMES";
import type { IDrinkwareStation } from "./IDrinkwareStation";
import { cutDrinkwareOutline } from "./cutDrinkwareOutline";
import { outlineDrinkware } from "./outlineDrinkware";

type Dimension = AutoMovieArchetypeDrinkware.Dimension;
type Kind = AutoMovieArchetypeDrinkware.Kind;
type Declaration = IAutoMovieModelDeclaration<
  AutoMovieArchetypeDrinkware.Affordance,
  Dimension
>;
type Length = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type IFittings = Pick<Declaration, "parts"> &
  Required<Pick<Declaration, "connections" | "sites" | "relations">>;

const dim = quantity<Dimension>;

/** Flat sides of every round wall. */
const SIDES: number = 32;

const NOTHING: IFittings = {
  parts: [],
  connections: [],
  sites: [],
  relations: [],
};

/** A grip round an upright cylinder, taken from its `-X` side. */
const ROUND = {
  out: { x: -1, y: 0, z: 0 },
  along: { x: 0, y: 1, z: 0 },
} as const;

const MATERIALS: Readonly<Record<Kind, AutoMovieModelMaterial>> = {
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

/** What stands in each vessel, picture only: coffee, tea, water, wine or beer. */
const DRINKS: Readonly<Record<Kind, string>> = {
  mug: "#4a2c1a",
  cup: "#a8642b",
  glass: "#d5e8ef",
  wineGlass: "#5c1229",
  beerBottle: "#d79a2e",
  waterBottle: "#d5e8ef",
  wineBottle: "#5c1229",
};

/** How much a wall hides what stands behind it, picture only. */
const OPACITIES: Readonly<Record<Kind, number>> = {
  mug: 1,
  cup: 1,
  glass: 0.4,
  wineGlass: 0.4,
  beerBottle: 0.75,
  waterBottle: 0.45,
  wineBottle: 0.8,
};

/**
 * A hollow wall on a separate floor, open at its top, with the loop, the stem or
 * the neck of its kind and what stands in it.
 *
 * @param level Where the drink's surface stands as a share of the height inside
 *   the body, or `null` in an empty vessel.
 * @todo No engine function lets a liquid flow: find its level from its volume,
 *   keep it level in a tilted vessel and pour it out of the rim. Until then the
 *   drink is a still body whose level the author states.
 */
export function declareDrinkware(
  params: AutoMovieArchetypeDrinkware.IParams,
  draw: IAutoMovieModelDraw<Dimension>,
  belly: number,
  level: number | null,
): Declaration {
  const { kind, fracture } = params;
  const bottle: boolean =
    kind === "beerBottle" || kind === "waterBottle" || kind === "wineBottle";
  const stemmed: boolean = kind === "wineGlass";
  const handled: boolean = kind === "mug" || kind === "cup";
  const coat = { color: DRINKWARE_COLORS[kind], opacity: OPACITIES[kind] };
  const wall = dim("wall");
  const radius = scaled(0.5, dim("diameter"));
  const floor = bottle ? radius : scaled(0.5, dim("floorDiameter"));
  const end: Length =
    kind === "cup"
      ? radius
      : scaled(0.5, dim(bottle ? "neckDiameter" : "rimDiameter"));
  const rise: Length =
    bottle || stemmed
      ? difference(dim("height"), dim(bottle ? "neckHeight" : "stemLength"))
      : dim("height");
  /** The height inside the body, from its floor to its rim or its neck. */
  const body = difference(rise, wall);
  const outerAt = (station: IDrinkwareStation): Length =>
    sum(
      sum(scaled(station.floor, floor), scaled(station.widest, radius)),
      scaled(station.end, end),
    );
  const outline = outlineDrinkware(kind, belly);
  const drink = level === null ? [] : cutDrinkwareOutline(outline, level);
  const charge = {
    operator: "*",
    left: dim("fullContents"),
    right: dim("fill"),
  } as const;
  const fittings: IFittings = bottle
    ? declareNeck(coat, end, wall)
    : stemmed
      ? declareStem(coat, wall)
      : handled
        ? declareHandle(coat, radius, wall)
        : NOTHING;
  return {
    type: "model",
    id: params.id ?? "drinkware",
    location: params.location,
    name: DRINKWARE_NAMES[kind],
    draw,
    parts: [
      {
        id: "bottom",
        ...coat,
        shape: { type: "cylinder", radius: floor, height: wall },
      },
      {
        id: "body",
        ...coat,
        shape: {
          type: "tube",
          segments: SIDES,
          stations: outline.map((station) => ({
            y: scaled(station.at, body),
            outer: outerAt(station),
            inner: difference(outerAt(station), wall),
          })),
        },
      },
      ...(level === null
        ? []
        : [
            {
              id: "drink",
              color: DRINKS[kind],
              mass: charge,
              shape: {
                type: "tube" as const,
                segments: SIDES,
                stations: drink.map((station) => ({
                  y: scaled(station.at, body),
                  outer: difference(outerAt(station), wall),
                })),
              },
            },
          ]),
      ...fittings.parts,
    ],
    connections: [
      {
        parent: stemmed ? { part: "stem", align: { y: "max" } } : { part: null },
        child: { part: "bottom", align: { y: "min" } },
      },
      {
        parent: { part: "bottom", align: { y: "max" } },
        child: { part: "body", align: { y: "min" } },
      },
      ...(level === null
        ? []
        : [
            {
              parent: { part: "bottom", align: { y: "max" as const } },
              child: { part: "drink", align: { y: "min" as const } },
            },
          ]),
      ...fittings.connections,
    ],
    relations: fittings.relations,
    sites: touching([
      {
        id: "body",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "body",
          align: { y: "min" },
          // A bottle is held where it stands upright, below its shoulder.
          offset: { y: scaled(bottle ? belly / 2 : 0.5, body) },
          facing: ROUND,
        },
        grip: "power",
        aperture: dim("diameter"),
        length: bottle ? scaled(belly, body) : body,
      },
      ...fittings.sites,
      {
        id: "lip",
        kind: "ledge",
        direction: "along",
        at: {
          part: bottle ? "neck" : "body",
          align: { y: "max" },
          offset: { z: end },
        },
      },
    ]),
    ...(fracture === undefined
      ? {}
      : {
          fragments: [
            { id: "shards", parts: ["body", "bottom"], sites: ["body"] },
          ],
        }),
    physics: {
      mass: level === null ? dim("mass") : sum(dim("mass"), charge),
      material: MATERIALS[kind],
      acoustic: SOUNDS[kind],
      ...(fracture === undefined ? {} : { outcome: { fracture } }),
    },
  };
}

interface ICoat {
  color: string;
  opacity: number;
}

/**
 * A clear loop between two mounts, level with the middle of the vessel. Each
 * mount starts in the wall at its own height, wherever the wall is there.
 */
function declareHandle(coat: ICoat, radius: Length, wall: Length): IFittings {
  const bar = scaled(0.5, dim("handleDiameter"));
  const half = scaled(0.5, dim("height"));
  const out = sum(sum(radius, dim("handleOpening")), bar);
  const lift = scaled(0.5, sum(dim("handleLoop"), dim("handleDiameter")));
  const low = difference(half, lift);
  const high = sum(half, lift);
  const at = (y: Length) => ({ part: null, offset: { x: out, y } }) as const;
  return {
    parts: [
      {
        id: "handle",
        ...coat,
        shape: {
          type: "strut",
          radius: bar,
          round: true,
          from: at(low),
          to: at(high),
        },
      },
      ...(
        [
          ["handle-low", low],
          ["handle-high", high],
        ] as const
      ).map(([id, y]) => ({
        id,
        ...coat,
        shape: {
          type: "strut" as const,
          radius: bar,
          from: {
            part: "body",
            cast: {
              // The body stands on a floor as thick as its wall.
              from: { part: "body", offset: { y: difference(y, wall) } },
              toward: { x: 1, y: 0, z: 0 },
              stop: "exit" as const,
            },
            axes: "model" as const,
            offset: { x: scaled(-0.5, wall) },
          },
          to: at(y),
        },
      })),
    ],
    connections: [],
    // The loop of a low vessel may not reach the table.
    relations: [{ type: "above", things: ["handle", "handle-low"] }],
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
        aperture: dim("handleDiameter"),
        length: dim("handleLoop"),
      },
    ],
  };
}

/** A wine glass's foot and the stem pinched between it and the bowl. */
function declareStem(coat: ICoat, wall: Length): IFittings {
  const stem = difference(dim("stemLength"), wall);
  return {
    parts: [
      {
        id: "foot",
        ...coat,
        shape: {
          type: "cylinder",
          radius: scaled(0.5, dim("baseDiameter")),
          height: wall,
        },
      },
      {
        id: "stem",
        ...coat,
        shape: {
          type: "cylinder",
          radius: scaled(0.5, dim("stemDiameter")),
          height: stem,
        },
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "foot", align: { y: "min" } } },
      {
        parent: { part: "foot", align: { y: "max" } },
        child: { part: "stem", align: { y: "min" } },
      },
    ],
    relations: [],
    sites: [
      {
        id: "stem",
        kind: "handle",
        symmetry: "round",
        at: { part: "stem", facing: ROUND },
        grip: "precision",
        aperture: dim("stemDiameter"),
        length: stem,
      },
    ],
  };
}

/** A bottle's neck and its mouth. */
function declareNeck(coat: ICoat, outer: Length, wall: Length): IFittings {
  const neck = dim("neckHeight");
  const inner = difference(outer, wall);
  return {
    parts: [
      {
        id: "neck",
        ...coat,
        shape: {
          type: "tube",
          segments: SIDES,
          stations: [
            { y: 0, outer, inner },
            { y: neck, outer, inner },
          ],
        },
      },
    ],
    connections: [
      {
        parent: { part: "body", align: { y: "max" } },
        child: { part: "neck", align: { y: "min" } },
      },
    ],
    relations: [],
    sites: [
      {
        id: "neck",
        kind: "handle",
        symmetry: "round",
        at: { part: "neck", align: { y: "center" }, facing: ROUND },
        grip: "power",
        aperture: dim("neckDiameter"),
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
