import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { declareBars } from "../vehicle-structures/declareBars";
import { CAR_LOOKS } from "./CAR_LOOKS";
import type { CarDimension } from "./CarDimension";
import type { ICarGroup } from "./ICarGroup";

/** The stem's radius, metres. */
const STEM: number = 0.008;

/** The guide's outer radius and its bore, metres. */
const GUIDE = { outer: 0.014, bore: 0.0095 } as const;

/** Room between the pressed pad and its guide's mouth, metres. */
const CLEAR: number = 0.075;

/** Length of the stem in its guide at rest, metres. */
const HELD: number = 0.03;

/** Length of the guide past the pressed stem's foot, metres. */
const PAST: number = 0.005;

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
  // The guide's mouth below the pad's middle at rest.
  const mouth = sum(travel, CLEAR);
  return {
    parts: [
      ...pads.map((pad) => ({
        id: `${pad}-guide`,
        shape: {
          type: "tube" as const,
          segments: 24,
          radii: "face" as const,
          stations: [0, sum(travel, HELD + PAST)].map((y) => ({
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
            radius: STEM,
            from: { part: pad },
            to: { part: pad, offset: { y: scaled(-1, sum(mouth, HELD)) } },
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
      parent: { part: pad, offset: { y: scaled(-1, mouth) } },
      child: { part: `${pad}-guide`, align: { y: "max" as const } },
    })),
  };
}
