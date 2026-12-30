import type { IAutoMovieModelDraw } from "@automovie/interface";

import type { AutoMovieArchetypeCar as Car } from "../../../models/vehicles/land/AutoMovieArchetypeCar";
import { difference } from "../../authored-measures/difference";
import { scaled } from "../../authored-measures/scaled";
import { sum } from "../../authored-measures/sum";
import type { ICarBuild } from "../../road-vehicle-geometry/ICarBuild";
import type { ICarTraits } from "../../road-vehicle-geometry/ICarTraits";

/** The back edge of the rear door, measured forward from the rear axle. */
export const REAR_DOOR_UNITS = {
  bedFront: "m", wheelRadius: "m", lipRadius: "m", archHeight: "m", jambAhead: "m",
  jambProjection: "m", jambRemainder: "m", jambRise: "m", cutHeight: "m",
  sillRise: "m", sillProjection: "m", sillRemainder: "m", sillAhead: "m",
  cornerRise: "m", cornerProjection: "m", cornerRemainder: "m", cornerAhead: "m",
  beltRise: "m", beltProjection: "m", beltRemainder: "m", beltAhead: "m",
} as const;

type Dimension = Car.Dimension | keyof typeof REAR_DOOR_UNITS;
type Laws = NonNullable<IAutoMovieModelDraw<Dimension>["laws"]>;

/**
 * On the tangent to the wheel lip the height and advance of a point project
 * onto one radius. Give the draw one coordinate and the radius to find the
 * other. The cut meets the jamb between the two seams of the door.
 */
export function rearDoorLaws(traits: ICarTraits, build: ICarBuild): Laws {
  // A pickup's clear bed begins just inside the tailgate. Its front and
  // the partition set the rear jamb, even when the front door changes.
  const bed: Laws = traits.rear === "bed" ? {
    bedFront: sum(
      difference(sum({ dimension: "wheelbase" }, { dimension: "frontOverhang" }), { dimension: "length" }),
      sum({ dimension: "bedLength" }, build.sheet.rear),
    ),
    beltHeight: sum({ dimension: "bedFloor" }, { dimension: "bedDepth" }),
  } : {};
  if (!traits.passes) return bed;
  const { gap } = build.door;
  const at = (where: "sill" | "corner" | "belt", height: Dimension): Laws => {
    const rise = `${where}Rise` as const;
    const projection = `${where}Projection` as const;
    const remainder = `${where}Remainder` as const;
    return {
      [rise]: difference<Dimension>({ dimension: height }, { dimension: "archHeight" }),
      [projection]: { type: "projection", length: rise, angle: "rearDoorCut", axis: "across" },
      [remainder]: difference<Dimension>({ dimension: "lipRadius" }, { dimension: projection }),
      [`${where}Ahead`]: {
        type: "incline", projection: remainder, angle: "rearDoorCut", axis: "along",
      },
    };
  };
  return {
    ...bed,
    wheelRadius: scaled(0.5, { dimension: "wheelDiameter" }),
    lipRadius: sum(sum({ dimension: "wheelRadius" }, { dimension: "wheelClearance" }), build.sheet.lip),
    archHeight: {
      operator: "max",
      left: sum({ dimension: "wheelRadius" }, { dimension: "bumpTravel" }),
      right: sum({ dimension: "floorHeight" }, build.sheet.liner),
    },
    jambAhead: traits.parted
      ? sum({ dimension: "bedFront" }, build.sheet.partition)
      : scaled(1, { dimension: "rearDoorAxle" }),
    jambProjection: { type: "projection", length: "jambAhead", angle: "rearDoorCut", axis: "along" },
    jambRemainder: difference({ dimension: "lipRadius" }, { dimension: "jambProjection" }),
    jambRise: { type: "incline", projection: "jambRemainder", angle: "rearDoorCut", axis: "across" },
    cutHeight: {
      operator: "max",
      left: sum({ dimension: "floorHeight" }, gap),
      right: {
        operator: "min",
        left: sum({ dimension: "archHeight" }, { dimension: "jambRise" }),
        right: difference({ dimension: "beltHeight" }, gap),
      },
    },
    ...at("sill", "floorHeight"),
    ...at("corner", "cutHeight"),
    ...at("belt", "beltHeight"),
  };
}
