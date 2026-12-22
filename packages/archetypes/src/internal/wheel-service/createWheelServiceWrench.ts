import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeWheelService } from "../../models/vehicles/land/AutoMovieArchetypeWheelService";
import { AXLE } from "../vehicle-structures/AXLE";
import { WHEEL_SERVICE_SIZE } from "./WHEEL_SERVICE_SIZE";
import { createWheelServiceFastener } from "./createWheelServiceFastener";
import { createWheelServiceHub } from "./createWheelServiceHub";
import { createWheelServiceWheel } from "./createWheelServiceWheel";
import { declareWheelServicePart } from "./declareWheelServicePart";

/**
 * A socket with a hexagonal recess on a cranked bar.
 *
 * The fastener, the hub and the wheel stand where the wrench finds them, only to
 * be measured from: the compiled wrench has none of them.
 */
export function createWheelServiceWrench(
  { id, location, mass }: AutoMovieArchetypeWheelService.IParams,
): IAutoMovieModelDeclaration<AutoMovieArchetypeWheelService.WrenchAffordance, "mass"> {
  const size: typeof WHEEL_SERVICE_SIZE = WHEEL_SERVICE_SIZE;
  const bore: number = size.fastenerRadius + size.socketClearance;
  // Only their places are read, so the mass handed to them weighs nothing.
  const met = { location, mass } as const;
  return declareWheelServicePart<AutoMovieArchetypeWheelService.WrenchAffordance>({
    material: "steel",
    family: "lugWrench",
    name: "socket wrench",
    id, location, mass,
    parts: [
      {
        id: "fastener",
        envelope: true,
        shape: { type: "assembly", model: createWheelServiceFastener(met) },
      },
      {
        id: "hub",
        envelope: true,
        shape: { type: "assembly", model: createWheelServiceHub(met) },
      },
      {
        id: "wheel",
        envelope: true,
        shape: { type: "assembly", model: createWheelServiceWheel(met) },
      },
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
          // Out along the axle until the bar stands off the tyre's outward face.
          to: {
            part: null,
            cast: {
              from: { part: "socket-back", align: { y: "max" } },
              stop: {
                plane: {
                  part: { path: ["wheel", "tyre"] },
                  // The tyre is many cells, so its axes are the wheel's: outward is +X.
                  align: { x: "max" },
                  offset: { x: size.barStandoff },
                  ...AXLE,
                },
              },
            },
          },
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
      // The drive bears on the fastener's, and each seat holds the next model.
      {
        parent: { part: null, ...AXLE },
        child: { part: "fastener", contact: "drive" },
      },
      {
        parent: { part: "fastener", contact: "mount" },
        child: { part: "hub", contact: "fastenerMount" },
      },
      {
        parent: { part: "hub", contact: "mount" },
        child: { part: "wheel", contact: "mount" },
      },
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
