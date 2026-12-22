import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeWheelService } from "../../models/vehicles/land/AutoMovieArchetypeWheelService";
import { AXLE } from "../vehicle-structures/AXLE";
import { WHEEL_SERVICE_SIZE } from "./WHEEL_SERVICE_SIZE";
import { declareWheelServicePart } from "./declareWheelServicePart";

/** A fixed carrier with the concentric flange and pilot a wheel seats on. */
export function createWheelServiceHub(
  { id, location, mass }: AutoMovieArchetypeWheelService.IParams,
): IAutoMovieModelDeclaration<AutoMovieArchetypeWheelService.HubAffordance, "mass"> {
  const size: typeof WHEEL_SERVICE_SIZE = WHEEL_SERVICE_SIZE;
  return declareWheelServicePart<AutoMovieArchetypeWheelService.HubAffordance>({
    material: "steel",
    family: "wheelHub",
    name: "wheel hub",
    id, location, mass,
    parts: [
      {
        id: "carrier",
        shape: {
          type: "box",
          width: size.carrierFront - size.carrierBack,
          height: 2 * size.carrierDrop,
          depth: 0.16,
        },
        color: "#505761",
        surface: "steel",
      },
      {
        id: "flange",
        shape: {
          type: "strut",
          radius: 0.129,
          from: { part: "carrier", align: { x: "max" } },
          to: { part: null, offset: { y: size.radius } },
        },
        color: "#808994",
        surface: "steel",
      },
      {
        id: "pilot",
        shape: {
          type: "strut",
          radius: size.pilotRadius,
          // Out of the flange's face along the axle.
          from: { part: "flange", align: { y: "max" } },
          to: {
            part: "flange",
            align: { y: "max" },
            axes: "model",
            offset: { x: size.pilotLength },
          },
        },
        color: "#a1abb4",
        surface: "steel",
      },
    ],
    connections: [
      {
        parent: {
          part: null,
          offset: { x: size.carrierBack, y: size.radius },
        },
        child: { part: "carrier", align: { x: "min" } },
      },
    ],
    sites: [
      {
        id: "mount",
        kind: "socket",
        at: { part: "flange", align: { y: "max" }, ...AXLE },
        radius: size.pilotRadius,
      },
      {
        id: "fastenerMount",
        kind: "socket",
        at: { part: "pilot", align: { y: "max" }, ...AXLE },
      },
      {
        id: "liftPoint",
        kind: "socket",
        at: {
          part: "carrier",
          align: { y: "min" },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
    ],
  });
}
