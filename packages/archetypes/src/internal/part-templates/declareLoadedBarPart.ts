import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../models/core/AutoMovieArchetypePart";
import type { AutoMovieArchetypeSleeve } from "../../models/gym/AutoMovieArchetypeSleeve";
import { scaled } from "../authored-measures/scaled";
import { PART_FRAMES } from "./PART_FRAMES";
import { asPartUse } from "./asPartUse";
import { partPort } from "./partPort";

/**
 * Compose a rigid barbell shaft with independent left and right rotating sleeve assemblies.
 */
export function declareLoadedBarPart(
  params: AutoMovieArchetypeSleeve.IBarParams,
): IAutoMoviePartAssembly {
  const halfBetween = scaled(0.5, params.between);
  const halfGrip = scaled(0.5, params.grip);
  const shaftRadius = scaled(0.5, params.shaftDiameter);

  const shaft = AutoMovieArchetypePart.leaf({
    element: {
      shape: {
        type: "tube",
        stations: [
          { y: scaled(-0.5, params.between), outer: shaftRadius, inner: 0 },
          { y: halfBetween, outer: shaftRadius, inner: 0 },
        ],
      },
      material: params.material ?? "steel",
      weight: params.weight ?? { type: "measured", kg: params.shaftKg },
    },
    ports: {
      center: partPort([0, 0, 0], "base"),
      leftSleeve: partPort([0, halfBetween, 0], "support", PART_FRAMES.IDENTITY),
      rightSleeve: partPort(
        [0, scaled(-0.5, params.between), 0],
        "support",
        PART_FRAMES.Y_TO_NEG_Y,
      ),
    },
    sites: {
      leftGrip: {
        frame: { xyz: [0, halfGrip, 0], xyzw: PART_FRAMES.Y_TO_NEG_Z },
        surface: {
          type: "span",
          length: params.hand,
          radius: shaftRadius,
        },
      },
      rightGrip: {
        frame: {
          xyz: [0, scaled(-0.5, params.grip), 0],
          xyzw: PART_FRAMES.Y_TO_NEG_Z,
        },
        surface: {
          type: "span",
          length: params.hand,
          radius: shaftRadius,
        },
      },
    },
  });

  // Orient the shaft along +X by mounting its center on a horizontal frame.
  const carrier = AutoMovieArchetypePart.frame({
    base: partPort([0, 0, 0], "base"),
    barAxis: partPort([0, 0, 0], "support", PART_FRAMES.Y_TO_POS_X),
  });

  return AutoMovieArchetypePart.assemble({
    base: "carrier",
    uses: {
      carrier: AutoMovieArchetypePart.use(carrier),
      shaft: AutoMovieArchetypePart.use(shaft),
      leftSleeve: asPartUse(params.leftSleeve),
      rightSleeve: asPartUse(params.rightSleeve),
    },
    joins: {
      axis: AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("carrier", "barAxis"),
        AutoMovieArchetypePart.ref("shaft", "center"),
      ),
      leftMount: AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("shaft", "leftSleeve"),
        AutoMovieArchetypePart.ref("leftSleeve", "base"),
      ),
      rightMount: AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("shaft", "rightSleeve"),
        AutoMovieArchetypePart.ref("rightSleeve", "base"),
      ),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("carrier", "base"),
      leftSleeveMount: AutoMovieArchetypePart.ref("leftSleeve", "mount"),
      rightSleeveMount: AutoMovieArchetypePart.ref("rightSleeve", "mount"),
      leftEnd: AutoMovieArchetypePart.ref("leftSleeve", "end"),
      rightEnd: AutoMovieArchetypePart.ref("rightSleeve", "end"),
    },
    controls: {
      spinLeft: AutoMovieArchetypePart.ref("leftSleeve", "spin"),
      spinRight: AutoMovieArchetypePart.ref("rightSleeve", "spin"),
    },
    sites: {
      leftGrip: AutoMovieArchetypePart.ref("shaft", "leftGrip"),
      rightGrip: AutoMovieArchetypePart.ref("shaft", "rightGrip"),
    },
    ...(params.totalKg !== undefined ? { totalKg: params.totalKg } : {}),
  });
}
