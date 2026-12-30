import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeClinicalMedical } from "../../models/props/equipment/AutoMovieArchetypeClinicalMedical";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { bevelledBlock } from "../device-parts/bevelledBlock";
import { placeAt } from "../device-parts/placeAt";
import { rodPart } from "../device-parts/rodPart";
import { roundPart } from "../device-parts/roundPart";
import { cordOf } from "../yielding-parts/cordOf";
import { CLINICAL_BUILDS } from "./CLINICAL_BUILDS";
import { CLINICAL_COLORS } from "./CLINICAL_COLORS";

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
  const chestRadius = scaled(0.5, chestDiameter);
  const discRadius = scaled(build.chest.diaphragm, chestRadius);
  const neck = scaled(build.chest.neck, chestRadius);
  /** A height of the chestpiece over its diaphragm. */
  const disc = scaled(heights.disc, chestThickness);
  const over = (share: number) => difference(scaled(share, chestThickness), disc);
  const middle = scaled(0.5, sum(
    scaled(heights.waist[0], chestThickness),
    scaled(heights.waist[1], chestThickness),
  ));
  const stemEnd = {
    y: radius,
    z: difference(stemLength, chestDiameter),
  };
  const elbow = {
    x: scaled(build.bow.out, earSpread),
    y: radius,
    z: scaled(-1, scaled(build.bow.back, armLength)),
  };
  const ear = {
    x: scaled(0.5, earSpread),
    y: scaled(0.5, earDiameter),
    z: scaled(-1, armLength),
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
        discRadius,
        disc,
        colors.diaphragm,
      ),
      {
        id: "chest",
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: chestRadius },
            { y: over(heights.rim), outer: chestRadius },
            { y: over(heights.waist[0]), outer: neck },
            { y: over(heights.waist[1]), outer: neck },
            {
              y: over(heights.bell),
              outer: scaled(build.chest.bell, chestRadius),
              inner: scaled(build.chest.cup, chestRadius),
            },
          ],
        },
        color: colors.metal,
      },
      rodPart(
        "chestStem",
        scaled(build.chestStem, radius),
        stemEnd,
        {
          y: middle,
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
      rodPart<Dimension>("leftArm", radius, { x: scaled(build.yoke.arms, tubeDiameter), y: radius },
        elbow, colors.tube, true),
      rodPart<Dimension>("leftEarTube", scaled(build.earTube, radius), elbow, ear, colors.metal, true),
      { id: "leftEarpiece", shape: { type: "sphere", radius: scaled(0.5, earDiameter) }, color: colors.tips },
      {
        id: "headSpring",
        shape: {
          type: "strut",
          radius: scaled(build.spring, radius),
          from: { part: "rightArm", align: { y: "center" } },
          to: { part: "leftArm", align: { y: "center" } },
        },
        color: colors.metal,
      },
    ],
    // The tubes run into the yoke and into one another, and the springs into their ear tips.
    fits: [
      {
        parts: ["yoke", "stem", "chestStem", "headSpring", "leftArm", "leftEarTube", "rightArm", "rightEarTube"],
        depth: radius,
      },
      { parts: ["leftEarpiece", "leftEarTube"], depth: scaled(0.5, earDiameter) },
      {
        parts: ["chest", "chestStem"],
        depth: {
          operator: "max",
          left: scaled(build.chestStem, radius),
          right: difference(neck, scaled(build.chest.stem, chestDiameter)),
        },
      },
    ],
    connections: [
      placeAt("diaphragm", { z: stemLength }),
      placeAt("chest", { y: disc, z: stemLength }),
      placeAt("yoke", { y: radius }),
      placeAt<Dimension>("leftEarpiece", ear),
    ],
    sites: touching([
      {
        id: "chestpiece",
        at: {
          part: "diaphragm",
          align: { y: "min" },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        radius: discRadius,
      },
      {
        // Fingers close round the neck between the bell and the diaphragm.
        id: "chestGrip",
        symmetry: "round",
        at: {
          part: "chest",
          align: { y: "min" },
          offset: { y: difference(middle, disc) },
        },
        aperture: scaled(2, neck),
        radius: neck,
      },
      {
        id: "leftEarpiece",
        surface: { type: "point" },
        at: {
          part: "leftEarpiece",
          align: { z: "min" as const },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
      {
        id: "tubeRoot",
        surface: { type: "point" },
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
    mirrors: [{
      id: "sides",
      pairs: { leftArm: "rightArm", leftEarTube: "rightEarTube", leftEarpiece: "rightEarpiece" },
    }],
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "metal",
    },
  };
}

type Dimension = AutoMovieArchetypeClinicalMedical.Dimension;
