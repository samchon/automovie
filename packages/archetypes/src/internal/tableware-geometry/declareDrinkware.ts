import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeDrinkware } from "../../models/props/container/AutoMovieArchetypeDrinkware";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { contentsOf } from "../vessel-contents/contentsOf";
import { roundRoom } from "../vessel-contents/roundRoom";
import type { IDrinkwareStation } from "./IDrinkwareStation";
import { cutDrinkwareOutline } from "./cutDrinkwareOutline";
import { outlineDrinkware } from "./outlineDrinkware";

type Dimension = AutoMovieArchetypeDrinkware.Dimension;
type Declaration = IAutoMovieModelDeclaration<
  AutoMovieArchetypeDrinkware.Affordance,
  Dimension
>;
type Length = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type IFittings = Pick<Declaration, "parts"> &
  Required<Pick<Declaration, "connections" | "sites" | "relations">>;

const dim = quantity<Dimension>;

/** A grip round an upright cylinder, taken from its `-X` side. */
const ROUND = {
  out: { x: -1, y: 0, z: 0 },
  along: { x: 0, y: 1, z: 0 },
} as const;

/**
 * A hollow wall on a separate floor, open at its top, with the loop, the stem and
 * the neck its form has and what stands in it.
 *
 * The drink is seen level however its vessel tilts, and the channel `filling` takes
 * from it or adds to it. Its weight stays where the author's level puts it at rest.
 *
 * @param level Where the drink's surface stands as a share of the height inside
 *   the body, or `null` in an empty vessel.
 */
export function declareDrinkware(
  params: AutoMovieArchetypeDrinkware.IParams,
  form: AutoMovieArchetypeDrinkware.IForm,
  draw: IAutoMovieModelDraw<Dimension>,
  belly: number,
  level: number | null,
): Declaration {
  const { fracture } = params;
  const { stem: stemmed, handle: handled } = form;
  const necked: boolean = form.outline === "shoulder";
  const coat = { color: form.color, opacity: form.opacity };
  const wall = dim("wall");
  const radius = scaled(0.5, dim("diameter"));
  const floor = necked ? radius : scaled(0.5, dim("floorDiameter"));
  const end: Length =
    form.outline === "opening"
      ? radius
      : scaled(0.5, dim(necked ? "neckDiameter" : "rimDiameter"));
  /** The body between its stem and its neck. */
  const base: Length = stemmed ? dim("stemLength") : 0;
  const below: Length = necked
    ? difference(dim("height"), dim("neckHeight"))
    : dim("height");
  const rise: Length = stemmed ? difference(below, base) : below;
  /** The height inside the body, from its floor to its rim or its neck. */
  const body = difference(rise, wall);
  const outerAt = (station: IDrinkwareStation): Length =>
    sum(
      sum(scaled(station.floor, floor), scaled(station.widest, radius)),
      scaled(station.end, end),
    );
  const outline = outlineDrinkware(form.outline, belly);
  const inside = (stations: readonly IDrinkwareStation[]) =>
    stations.map((station) => ({
      y: scaled(station.at, body),
      outer: difference(outerAt(station), wall),
    }));
  const drink = level === null ? [] : inside(cutDrinkwareOutline(outline, level));
  /** All that is open to a drink, up to the rim or the mouth. */
  const room = [
    ...inside(outline),
    ...(necked
      ? [{ y: sum(body, dim("neckHeight")), outer: difference(end, wall) }]
      : []),
  ];
  const contents =
    level === null
      ? null
      : contentsOf<Dimension>({
          id: "drinkRoom",
          shape: { type: "tube", stations: room },
          color: form.drinkColor,
          on: { part: "bottom", align: { y: "max" } },
          share: { operator: "/", left: roundRoom(drink), right: roundRoom(room) },
        });
  const charge = {
    operator: "*",
    left: dim("fullContents"),
    right: dim("fill"),
  } as const;
  const fitted: readonly IFittings[] = [
    ...(necked ? [declareNeck(coat, end, wall)] : []),
    ...(stemmed ? [declareStem(coat, wall)] : []),
    ...(handled ? [declareHandle(coat, radius, wall, base, rise)] : []),
  ];
  return {
    type: "model",
    id: params.id ?? "drinkware",
    location: params.location,
    name: form.name,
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
              opacity: 0,
              mass: charge,
              shape: { type: "tube" as const, stations: drink },
            },
          ]),
      ...(contents?.parts ?? []),
      ...fitted.flatMap((each) => each.parts),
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
      ...(contents?.connections ?? []),
      ...fitted.flatMap((each) => each.connections),
    ],
    relations: fitted.flatMap((each) => each.relations),
    ...(contents === null ? {} : { outputs: contents.outputs, rig: contents.rig }),
    sites: touching([
      {
        id: "body",
        symmetry: "round",
        at: {
          part: "body",
          align: { y: "min" },
          // A bottle is held where it stands upright, below its shoulder.
          offset: { y: scaled(necked ? belly / 2 : 0.5, body) },
          facing: ROUND,
        },
        grip: "power",
        aperture: dim("diameter"),
        length: necked ? scaled(belly, body) : body,
      },
      ...fitted.flatMap((each) => each.sites),
      {
        id: "lip",
        direction: "along",
        at: {
          part: necked ? "neck" : "body",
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
      material: form.material,
      acoustic: form.acoustic,
      ...(fracture === undefined ? {} : { outcome: { fracture } }),
    },
  };
}

interface ICoat {
  color: string;
  opacity: number;
}

/**
 * A clear loop between two mounts, level with the middle of the body. Each
 * mount starts in the wall at its own height, wherever the wall is there.
 */
function declareHandle(
  coat: ICoat,
  radius: Length,
  wall: Length,
  base: Length,
  rise: Length,
): IFittings {
  const bar = scaled(0.5, dim("handleDiameter"));
  const half = sum(base, scaled(0.5, rise));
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
              from: {
                part: "body",
                offset: { y: difference(y, sum(base, wall)) },
              },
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
        id: "grip",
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
        symmetry: "round",
        at: { part: "neck", align: { y: "center" }, facing: ROUND },
        grip: "power",
        aperture: dim("neckDiameter"),
        length: neck,
      },
      {
        id: "mouth",
        direction: "along",
        at: { part: "neck", align: { y: "max" } },
      },
    ],
  };
}
