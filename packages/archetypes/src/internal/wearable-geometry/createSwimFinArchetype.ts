import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeSwimFin } from "../../models/props/equipment/AutoMovieArchetypeSwimFin";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { difference } from "../authored-measures/difference";
import { openLaws } from "../authored-measures/openLaws";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { statedLimits } from "../authored-measures/statedLimits";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { sheetOf } from "../yielding-parts/sheetOf";
import { SWIM_FIN_REFERENCE } from "./SWIM_FIN_REFERENCE";
import { SWIM_FIN_UNITS } from "./SWIM_FIN_UNITS";

type Dimension = AutoMovieArchetypeSwimFin.Dimension;
type Bind<Value> = IAutoMovieModelDeclaration.IBind<Value, Dimension>;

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
  const roofLength = quantity<Dimension>("roofLength");
  const bladeThickness = quantity<Dimension>("bladeThickness");
  const { location, id, sheet, ...stated } = params;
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
      laws: openLaws<Dimension>(stated, {
        roofLength: scaled(0.5, footLength),
        counterHeight: scaled(0.6, footHeight),
      }),
      limits: {
        length: authoredLimit("m", "Supply swim fin blade length in metres."),
        width: authoredLimit("m", "Supply swim fin blade width in metres."),
        mass: authoredLimit("kg", "Supply single swim fin mass in kilograms."),
        bladeThickness: authoredLimit("m", "The blade has a thickness."),
        footLength: authoredLimit("m", "The pocket holds a foot's length."),
        footWidth: authoredLimit("m", "The pocket holds a foot's width."),
        footHeight: authoredLimit("m", "The pocket holds a foot's height."),
        wall: authoredLimit("m", "The rubber has a thickness."),
        heelReach: authoredLimit("m", "The heel lies behind the origin."),
        ankleReach: authoredLimit("m", "The ankle rises ahead of the heel."),
        ...statedLimits<Dimension>(stated, SWIM_FIN_UNITS, {
          roofLength: "The roof covers the toes.",
          counterHeight: "The heel is held from behind.",
        }),
      },
      constraints: [
        {
          terms: { footHeight: 1, wall: 2, bladeThickness: -1 },
          minimum: 0,
          reason: "The blade grows out of the pocket's toe.",
        },
        {
          terms: { footLength: 1, roofLength: -1, ankleReach: -1 },
          minimum: 0,
          reason: "The ankle rises behind the roof.",
        },
        {
          terms: { footHeight: 1, counterHeight: -1 },
          minimum: 0,
          reason: "The heel wall is no higher than the pocket.",
        },
      ],
    },
    parts: [
      box("sole", outerWidth, wall, outerLength),
      box("toe", outerWidth, footHeight, wall),
      box("counter", outerWidth, quantity<Dimension>("counterHeight"), wall),
      box("left-side", wall, footHeight, footLength),
      box("right-side", wall, footHeight, footLength),
      box("roof", outerWidth, wall, sum(roofLength, wall)),
      {
        id: "blade",
        shape: { type: "box", width, height: bladeThickness, depth: length },
        color: "#2b7fd0",
        ...sheetOf(sheet, "z", ["root"]),
      },
    ],
    connections: [
      {
        parent: {
          part: null,
          offset: {
            z: scaled(-1, sum(quantity<Dimension>("heelReach"), wall)),
          },
        },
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
    sites: touching([
      {
        id: "blade",
        kind: "surface",
        at: { part: "blade", align: { y: "max" } },
        width,
        depth: length,
      },
      {
        id: "root",
        kind: "surface",
        at: {
          part: "blade",
          align: { z: "min" },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
        },
        width,
        depth: bladeThickness,
      },
      {
        id: "wear",
        kind: "socket",
        at: {
          part: "sole",
          align: { y: "max", z: "min" },
          offset: {
            y: footHeight,
            z: sum(wall, quantity<Dimension>("ankleReach")),
          },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
      {
        id: "opening",
        kind: "aperture",
        at: {
          part: "toe",
          align: { y: "center", z: "min" },
          offset: { z: difference(0, roofLength) },
          facing: { out: { x: 0, y: 0, z: -1 } },
        },
        width: footWidth,
        height: footHeight,
      },
    ]),
    physics: { mass: { dimension: "mass" }, material: "rubber" },
  };
}
