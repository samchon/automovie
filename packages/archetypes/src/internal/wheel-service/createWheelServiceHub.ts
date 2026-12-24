import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeWheelService } from "../../models/vehicles/land/AutoMovieArchetypeWheelService";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { AXLE } from "../vehicle-structures/AXLE";
import { declareWheelServicePart } from "./declareWheelServicePart";

type Affordance = AutoMovieArchetypeWheelService.HubAffordance;
type Dimension = AutoMovieArchetypeWheelService.Dimension;

/** A fixed carrier with the concentric flange and pilot a wheel seats on. */
export function createWheelServiceHub(
  params: AutoMovieArchetypeWheelService.IParams,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const axle = { part: null, offset: { y: quantity("radius") } } as const;
  const pilotRadius = quantity("pilotRadius");
  return declareWheelServicePart<Affordance>(params, {
    family: "wheelHub",
    name: "wheel hub",
    material: "steel",
    dimensions: [
      "radius",
      "seatThickness",
      "boreRadius",
      "pilotRadius",
      "pilotLength",
      "flangeRadius",
      "flangeThickness",
      "carrierLength",
      "carrierDrop",
      "carrierDepth",
    ],
    constraints: [
      {
        terms: { boreRadius: 1, pilotRadius: -1 },
        minimum: 0,
        reason: "The wheel's bore slides over the pilot.",
      },
      {
        terms: { seatThickness: 1, pilotLength: -1 },
        minimum: 0,
        reason:
          "The pilot ends within the wheel's seat, so the fastener bears on the wheel.",
      },
      {
        terms: { flangeRadius: 1, boreRadius: -1 },
        minimum: 0.001,
        reason: "The flange bears on the wheel round its bore.",
      },
      {
        terms: { radius: 1, carrierDrop: -1 },
        minimum: 0,
        reason: "The carrier hangs above the floor.",
      },
    ],
    parts: [
      {
        id: "carrier",
        shape: {
          type: "box",
          width: quantity("carrierLength"),
          height: scaled(2, quantity("carrierDrop")),
          depth: quantity("carrierDepth"),
        },
        color: "#505761",
        surface: "steel",
      },
      {
        id: "flange",
        shape: {
          type: "strut",
          radius: quantity("flangeRadius"),
          from: { part: "carrier", align: { x: "max" } },
          to: axle,
        },
        color: "#808994",
        surface: "steel",
      },
      {
        id: "pilot",
        shape: {
          type: "strut",
          radius: pilotRadius,
          // Out of the flange's face along the axle.
          from: { part: "flange", align: { y: "max" } },
          to: {
            part: "flange",
            align: { y: "max" },
            axes: "model",
            offset: { x: quantity("pilotLength") },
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
          offset: {
            x: scaled(-1, quantity("flangeThickness")),
            y: quantity("radius"),
          },
        },
        child: { part: "carrier", align: { x: "max" } },
      },
    ],
    sites: touching([
      {
        id: "mount",
        kind: "socket",
        at: { part: "flange", align: { y: "max" }, ...AXLE },
        radius: pilotRadius,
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
    ]),
  });
}
