import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeWheelService } from "../../models/vehicles/land/AutoMovieArchetypeWheelService";
import { quantity } from "../authored-measures/quantity";
import { touching } from "../contact-surfaces/touching";
import { AXLE } from "../vehicle-structures/AXLE";
import { WHEEL_SERVICE_COLORS } from "./WHEEL_SERVICE_COLORS";
import { declareWheelServicePart } from "./declareWheelServicePart";

type Affordance = AutoMovieArchetypeWheelService.FastenerAffordance;
type Dimension = AutoMovieArchetypeWheelService.Dimension;

/**
 * A stem in a clamping flange with a hexagonal head, turning together on the
 * hub's axle. The flange reaches over the wheel's bore, so the wheel cannot
 * slide off the pilot under it.
 */
export function createWheelServiceFastener(
  params: AutoMovieArchetypeWheelService.IParams,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const paint = { ...WHEEL_SERVICE_COLORS, ...params.colors };
  const stemRadius = quantity("stemRadius");
  const clampRadius = quantity("clampRadius");
  const clampThickness = quantity("clampThickness");
  const fastenerRadius = quantity("fastenerRadius");
  const fastenerHead = quantity("fastenerHead");
  return declareWheelServicePart<Affordance>(params, {
    family: "wheelFastener",
    name: "wheel fastener",
    material: "steel",
    dimensions: [
      "boreRadius",
      "seatRadius",
      "stemRadius",
      "clampRadius",
      "clampThickness",
      "fastenerRadius",
      "fastenerHead",
    ],
    constraints: [
      {
        terms: { clampRadius: 1, boreRadius: -1 },
        minimum: 0.001,
        reason: "The clamping flange bears on the wheel round its bore.",
      },
      {
        terms: { seatRadius: 1, clampRadius: -1 },
        minimum: 0,
        reason: "The clamping flange lies on the wheel's flat seat.",
      },
      {
        terms: { fastenerRadius: 1, stemRadius: -1 },
        minimum: 0,
        reason: "The hex is wider than its stem.",
      },
      {
        terms: { clampRadius: 1, fastenerRadius: -1 },
        minimum: 0,
        reason: "The hex stands on the clamping flange.",
      },
    ],
    parts: [
      {
        id: "stem",
        shape: {
          type: "strut",
          radius: stemRadius,
          from: { part: null },
          to: { part: null, offset: { x: clampThickness } },
        },
        color: paint.stem,
        surface: "steel",
      },
      {
        id: "clamp",
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: clampRadius, inner: stemRadius },
            { y: clampThickness, outer: clampRadius, inner: stemRadius },
          ],
          segments: 24,
        },
        color: paint.clamp,
        surface: "steel",
      },
      {
        id: "head",
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: fastenerRadius },
            { y: fastenerHead, outer: fastenerRadius },
          ],
          segments: 6,
        },
        color: paint.hex,
        surface: "steel",
      },
    ],
    connections: [
      { parent: { part: null, ...AXLE }, child: { part: "clamp" } },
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
        carries: ["stem", "clamp", "head"],
      },
    ],
    sites: touching([
      { id: "mount", kind: "socket", at: { part: null, ...AXLE } },
      {
        id: "drive",
        kind: "socket",
        at: { part: "head", align: { y: "max" }, ...AXLE },
        radius: fastenerRadius,
      },
    ]),
  });
}
