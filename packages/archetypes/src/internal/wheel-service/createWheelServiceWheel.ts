import type { IAutoMovieModelSite } from "@automovie/interface";

import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeWheelService } from "../../models/vehicles/land/AutoMovieArchetypeWheelService";
import { AXLE } from "../vehicle-structures/AXLE";
import { WHEEL_SERVICE_SIZE } from "./WHEEL_SERVICE_SIZE";
import { declareWheelServicePart } from "./declareWheelServicePart";

/** A tyre on a rim whose bore fits the hub's pilot. */
export function createWheelServiceWheel(
  { id, location, mass }: AutoMovieArchetypeWheelService.IParams,
): IAutoMovieModelDeclaration<AutoMovieArchetypeWheelService.WheelAffordance, "mass"> {
  const size: typeof WHEEL_SERVICE_SIZE = WHEEL_SERVICE_SIZE;
  return declareWheelServicePart<AutoMovieArchetypeWheelService.WheelAffordance>({
    family: "serviceWheel",
    name: "detachable wheel",
    id, location, mass,
    material: "composite",
    rests: "rubber",
    // 24 sides put a corner on the floor and one under each grip.
    parts: [
      {
        id: "tyre",
        shape: {
          type: "ring",
          profile: [
            { x: size.rimRadius, y: 0 },
            { x: size.radius - size.shoulder, y: 0 },
            { x: size.radius, y: size.shoulder },
            { x: size.radius, y: size.width - size.shoulder },
            { x: size.radius - size.shoulder, y: size.width },
            { x: size.rimRadius, y: size.width },
          ],
          segments: 24,
        },
        color: "#242528",
        surface: "rubber",
      },
      {
        id: "rim",
        shape: {
          type: "ring",
          profile: [
            { x: size.boreRadius, y: 0 },
            { x: size.rimRadius, y: 0 },
            { x: size.rimRadius, y: 0.054 },
            { x: size.boreRadius, y: 0.025 },
          ],
          segments: 24,
        },
        color: "#7f8a96",
        surface: "steel",
      },
    ],
    connections: ["tyre", "rim"].map((part: string) => ({
      parent: { part: null, offset: { y: size.radius }, ...AXLE },
      child: { part },
    })),
    sites: [
      {
        id: "mount",
        kind: "socket",
        at: { part: null, offset: { y: size.radius }, ...AXLE },
        radius: size.boreRadius,
      },
      ...(
        [
          ["gripLeft", 1],
          ["gripRight", -1],
        ] as const
      ).map(
        ([grip, side]): IAutoMovieModelSite<AutoMovieArchetypeWheelService.WheelAffordance> => ({
          id: grip,
          kind: "handle",
          at: {
            part: "tyre",
            axes: "model",
            offset: { x: size.width - size.shoulder, z: side * size.radius },
            facing: {
              out: { x: 0, y: 0, z: side },
              along: { x: 0, y: 1, z: 0 },
            },
          },
          grip: "hook",
          symmetry: "none",
          aperture: 2 * size.shoulder,
          length: 0.075,
        }),
      ),
    ],
  });
}
