import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeWheelService } from "../../models/vehicles/land/AutoMovieArchetypeWheelService";
import { AXLE } from "../vehicle-structures/AXLE";
import { WHEEL_SERVICE_SIZE } from "./WHEEL_SERVICE_SIZE";
import { declareWheelServicePart } from "./declareWheelServicePart";

/** Authored distance of the bar's axis from the tyre's outward face, metres. */
const TYRE_CLEARANCE: number = 0.045;

/** A socket with a hexagonal recess on a cranked bar. */
export function createWheelServiceWrench(
  { id, location, mass }: AutoMovieArchetypeWheelService.IParams,
): IAutoMovieModelDeclaration<AutoMovieArchetypeWheelService.WrenchAffordance, "mass"> {
  const size: typeof WHEEL_SERVICE_SIZE = WHEEL_SERVICE_SIZE;
  const bore: number = size.fastenerRadius + size.socketClearance;
  // The bar stands clear of the tyre's outward face when both drives mate.
  const elbow: number =
    size.width - size.pilotLength - size.fastenerStem - size.fastenerHead + TYRE_CLEARANCE;
  return declareWheelServicePart<AutoMovieArchetypeWheelService.WrenchAffordance>({
    family: "lugWrench",
    name: "socket wrench",
    id, location, mass,
    parts: [
      {
        id: "socket-wall",
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: size.socketOuterRadius, inner: bore },
            { y: size.fastenerHead, outer: size.socketOuterRadius, inner: bore },
          ],
          segments: 6,
        },
        color: "#8a939c",
        surface: "steel",
      },
      {
        id: "socket-back",
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: size.socketOuterRadius },
            { y: 0.008, outer: size.socketOuterRadius },
          ],
          segments: 6,
        },
        color: "#8a939c",
        surface: "steel",
      },
      {
        id: "extension",
        shape: {
          type: "strut",
          radius: 0.011,
          from: { part: "socket-back", align: { y: "max" } },
          to: { part: null, offset: { x: elbow } },
        },
        color: "#a0a8b1",
        surface: "steel",
      },
      {
        id: "bar",
        shape: {
          type: "strut",
          radius: 0.013,
          // Up from the extension's end.
          from: { part: "extension", align: { y: "max" } },
          to: {
            part: "extension",
            align: { y: "max" },
            axes: "model",
            offset: { y: 0.25 },
          },
          round: true,
        },
        color: "#455261",
        surface: "steel",
      },
    ],
    connections: [
      {
        parent: { part: null, ...AXLE },
        child: { part: "socket-wall", align: { y: "max" } },
      },
      { parent: { part: null, ...AXLE }, child: { part: "socket-back" } },
    ],
    sites: [
      {
        id: "drive",
        kind: "socket",
        at: { part: "socket-back", ...AXLE },
        radius: bore,
      },
      {
        id: "grip",
        kind: "handle",
        materialPart: "bar",
        at: {
          part: "extension",
          align: { y: "max" },
          axes: "model",
          offset: { y: 0.185 },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "power",
        symmetry: "round",
        aperture: 0.026,
        length: 0.095,
      },
    ],
  });
}
