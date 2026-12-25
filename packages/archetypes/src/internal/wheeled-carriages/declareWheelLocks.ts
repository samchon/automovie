import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeWheelchair } from "../../models/vehicles/land/AutoMovieArchetypeWheelchair";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { declareBars } from "../vehicle-structures/declareBars";
import type { IWheelchairFittings } from "./IWheelchairFittings";
import { WHEELCHAIR_SIDES } from "./WHEELCHAIR_SIDES";
import type { measureWheelchair } from "./measureWheelchair";

/**
 * A push-to-lock lever ahead of each rear tyre, on a bracket from the frame's
 * front post. Its top goes forward and its shoe rearward and up, until the shoe
 * bears on the tyre at the height of the axle, where the tyre reaches farthest
 * forward.
 *
 * @param places The chair's shared places.
 */
export function declareWheelLocks(
  places: ReturnType<typeof measureWheelchair>,
): IWheelchairFittings {
  const reach: Value = quantity<Dimension>("lockReach");
  const sleeve: Value = quantity<Dimension>("lockGripLength");
  const grip: Value = quantity<Dimension>("lockGrip");
  const shoe: Value = scaled(0.5, quantity<Dimension>("lockShoe"));
  const half: Value = scaled(0.5, quantity<Dimension>("tyreWidth"));
  const touching: Value = sum(places.wheel, shoe);
  const station: Value = sum(touching, quantity<Dimension>("lockThrow"));
  const top: Value = sum(
    quantity<Dimension>("seatHeight"),
    quantity<Dimension>("lockRise"),
  );
  const metal = { color: "lever", density: MATERIAL_DENSITIES.steel };
  const at = (sign: number, y: Value) => ({
    part: null,
    offset: { x: scaled(sign, places.tyre), y, z: station },
  });
  // Over the free shoe, as high as leaves the locked one at the axle's height.
  const pivot = (sign: number) => ({
    part: null,
    cast: {
      from: at(sign, places.wheel),
      toward: { x: 0, y: 1, z: 0 },
      stop: {
        distance: reach,
        from: {
          part: null,
          offset: { x: scaled(sign, places.tyre), y: places.wheel, z: touching },
        },
      },
    },
  });
  return {
    parts: declareBars<Dimension>(
      WHEELCHAIR_SIDES.flatMap(({ side, sign }) => [
        {
          id: `lock-bracket-${side}`,
          color: "frame",
          density: MATERIAL_DENSITIES.steel,
          radius: scaled(0.5, quantity<Dimension>("lockBracket")),
          from: {
            ...pivot(sign),
            offset: {
              x: scaled(sign, difference(places.frame, places.tyre)),
              z: difference(places.pin, station),
            },
          },
          to: pivot(sign),
        },
        {
          id: `lock-lever-${side}`,
          ...metal,
          radius: scaled(0.5, quantity<Dimension>("lockLever")),
          from: { ...pivot(sign), offset: { y: scaled(-1, reach) } },
          to: at(sign, top),
        },
        {
          id: `lock-shoe-${side}`,
          ...metal,
          radius: shoe,
          from: {
            part: `lock-lever-${side}`,
            align: { y: "min" as const },
            axes: "model" as const,
            offset: { x: scaled(-1, half) },
          },
          to: {
            part: `lock-lever-${side}`,
            align: { y: "min" as const },
            axes: "model" as const,
            offset: { x: half },
          },
        },
        {
          id: `lock-grip-${side}`,
          color: "rubber",
          density: MATERIAL_DENSITIES.rubber,
          surface: "rubber" as const,
          radius: scaled(0.5, grip),
          from: at(sign, difference(top, sleeve)),
          to: at(sign, top),
        },
      ]),
    ),
    // A bracket runs from the frame into its lever, and the lever into its shoe.
    fits: WHEELCHAIR_SIDES.flatMap(({ side }) => [
      {
        parts: [`lock-bracket-${side}`, `post-${side}-front`, `rail-${side}-upper`, `rail-${side}-lower`],
        depth: scaled(0.5, quantity<Dimension>("frameTube")),
      },
      {
        parts: [`lock-bracket-${side}`, `lock-lever-${side}`, `lock-grip-${side}`],
        depth: scaled(0.5, quantity<Dimension>("lockLever")),
      },
      { parts: [`lock-lever-${side}`, `lock-shoe-${side}`], depth: shoe },
    ]),
    connections: [],
    joints: WHEELCHAIR_SIDES.map(({ side, sign }) => ({
      id: `${side}WheelLock` as const,
      kind: "hinge" as const,
      at: {
        ...pivot(sign),
        facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
      },
      travel: {
        point: { part: `lock-shoe-${side}` },
        plane: {
          part: null,
          offset: { z: touching },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
      },
      carries: [`lock-lever-${side}`, `lock-shoe-${side}`, `lock-grip-${side}`],
      rides: null,
    })),
    sites: WHEELCHAIR_SIDES.map(({ side }) => ({
      // The palm pushes the lever from behind, so the grip looks rearward.
      id: `${side}WheelLockGrip` as const,
      symmetry: "round" as const,
      at: {
        part: `lock-grip-${side}`,
        axes: "model" as const,
        facing: { out: { x: 0, y: 0, z: -1 }, along: "y" as const },
      },
      aperture: grip,
      length: sleeve,
    })),
  };
}
type Dimension = AutoMovieArchetypeWheelchair.Dimension;

type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;
