import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { sum } from "../authored-measures/sum";
import { declareBars } from "../vehicle-structures/declareBars";
import { CAR_LOOKS } from "./CAR_LOOKS";
import type { CarDimension } from "./CarDimension";
import type { ICarGroup } from "./ICarGroup";

/** The stem's radius and its foot below the pad's middle, metres. */
const STEM = { radius: 0.008, foot: -0.155 } as const;

/** The guide's outer radius, bore and mouth below the pad's middle, metres. */
const GUIDE = { outer: 0.014, bore: 0.0095, mouth: -0.125 } as const;

/** Length of the guide beyond the pedal's travel, metres. */
const ENGAGED: number = 0.035;

/**
 * What holds each pedal's pad: a stem square to the pad that slides in a guide,
 * and the stay that carries the guide on the cabin floor. The stem's foot stays
 * in the guide over the pedal's whole travel.
 */
export function declareCarPedalStems(
  pads: readonly string[],
  travel: IAutoMovieModelDeclaration.IBind<number, CarDimension>,
  floor: IAutoMovieModelDeclaration.IBind<number, CarDimension>,
): Required<Pick<ICarGroup, "parts" | "connections">> {
  return {
    parts: [
      ...pads.map((pad) => ({
        id: `${pad}-guide`,
        shape: {
          type: "tube" as const,
          segments: 24,
          radii: "face" as const,
          stations: [0, sum(travel, ENGAGED)].map((y) => ({
            y,
            outer: GUIDE.outer,
            inner: GUIDE.bore,
          })),
        },
        ...CAR_LOOKS.grey,
      })),
      ...declareBars<CarDimension>(
        pads.flatMap((pad) => [
          {
            id: `${pad}-stem`,
            radius: STEM.radius,
            from: { part: pad },
            to: { part: pad, offset: { y: STEM.foot } },
            ...CAR_LOOKS.metal,
          },
          {
            id: `${pad}-stay`,
            radius: 0.01,
            from: {
              part: `${pad}-guide`,
              axes: "model" as const,
              offset: { y: -0.02 },
            },
            to: {
              part: null,
              cast: {
                from: { part: `${pad}-guide` },
                toward: { x: 0, y: -1, z: 0 },
                stop: { plane: { part: null, offset: { y: floor } } },
              },
            },
            ...CAR_LOOKS.grey,
          },
        ]),
      ),
    ],
    connections: pads.map((pad) => ({
      parent: { part: pad, offset: { y: GUIDE.mouth } },
      child: { part: `${pad}-guide`, align: { y: "max" as const } },
    })),
  };
}
