import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeSwimFin } from "../../models/props/equipment/AutoMovieArchetypeSwimFin";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { SWIM_FIN_REFERENCE } from "./SWIM_FIN_REFERENCE";
import { SWIM_FIN_UNITS } from "./SWIM_FIN_UNITS";

type Dimension = AutoMovieArchetypeSwimFin.Dimension;
type Bind<Value> = IAutoMovieModelDeclaration.IBind<Value, Dimension>;

/** How far the foot pocket's inside reaches behind the origin, metres. */
const HEEL: number = 0.02;

/** The share of the foot that lies under the pocket's roof, from the toes back. */
const ROOF: number = 0.5;

/** The height of the wall behind the heel, a share of the pocket's own. */
const COUNTER: number = 0.6;

/**
 * One rubber swimming fin: a hollow foot pocket, open over the ankle, with the
 * blade ahead of the toes.
 */
export function createSwimFinArchetype(
  params: AutoMovieArchetypeSwimFin.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSwimFin.Affordance,
  Dimension
> {
  const width = quantity<Dimension>("width");
  const length = quantity<Dimension>("length");
  const wall = quantity<Dimension>("wall");
  const footLength = quantity<Dimension>("footLength");
  const footWidth = quantity<Dimension>("footWidth");
  const footHeight = quantity<Dimension>("footHeight");
  const bladeThickness = quantity<Dimension>("bladeThickness");
  const { location, id, ...stated } = params;
  const outerWidth = sum<Dimension>(footWidth, scaled(2, wall));
  const outerLength = sum<Dimension>(footLength, scaled(2, wall));
  const box = (
    name: string,
    across: Bind<number>,
    height: Bind<number>,
    depth: Bind<number>,
  ): Bind<IAutoMovieModelElement> => ({
    id: name,
    shape: { type: "box", width: across, height, depth },
    color: "#1f2a36",
  });
  return {
    type: "model",
    location,
    id: id ?? "swimFin",
    name: "swim fin",
    draw: {
      family: "swimFin",
      units: SWIM_FIN_UNITS,
      seed,
      fixed: { ...SWIM_FIN_REFERENCE, ...stated },
      limits: {
        length: authoredLimit("m", "Supply swim fin blade length in metres."),
        width: authoredLimit("m", "Supply swim fin blade width in metres."),
        mass: authoredLimit("kg", "Supply single swim fin mass in kilograms."),
        bladeThickness: authoredLimit("m", "The blade has a thickness."),
        footLength: authoredLimit("m", "The pocket holds a foot's length."),
        footWidth: authoredLimit("m", "The pocket holds a foot's width."),
        footHeight: authoredLimit("m", "The pocket holds a foot's height."),
        wall: authoredLimit("m", "The rubber has a thickness."),
      },
      constraints: [
        {
          terms: { footHeight: 1, wall: 2, bladeThickness: -1 },
          minimum: 0,
          reason: "The blade grows out of the pocket's toe.",
        },
      ],
    },
    parts: [
      box("sole", outerWidth, wall, outerLength),
      box("toe", outerWidth, footHeight, wall),
      box("counter", outerWidth, scaled(COUNTER, footHeight), wall),
      box("left-side", wall, footHeight, footLength),
      box("right-side", wall, footHeight, footLength),
      box("roof", outerWidth, wall, sum(scaled(ROOF, footLength), wall)),
      {
        id: "blade",
        shape: { type: "box", width, height: bladeThickness, depth: length },
        color: "#2b7fd0",
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { z: difference(-HEEL, wall) } },
        child: { part: "sole", align: { y: "min", z: "min" } },
      },
      {
        parent: { part: "sole", align: { y: "max", z: "max" } },
        child: { part: "toe", align: { y: "min", z: "max" } },
      },
      {
        parent: { part: "sole", align: { y: "max", z: "min" } },
        child: { part: "counter", align: { y: "min", z: "min" } },
      },
      ...(
        [
          ["left-side", "max"],
          ["right-side", "min"],
        ] as const
      ).map(([part, x]) => ({
        parent: { part: "sole", align: { x, y: "max" as const } },
        child: { part, align: { x, y: "min" as const } },
      })),
      {
        parent: { part: "toe", align: { y: "max", z: "max" } },
        child: { part: "roof", align: { y: "min", z: "max" } },
      },
      {
        parent: { part: "sole", align: { y: "min", z: "max" } },
        child: { part: "blade", align: { y: "min", z: "min" } },
      },
    ],
    sites: [
      {
        id: "blade",
        kind: "surface",
        at: { part: "blade", align: { y: "max" } },
        width,
        depth: length,
      },
      {
        id: "wear",
        kind: "socket",
        at: {
          part: "sole",
          align: { y: "max", z: "min" },
          offset: { y: footHeight, z: sum(wall, 3 * HEEL) },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
      {
        id: "opening",
        kind: "aperture",
        at: {
          part: "toe",
          align: { y: "center", z: "min" },
          offset: { z: scaled(-ROOF, footLength) },
          facing: { out: { x: 0, y: 0, z: -1 } },
        },
        width: footWidth,
        height: footHeight,
      },
    ],
    physics: { mass: { dimension: "mass" }, material: "rubber" },
  };
}
