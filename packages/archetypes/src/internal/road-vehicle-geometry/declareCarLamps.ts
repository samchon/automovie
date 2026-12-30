import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { VEHICLE_LENSES } from "../vehicle-structures/VEHICLE_LENSES";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import type { CarDimension } from "./CarDimension";
import type { ICarGroup } from "./ICarGroup";
import type { ICarLayout } from "./ICarLayout";
import { thickenCarFlank } from "./thickenCarFlank";

/**
 * The lenses of the head lamps and the front indicators between the bumper and the bonnet's
 * edge, and those of the tail lamps and the rear indicators under the belt line, on the
 * hatch, the rear doors or the body.
 */
export function declareCarLamps(l: ICarLayout): ICarGroup {
  const { half, belt, z } = l;
  const { margin, proud, head, front, rear } = l.build.lamps;
  const { bumperTop, bonnetDrop } = l.d;
  const room = difference(difference(belt, bonnetDrop), bumperTop);
  // A lens's outer face lies over the bumper's.
  const nose = {
    y: sum(bumperTop, scaled(0.5, room)),
    z: z.nose,
  };
  const height = scaled(head.height, room);
  // Beside a tailgate the lens lies on the end of the bed's side.
  const wide: Bind<number> =
    l.body.rear === "bed"
      ? difference(thickenCarFlank(l), scaled<never>(2, margin))
      : rear.width;
  return declareBoxes<CarDimension>(
    (
      [
        ["left", 1],
        ["right", -1],
      ] as const
    ).flatMap(([side, sign]) => [
      {
        id: `headlamp-${side}`,
        size: [head.width, height, proud] as const,
        on: {
          part: null,
          offset: { ...nose, x: scaled(sign, difference(half, sum<never>(sum<never>(margin, front), scaled<never>(0.5, head.width)))) },
        },
        by: { z: "min" as const },
        material: VEHICLE_LENSES.head,
      },
      {
        id: `indicator-front-${side}`,
        size: [front, height, proud] as const,
        on: {
          part: null,
          offset: { ...nose, x: scaled(sign, difference(half, sum<never>(margin, scaled<never>(0.5, front)))) },
        },
        by: { z: "min" as const },
        material: VEHICLE_LENSES[side],
      },
      {
        id: `tail-lamp-${side}`,
        size: [wide, rear.height, proud] as const,
        on: {
          part: null,
          offset: {
            x: scaled(sign, difference(difference(half, margin), scaled(0.5, wide))),
            y: difference(belt, rear.below),
            z: z.rear,
          },
        },
        by: { y: "max" as const, z: "max" as const },
        material: VEHICLE_LENSES.tail,
      },
      {
        id: `indicator-rear-${side}`,
        size: [wide, rear.indicator, proud] as const,
        on: {
          part: `tail-lamp-${side}`,
          align: { y: "min" as const },
        },
        by: { y: "max" as const },
        material: VEHICLE_LENSES[side],
      },
    ]),
  );
}

type Bind<T> = IAutoMovieModelDeclaration.IBind<T, CarDimension>;
