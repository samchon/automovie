import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { declareBars } from "../vehicle-structures/declareBars";
import type { CarDimension } from "./CarDimension";
import type { ICarGroup } from "./ICarGroup";
import type { ICarLayout } from "./ICarLayout";

/**
 * What holds each pedal's pad: a stem square to the pad that slides in a guide,
 * and the stay that carries the guide on the cabin floor. The stem's foot stays
 * in the guide over the pedal's whole travel.
 */
export function declareCarPedalStems(
  l: ICarLayout,
  pads: readonly string[],
): Required<Pick<ICarGroup, "parts" | "fits" | "connections">> {
  const { pedal } = l.build;
  const travel = l.d.pedalTravel;
  // The guide's mouth below the pad's middle at rest.
  const mouth = sum(travel, pedal.clear);
  return {
    parts: [
      ...pads.map((pad) => ({
        id: `${pad}-guide`,
        shape: {
          type: "tube" as const,
          radii: "face" as const,
          stations: [0, sum(travel, sum<never>(pedal.held, pedal.past))].map((y) => ({
            y,
            outer: pedal.guide,
            inner: pedal.bore,
          })),
        },
        ...l.looks.grey,
      })),
      ...declareBars<CarDimension>(
        pads.flatMap((pad) => [
          {
            id: `${pad}-stem`,
            radius: pedal.stem,
            from: { part: pad },
            to: { part: pad, offset: { y: scaled(-1, sum(mouth, pedal.held)) } },
            ...l.looks.metal,
          },
          {
            id: `${pad}-stay`,
            radius: pedal.stay,
            from: {
              part: `${pad}-guide`,
              axes: "model" as const,
              offset: { y: scaled<never>(-2, pedal.stay) },
            },
            to: {
              part: null,
              cast: {
                from: { part: `${pad}-guide` },
                toward: { x: 0, y: -1, z: 0 },
                stop: { plane: { part: null, offset: { y: l.floor } } },
              },
            },
            ...l.looks.grey,
          },
        ]),
      ),
    ],
    fits: pads.flatMap((pad) => [
      { parts: [pad, `${pad}-stem`], depth: scaled<never>(0.5, pedal.thickness) },
      { parts: [`${pad}-guide`, `${pad}-stay`], depth: pedal.guide },
    ]),
    connections: pads.map((pad) => ({
      parent: { part: pad, offset: { y: scaled(-1, mouth) } },
      child: { part: `${pad}-guide`, align: { y: "max" as const } },
    })),
  };
}
