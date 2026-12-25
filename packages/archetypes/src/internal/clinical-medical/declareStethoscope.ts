import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeClinicalMedical } from "../../models/props/equipment/AutoMovieArchetypeClinicalMedical";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { touching } from "../contact-surfaces/touching";
import { bevelledBlock } from "../device-parts/bevelledBlock";
import { placeAt } from "../device-parts/placeAt";
import { rodPart } from "../device-parts/rodPart";
import { roundPart } from "../device-parts/roundPart";
import { cordOf } from "../yielding-parts/cordOf";
import { CLINICAL_BUILDS } from "./CLINICAL_BUILDS";
import { CLINICAL_COLORS } from "./CLINICAL_COLORS";

type Dimension = AutoMovieArchetypeClinicalMedical.Dimension;

const EARS = [
  { id: "leftEarpiece", arm: "leftArm", tube: "leftEarTube", side: 1 },
  { id: "rightEarpiece", arm: "rightArm", tube: "rightEarTube", side: -1 },
] as const;

/**
 * A stethoscope laid flat, its chestpiece at `+Z` on its diaphragm, the bell
 * up. The tube runs back to a yoke, from which two arms bow out and return to
 * the ear tips at `-Z`, held together by a spring.
 *
 * A tube whose matter was measured is limp from the yoke on and carries the
 * chestpiece. Without it the tube is a straight stiff rod.
 */
export function declareStethoscope(
  params: AutoMovieArchetypeClinicalMedical.IStethoscopeParams,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeClinicalMedical.Affordance,
  Dimension
> {
  const build = { ...CLINICAL_BUILDS.stethoscope, ...params.build };
  const colors = { ...CLINICAL_COLORS.stethoscope, ...params.colors };
  const chestDiameter = quantity<Dimension>("chestDiameter");
  const chestThickness = quantity<Dimension>("chestThickness");
  const tubeDiameter = quantity<Dimension>("tubeDiameter");
  const stemLength = quantity<Dimension>("stemLength");
  const armLength = quantity<Dimension>("armLength");
  const earSpread = quantity<Dimension>("earSpread");
  const earDiameter = quantity<Dimension>("earDiameter");
  const radius = scaled(0.5, tubeDiameter);
  // The chestpiece narrows here between the bell and the diaphragm.
  const { heights } = build.chest;
  const neck = scaled(build.chest.neck / 2, chestDiameter);
  /** A height of the chestpiece over its diaphragm. */
  const over = (share: number) => scaled(share - heights.disc, chestThickness);
  const middle = (heights.waist[0] + heights.waist[1]) / 2;
  const stemEnd = {
    y: radius,
    z: difference(stemLength, chestDiameter),
  };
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
        scaled(build.chest.diaphragm / 2, chestDiameter),
        scaled(heights.disc, chestThickness),
        colors.diaphragm,
      ),
      {
        id: "chest",
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: scaled(0.5, chestDiameter) },
            { y: over(heights.rim), outer: scaled(0.5, chestDiameter) },
            { y: over(heights.waist[0]), outer: neck },
            { y: over(heights.waist[1]), outer: neck },
            {
              y: over(heights.bell),
              outer: scaled(build.chest.bell / 2, chestDiameter),
              inner: scaled(build.chest.cup / 2, chestDiameter),
            },
          ],
        },
        color: colors.metal,
      },
      rodPart(
        "chestStem",
        scaled(build.chestStem / 2, tubeDiameter),
        stemEnd,
        {
          y: scaled(middle, chestThickness),
          z: difference(stemLength, scaled(build.chest.stem, chestDiameter)),
        },
        colors.metal,
        false,
      ),
      {
        ...rodPart<Dimension>("stem", radius, { y: radius }, stemEnd, colors.tube, true),
        ...cordOf(params.tube, ["tubeRoot"], ["diaphragm", "chest", "chestStem"]),
      },
      bevelledBlock(
        "yoke",
        {
          x: scaled(build.yoke.width, tubeDiameter),
          y: tubeDiameter,
          z: scaled(build.yoke.length, tubeDiameter),
        },
        scaled(build.yoke.bevel, tubeDiameter),
        colors.tube,
      ),
      ...EARS.flatMap(({ id, arm, tube, side }) => {
        const elbow = {
          x: scaled(build.bow.out * side, earSpread),
          y: radius,
          z: scaled(-build.bow.back, armLength),
        };
        return [
          rodPart<Dimension>(
            arm,
            radius,
            { x: scaled(build.yoke.arms * side, tubeDiameter), y: radius },
            elbow,
            colors.tube,
            true,
          ),
          rodPart<Dimension>(
            tube,
            scaled(build.earTube / 2, tubeDiameter),
            elbow,
            {
              x: scaled(0.5 * side, earSpread),
              y: scaled(0.5, earDiameter),
              z: scaled(-1, armLength),
            },
            colors.metal,
            true,
          ),
          {
            id,
            shape: {
              type: "sphere" as const,
              radius: scaled(0.5, earDiameter),
            },
            color: colors.tips,
          },
        ];
      }),
      {
        id: "headSpring",
        shape: {
          type: "strut",
          radius: scaled(build.spring / 2, tubeDiameter),
          from: { part: "rightArm", align: { y: "center" } },
          to: { part: "leftArm", align: { y: "center" } },
        },
        color: colors.metal,
      },
    ],
    // The tubes run into the yoke and into one another, and the springs into their ear tips.
    fits: [
      {
        parts: ["yoke", "stem", "chestStem", "headSpring", ...EARS.flatMap(({ arm, tube }) => [arm, tube])],
        depth: radius,
      },
      ...EARS.map(({ id, tube }) => ({ parts: [id, tube], depth: scaled(0.5, earDiameter) })),
      {
        parts: ["chest", "chestStem"],
        depth: {
          operator: "max",
          left: scaled(build.chestStem / 2, tubeDiameter),
          right: scaled(build.chest.neck / 2 - build.chest.stem, chestDiameter),
        },
      },
    ],
    connections: [
      placeAt("diaphragm", { z: stemLength }),
      placeAt("chest", { y: scaled(heights.disc, chestThickness), z: stemLength }),
      placeAt("yoke", { y: radius }),
      ...EARS.map(({ id, side }) =>
        placeAt<Dimension>(id, {
          x: scaled(0.5 * side, earSpread),
          y: scaled(0.5, earDiameter),
          z: scaled(-1, armLength),
        }),
      ),
    ],
    sites: touching([
      {
        id: "chestpiece",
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
        symmetry: "round",
        at: {
          part: "chest",
          align: { y: "min" },
          offset: { y: over(middle) },
        },
        aperture: scaled(2, neck),
      },
      ...EARS.map(({ id }) => ({
        id,
        at: {
          part: id,
          align: { z: "min" as const },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
        },
      })),
      {
        id: "tubeRoot",
        at: {
          part: "yoke",
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
      {
        // The middle of the tube, which goes across the nape.
        id: "neckDrape",
        symmetry: "round",
        at: {
          part: "stem",
          align: { y: "center" },
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        aperture: tubeDiameter,
        length: scaled(build.drape, stemLength),
      },
    ]),
    rig: { symmetries: sidesAlike([["leftEarpiece", "rightEarpiece"]]) },
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "metal",
    },
  };
}
