import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartFixed,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../models/core/AutoMovieArchetypePart";
import type { AutoMovieArchetypeStageCarriage } from "../../models/weapons/AutoMovieArchetypeStageCarriage";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { PART_FRAMES } from "./PART_FRAMES";
import { asPartUse } from "./asPartUse";
import { partPort } from "./partPort";

/**
 * Declare a wheeled stage carriage with replaceable wheels, residual load budget and detachable mount.
 */
export function declareStageCarriagePart(
  params: AutoMovieArchetypeStageCarriage.ICarriageParams,
): IAutoMoviePartAssembly {
  const halfTrack = scaled(0.5, params.track);
  const halfLength = scaled(0.5, params.chassisLength);
  const halfHeight = scaled(0.5, params.chassisHeight);
  const shoulder = params.treadShoulder ?? 0.01;

  const chassis = AutoMovieArchetypePart.leaf({
    element: {
      shape: {
        type: "box",
        width: params.chassisWidth,
        height: params.chassisHeight,
        depth: params.chassisLength,
      },
      material: params.chassisMaterial ?? "wood",
      weight: params.chassisWeight ?? { type: "allocated", share: 1 },
    },
    ports: {
      base: partPort([0, scaled(-0.5, params.chassisHeight), 0], "base"),
      leftAxle: partPort([halfTrack, 0, 0], "support", PART_FRAMES.Y_TO_POS_X, params.axleFit),
      rightAxle: partPort(
        [scaled(-0.5, params.track), 0, 0],
        "support",
        PART_FRAMES.Y_TO_NEG_X,
        params.axleFit,
      ),
      trunnion: partPort([0, halfHeight, 0], "support", PART_FRAMES.Y_TO_NEG_X),
      trimMount: partPort([0, halfHeight, halfLength], "support"),
    },
    sites: {
      trailGrip: {
        frame: { xyz: [0, halfHeight, scaled(-0.5, params.chassisLength)], xyzw: PART_FRAMES.IDENTITY },
        surface: { type: "rectangle", width: params.chassisWidth, depth: params.chassisHeight },
      },
    },
  });

  const cradle = AutoMovieArchetypePart.leaf({
    element: {
      shape: {
        type: "box",
        width: params.chassisWidth,
        height: params.cradleHeight,
        depth: params.cradleLength,
      },
      material: params.cradleMaterial ?? "steel",
      weight: params.cradleWeight ?? { type: "measured", kg: params.cradleKg },
    },
    ports: {
      pivot: partPort([0, scaled(-0.5, params.cradleHeight), 0], "base", PART_FRAMES.Y_TO_NEG_X),
      propMount: partPort([0, scaled(0.5, params.cradleHeight), 0], "support"),
    },
    sites: {
      elevatingGrip: {
        frame: { xyz: [0, 0, scaled(-0.5, params.cradleLength)], xyzw: PART_FRAMES.Y_TO_NEG_Z },
        surface: { type: "rectangle", width: params.chassisWidth, depth: params.cradleHeight },
      },
    },
  });

  const uses: Record<string, IAutoMoviePartUse> = {
    chassis: AutoMovieArchetypePart.use(chassis),
    leftWheel: asPartUse(params.leftWheel),
    rightWheel: asPartUse(params.rightWheel),
    cradle: AutoMovieArchetypePart.use(cradle),
  };

  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {
    leftSpin: AutoMovieArchetypePart.hinge(
      AutoMovieArchetypePart.ref("chassis", "leftAxle"),
      AutoMovieArchetypePart.ref("leftWheel", "bore"),
      "endless",
    ),
    rightSpin: AutoMovieArchetypePart.hinge(
      AutoMovieArchetypePart.ref("chassis", "rightAxle"),
      AutoMovieArchetypePart.ref("rightWheel", "bore"),
      "endless",
    ),
    elevation: AutoMovieArchetypePart.hinge(
      AutoMovieArchetypePart.ref("chassis", "trunnion"),
      AutoMovieArchetypePart.ref("cradle", "pivot"),
      params.elevationRange,
    ),
  };

  if (params.displayTrim !== undefined) {
    uses["displayTrim"] = asPartUse(params.displayTrim);
    joins["trim"] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("chassis", "trimMount"),
      AutoMovieArchetypePart.ref("displayTrim", "base"),
    );
  }

  const ports: Record<string, IAutoMoviePartRef> = {
    base: AutoMovieArchetypePart.ref("chassis", "base"),
    propMount: AutoMovieArchetypePart.ref("cradle", "propMount"),
  };

  const wheelRadius = params.wheelRadius;
  const bandEnd = difference(params.wheelWidth, shoulder);
  const treadMaterial = params.treadMaterial ?? "iron";

  return AutoMovieArchetypePart.assemble({
    base: "chassis",
    uses,
    joins,
    ports,
    controls: {
      leftSpin: { joint: "leftSpin" },
      rightSpin: { joint: "rightSpin" },
      elevation: { joint: "elevation" },
    },
    sites: {
      trailGrip: AutoMovieArchetypePart.ref("chassis", "trailGrip"),
      elevatingGrip: AutoMovieArchetypePart.ref("cradle", "elevatingGrip"),
      leftRim: AutoMovieArchetypePart.ref("leftWheel", "rim"),
      rightRim: AutoMovieArchetypePart.ref("rightWheel", "rim"),
    },
    bands: {
      leftRoad: {
        at: AutoMovieArchetypePart.ref("leftWheel", "tread"),
        axis: { joint: "leftSpin" },
        coaxialGap: 0,
        coaxialAngle: 0,
        radius: wheelRadius,
        interval: [shoulder, bandEnd],
        material: treadMaterial,
      },
      rightRoad: {
        at: AutoMovieArchetypePart.ref("rightWheel", "tread"),
        axis: { joint: "rightSpin" },
        coaxialGap: 0,
        coaxialAngle: 0,
        radius: wheelRadius,
        interval: [shoulder, bandEnd],
        material: treadMaterial,
      },
    },
    ...(params.totalKg !== undefined ? { totalKg: params.totalKg } : {}),
  });
}
