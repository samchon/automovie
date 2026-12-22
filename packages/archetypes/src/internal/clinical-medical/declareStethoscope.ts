import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeClinicalMedical } from "../../models/props/equipment/AutoMovieArchetypeClinicalMedical";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { bevelledBlock } from "../device-parts/bevelledBlock";
import { placeAt } from "../device-parts/placeAt";
import { rodPart } from "../device-parts/rodPart";
import { roundPart } from "../device-parts/roundPart";

type Dimension = AutoMovieArchetypeClinicalMedical.Dimension;

const RUBBER = "#1c1c1f";
const METAL = "#b9bcc2";

const EARS = [
  { id: "leftEarpiece", arm: "leftArm", tube: "leftEarTube", side: 1 },
  { id: "rightEarpiece", arm: "rightArm", tube: "rightEarTube", side: -1 },
] as const;

/**
 * A stethoscope laid flat, its chestpiece at `+Z` on its diaphragm, the bell
 * up. The tube runs back to a yoke, from which two arms bow out and return to
 * the ear tips at `-Z`, held together by a spring.
 */
export function declareStethoscope(
  params: AutoMovieArchetypeClinicalMedical.IParams,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeClinicalMedical.Affordance,
  Dimension
> {
  const chestDiameter = quantity<Dimension>("chestDiameter");
  const chestThickness = quantity<Dimension>("chestThickness");
  const tubeDiameter = quantity<Dimension>("tubeDiameter");
  const stemLength = quantity<Dimension>("stemLength");
  const armLength = quantity<Dimension>("armLength");
  const earSpread = quantity<Dimension>("earSpread");
  const earDiameter = quantity<Dimension>("earDiameter");
  const radius = scaled(0.5, tubeDiameter);
  // The chestpiece narrows here between the bell and the diaphragm.
  const neck = scaled(0.28, chestDiameter);
  const stemEnd = {
    y: radius,
    z: difference(stemLength, chestDiameter),
  };
  const outward = (side: 1 | -1, spread: number, tubes: number) =>
    sum(
      scaled(spread * side, earSpread),
      scaled(tubes * side, tubeDiameter),
    );
  const springAt = (side: 1 | -1) => ({
    x: outward(side, 0.31, 0.3),
    y: radius,
    z: scaled(-0.275, armLength),
  });
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "stethoscope",
    name: "stethoscope",
    draw,
    stands: true,
    parts: [
      roundPart(
        "diaphragm",
        scaled(0.47, chestDiameter),
        scaled(0.05, chestThickness),
        "#e8e9ec",
      ),
      {
        id: "chest",
        shape: {
          type: "tube",
          segments: 32,
          stations: [
            { y: 0, outer: scaled(0.5, chestDiameter) },
            { y: scaled(0.25, chestThickness), outer: scaled(0.5, chestDiameter) },
            { y: scaled(0.4, chestThickness), outer: neck },
            { y: scaled(0.7, chestThickness), outer: neck },
            {
              y: scaled(0.95, chestThickness),
              outer: scaled(0.38, chestDiameter),
              inner: scaled(0.33, chestDiameter),
            },
          ],
        },
        color: METAL,
      },
      rodPart(
        "chestStem",
        scaled(0.3, tubeDiameter),
        stemEnd,
        {
          y: scaled(0.6, chestThickness),
          z: difference(stemLength, scaled(0.25, chestDiameter)),
        },
        METAL,
        false,
      ),
      rodPart("stem", radius, { y: radius }, stemEnd, RUBBER, true),
      bevelledBlock(
        "yoke",
        {
          x: scaled(2.2, tubeDiameter),
          y: tubeDiameter,
          z: scaled(1.5, tubeDiameter),
        },
        scaled(0.2, tubeDiameter),
        RUBBER,
      ),
      ...EARS.flatMap(({ id, arm, tube, side }) => {
        const elbow = {
          x: scaled(0.62 * side, earSpread),
          y: radius,
          z: scaled(-0.55, armLength),
        };
        return [
          rodPart<Dimension>(
            arm,
            radius,
            { x: scaled(0.6 * side, tubeDiameter), y: radius },
            elbow,
            RUBBER,
            true,
          ),
          rodPart<Dimension>(
            tube,
            scaled(0.35, tubeDiameter),
            elbow,
            {
              x: scaled(0.5 * side, earSpread),
              y: scaled(0.5, earDiameter),
              z: scaled(-1, armLength),
            },
            METAL,
            true,
          ),
          {
            id,
            shape: {
              type: "sphere" as const,
              radius: scaled(0.5, earDiameter),
            },
            color: "#33363b",
          },
        ];
      }),
      rodPart(
        "headSpring",
        scaled(0.2, tubeDiameter),
        springAt(-1),
        springAt(1),
        METAL,
        false,
      ),
    ],
    connections: [
      placeAt("diaphragm", { z: stemLength }),
      placeAt("chest", { y: scaled(0.05, chestThickness), z: stemLength }),
      placeAt("yoke", { y: radius }),
      ...EARS.map(({ id, side }) =>
        placeAt<Dimension>(id, {
          x: scaled(0.5 * side, earSpread),
          y: scaled(0.5, earDiameter),
          z: scaled(-1, armLength),
        }),
      ),
    ],
    sites: [
      {
        id: "chestpiece",
        kind: "surface",
        direction: "normal",
        at: {
          part: "diaphragm",
          align: { y: "min" },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: chestDiameter,
        depth: chestDiameter,
      },
      {
        // Fingers close round the neck between the bell and the diaphragm.
        id: "chestGrip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "chest",
          align: { y: "min" },
          offset: { y: scaled(0.55, chestThickness) },
        },
        grip: "precision",
        aperture: scaled(2, neck),
      },
      ...EARS.map(({ id }) => ({
        id,
        kind: "socket" as const,
        direction: "along" as const,
        at: {
          part: id,
          align: { z: "min" as const },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
        },
      })),
      {
        // The middle of the tube lies across the nape.
        id: "neckDrape",
        kind: "bar",
        symmetry: "round",
        at: {
          part: "stem",
          align: { y: "center" },
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "precision",
        aperture: tubeDiameter,
        length: scaled(0.8, stemLength),
      },
    ],
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "metal",
    },
  };
}
