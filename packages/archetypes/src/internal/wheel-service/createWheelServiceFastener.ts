import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeWheelService } from "../../models/vehicles/land/AutoMovieArchetypeWheelService";
import { AXLE } from "../vehicle-structures/AXLE";
import { WHEEL_SERVICE_SIZE } from "./WHEEL_SERVICE_SIZE";
import { declareWheelServicePart } from "./declareWheelServicePart";

/** A stem with a hexagonal head that turn together on the hub's axle. */
export function createWheelServiceFastener(
  { id, location, mass }: AutoMovieArchetypeWheelService.IParams,
): IAutoMovieModelDeclaration<AutoMovieArchetypeWheelService.FastenerAffordance, "mass"> {
  const size: typeof WHEEL_SERVICE_SIZE = WHEEL_SERVICE_SIZE;
  return declareWheelServicePart<AutoMovieArchetypeWheelService.FastenerAffordance>({
    material: "steel",
    family: "wheelFastener",
    name: "wheel fastener",
    id, location, mass,
    parts: [
      {
        id: "stem",
        shape: {
          type: "strut",
          radius: 0.015,
          from: { part: null },
          to: { part: null, offset: { x: size.fastenerStem } },
        },
        color: "#777f86",
        surface: "steel",
      },
      {
        id: "head",
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: size.fastenerRadius },
            { y: size.fastenerHead, outer: size.fastenerRadius },
          ],
          segments: 6,
        },
        color: "#a5adb4",
        surface: "steel",
      },
    ],
    connections: [
      {
        parent: { part: "stem", align: { y: "max" }, ...AXLE },
        child: { part: "head" },
      },
    ],
    joints: [
      {
        id: "turn",
        kind: "crank",
        at: { part: null, ...AXLE },
        carries: ["stem", "head"],
      },
    ],
    sites: [
      { id: "mount", kind: "socket", at: { part: null, ...AXLE } },
      {
        id: "drive",
        kind: "socket",
        at: { part: "head", align: { y: "max" }, ...AXLE },
        radius: size.fastenerRadius,
      },
    ],
  });
}
