import type { IAutoMovieModelDraw } from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import type { CarDimension } from "./CarDimension";
import type { ICarBuild } from "./ICarBuild";
import type { ICarTraits } from "./ICarTraits";
import type { REAR_DOOR_UNITS } from "./REAR_DOOR_UNITS";

type LawDimension = CarDimension | keyof typeof REAR_DOOR_UNITS;

type Laws = NonNullable<IAutoMovieModelDraw<LawDimension>["laws"]>;

/** Symbolic laws governing the pickup bed front and rear-door wheel-arch cut. */
export function rearDoorLaws(traits: ICarTraits, build: ICarBuild): Laws {
  const bed: Laws = traits.rear === "bed" ? {
    bedFront: AutoMovieArchetypeMeasure.sum<LawDimension>([
      AutoMovieArchetypeMeasure.difference<LawDimension>(
        AutoMovieArchetypeMeasure.sum<LawDimension>([
          AutoMovieArchetypeMeasure.quantity("wheelbase"),
          AutoMovieArchetypeMeasure.quantity("frontOverhang"),
        ]),
        AutoMovieArchetypeMeasure.quantity("length"),
      ),
      AutoMovieArchetypeMeasure.sum<LawDimension>([
        AutoMovieArchetypeMeasure.quantity("bedLength"),
        build.sheet.rear,
      ]),
    ]),
    beltHeight: AutoMovieArchetypeMeasure.sum<LawDimension>([
      AutoMovieArchetypeMeasure.quantity("bedFloor"),
      AutoMovieArchetypeMeasure.quantity("bedDepth"),
    ]),
  } : {};
  if (!traits.passes) return bed;
  const { gap } = build.door;
  const at = (where: "sill" | "corner" | "belt", height: LawDimension): Laws => {
    const rise = `${where}Rise` as const;
    const projection = `${where}Projection` as const;
    const remainder = `${where}Remainder` as const;
    return {
      [rise]: AutoMovieArchetypeMeasure.difference<LawDimension>(
        AutoMovieArchetypeMeasure.quantity(height),
        AutoMovieArchetypeMeasure.quantity("archHeight"),
      ),
      [projection]: { type: "projection", length: rise, angle: "rearDoorCut", axis: "across" },
      [remainder]: AutoMovieArchetypeMeasure.difference<LawDimension>(
        AutoMovieArchetypeMeasure.quantity("lipRadius"),
        AutoMovieArchetypeMeasure.quantity(projection),
      ),
      [`${where}Ahead`]: { type: "incline", projection: remainder, angle: "rearDoorCut", axis: "along" },
    };
  };
  return {
    ...bed,
    wheelRadius: AutoMovieArchetypeMeasure.product<LawDimension>([0.5, AutoMovieArchetypeMeasure.quantity("wheelDiameter")]),
    lipRadius: AutoMovieArchetypeMeasure.sum<LawDimension>([
      AutoMovieArchetypeMeasure.quantity("wheelRadius"),
      AutoMovieArchetypeMeasure.quantity("wheelClearance"),
      build.sheet.lip,
    ]),
    archHeight: AutoMovieArchetypeMeasure.greatest<LawDimension>([
      AutoMovieArchetypeMeasure.sum<LawDimension>([
        AutoMovieArchetypeMeasure.quantity("wheelRadius"),
        AutoMovieArchetypeMeasure.quantity("bumpTravel"),
      ]),
      AutoMovieArchetypeMeasure.sum<LawDimension>([
        AutoMovieArchetypeMeasure.quantity("floorHeight"),
        build.sheet.liner,
      ]),
    ]),
    jambAhead: traits.parted
      ? AutoMovieArchetypeMeasure.sum<LawDimension>([
          AutoMovieArchetypeMeasure.quantity("bedFront"),
          build.sheet.partition,
        ])
      : AutoMovieArchetypeMeasure.product<LawDimension>([1, AutoMovieArchetypeMeasure.quantity("rearDoorAxle")]),
    jambProjection: { type: "projection", length: "jambAhead", angle: "rearDoorCut", axis: "along" },
    jambRemainder: AutoMovieArchetypeMeasure.difference<LawDimension>(
      AutoMovieArchetypeMeasure.quantity("lipRadius"),
      AutoMovieArchetypeMeasure.quantity("jambProjection"),
    ),
    jambRise: { type: "incline", projection: "jambRemainder", angle: "rearDoorCut", axis: "across" },
    cutHeight: AutoMovieArchetypeMeasure.greatest<LawDimension>([
      AutoMovieArchetypeMeasure.sum<LawDimension>([AutoMovieArchetypeMeasure.quantity("floorHeight"), gap]),
      AutoMovieArchetypeMeasure.least<LawDimension>([
        AutoMovieArchetypeMeasure.sum<LawDimension>([
          AutoMovieArchetypeMeasure.quantity("archHeight"),
          AutoMovieArchetypeMeasure.quantity("jambRise"),
        ]),
        AutoMovieArchetypeMeasure.difference<LawDimension>(AutoMovieArchetypeMeasure.quantity("beltHeight"), gap),
      ]),
    ]),
    ...at("sill", "floorHeight"),
    ...at("corner", "cutHeight"),
    ...at("belt", "beltHeight"),
  };
}
