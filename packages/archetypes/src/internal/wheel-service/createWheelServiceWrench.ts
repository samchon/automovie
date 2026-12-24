import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeWheelService } from "../../models/vehicles/land/AutoMovieArchetypeWheelService";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { AXLE } from "../vehicle-structures/AXLE";
import { WHEEL_SERVICE_COLORS } from "./WHEEL_SERVICE_COLORS";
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
  params: AutoMovieArchetypeWheelService.IParams,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const paint = { ...WHEEL_SERVICE_COLORS, ...params.colors };
  const fastenerHead = quantity("fastenerHead");
  const socketOuterRadius = quantity("socketOuterRadius");
  const socketBack = quantity("socketBack");
  const barRadius = quantity("barRadius");
  const bore = sum(quantity("fastenerRadius"), quantity("socketClearance"));
  // Only their places are read, so the mass handed to them weighs nothing.
  const { location, mass, sizes } = params;
  const met: AutoMovieArchetypeWheelService.IParams = { location, mass, sizes };
  return declareWheelServicePart<Affordance>(params, {
    family: "lugWrench",
    name: "socket wrench",
    material: "steel",
    dimensions: [
      "clampRadius",
      "fastenerRadius",
      "fastenerHead",
      "socketClearance",
      "socketOuterRadius",
      "socketBack",
      "extensionRadius",
      "barRadius",
      "barLength",
      "barStandoff",
      "gripPlace",
      "gripLength",
    ],
    constraints: [
      {
        terms: { socketOuterRadius: 1, fastenerRadius: -1, socketClearance: -1 },
        minimum: 0.001,
        reason: "The socket has a wall round its recess.",
      },
      {
        terms: { socketOuterRadius: 1, extensionRadius: -1 },
        minimum: 0,
        reason: "The extension stands on the socket's bottom.",
      },
      {
        terms: { barLength: 1, gripPlace: -1, gripLength: -0.5 },
        minimum: 0,
        reason: "The hand's place ends on the bar.",
      },
      {
        terms: { gripPlace: 1, gripLength: -0.5, extensionRadius: -1 },
        minimum: 0,
        reason: "The hand's place starts beside the extension.",
      },
    ],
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
            { y: 0, outer: socketOuterRadius, inner: bore },
            { y: fastenerHead, outer: socketOuterRadius, inner: bore },
          ],
          segments: 6,
        },
        color: paint.socket,
        surface: "steel",
      },
      {
        id: "socket-back",
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: socketOuterRadius },
            { y: socketBack, outer: socketOuterRadius },
          ],
          segments: 6,
        },
        color: paint.socket,
        surface: "steel",
      },
      {
        id: "extension",
        shape: {
          type: "strut",
          radius: quantity("extensionRadius"),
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
                  offset: { x: quantity("barStandoff") },
                  ...AXLE,
                },
              },
            },
          },
        },
        color: paint.extension,
        surface: "steel",
      },
      {
        id: "bar",
        shape: {
          type: "strut",
          radius: barRadius,
          // Up from the extension's end.
          from: { part: "extension", align: { y: "max" } },
          to: {
            part: "extension",
            align: { y: "max" },
            axes: "model",
            offset: { y: quantity("barLength") },
          },
          round: true,
        },
        color: paint.bar,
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
    sites: touching([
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
          offset: { y: quantity("gripPlace") },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "power",
        symmetry: "round",
        aperture: scaled(2, barRadius),
        length: quantity("gripLength"),
      },
    ]),
  });
}
type Affordance = AutoMovieArchetypeWheelService.WrenchAffordance;

type Dimension = AutoMovieArchetypeWheelService.Dimension;
