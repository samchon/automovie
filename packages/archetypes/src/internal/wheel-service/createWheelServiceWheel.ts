import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeWheelService } from "../../models/vehicles/land/AutoMovieArchetypeWheelService";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { AXLE } from "../vehicle-structures/AXLE";
import { WHEEL_SERVICE_COLORS } from "./WHEEL_SERVICE_COLORS";
import { declareWheelServicePart } from "./declareWheelServicePart";

type Affordance = AutoMovieArchetypeWheelService.WheelAffordance;
type Dimension = AutoMovieArchetypeWheelService.Dimension;

/**
 * Flat sides of the wheel's rings, a multiple of four, so that a corner lies on
 * the floor and one under each grip.
 *
 * @todo The wheel touches the floor at one corner of a flat-sided ring, because
 *   the engine has no exact round surface. A ring whose collider is the round
 *   surface itself replaces this count's part in the contact.
 */
const SEGMENTS: number = 24;

/** A tyre on a rim whose flat seat and bore fit the hub's flange and pilot. */
export function createWheelServiceWheel(
  params: AutoMovieArchetypeWheelService.IParams,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const paint = { ...WHEEL_SERVICE_COLORS, ...params.colors };
  const radius = quantity("radius");
  const width = quantity("width");
  const shoulder = quantity("shoulder");
  const rimRadius = quantity("rimRadius");
  const seatRadius = quantity("seatRadius");
  const seatThickness = quantity("seatThickness");
  const boreRadius = quantity("boreRadius");
  const tread = difference(radius, shoulder);
  return declareWheelServicePart<Affordance>(params, {
    family: "serviceWheel",
    name: "detachable wheel",
    material: "composite",
    rests: "rubber",
    dimensions: [
      "radius",
      "width",
      "shoulder",
      "rimRadius",
      "rimDepth",
      "seatRadius",
      "seatThickness",
      "wheelGripLength",
      "boreRadius",
    ],
    constraints: [
      {
        terms: { radius: 1, shoulder: -1, rimRadius: -1 },
        minimum: 0.001,
        reason: "The tyre's wall stands on the rim.",
      },
      {
        terms: { width: 1, shoulder: -2 },
        minimum: 0.001,
        reason: "The tread lies between the tyre's two shoulders.",
      },
      {
        terms: { rimRadius: 1, seatRadius: -1 },
        minimum: 0.001,
        reason: "The rim's disc lies round the seat.",
      },
      {
        terms: { seatRadius: 1, boreRadius: -1 },
        minimum: 0.001,
        reason: "The seat lies round the bore.",
      },
      {
        terms: { width: 1, rimDepth: -1 },
        minimum: 0,
        reason: "The rim lies within the tyre's width.",
      },
    ],
    parts: [
      {
        id: "tyre",
        shape: {
          type: "ring",
          profile: [
            { x: rimRadius, y: 0 },
            { x: tread, y: 0 },
            { x: radius, y: shoulder },
            { x: radius, y: difference(width, shoulder) },
            { x: tread, y: width },
            { x: rimRadius, y: width },
          ],
          segments: SEGMENTS,
        },
        color: paint.tyre,
        surface: "rubber",
        density: MATERIAL_DENSITIES.rubber,
      },
      {
        id: "rim",
        shape: {
          type: "ring",
          profile: [
            { x: seatRadius, y: 0 },
            { x: rimRadius, y: 0 },
            { x: rimRadius, y: quantity("rimDepth") },
            { x: seatRadius, y: seatThickness },
          ],
          segments: SEGMENTS,
        },
        color: paint.rim,
        surface: "steel",
        density: MATERIAL_DENSITIES.steel,
      },
      {
        id: "seat",
        shape: {
          type: "ring",
          profile: [
            { x: boreRadius, y: 0 },
            { x: seatRadius, y: 0 },
            { x: seatRadius, y: seatThickness },
            { x: boreRadius, y: seatThickness },
          ],
          segments: SEGMENTS,
        },
        color: paint.rim,
        surface: "steel",
        density: MATERIAL_DENSITIES.steel,
      },
    ],
    connections: ["tyre", "rim", "seat"].map((part) => ({
      parent: { part: null, offset: { y: radius }, ...AXLE },
      child: { part },
    })),
    sites: touching([
      {
        id: "mount",
        kind: "socket",
        at: { part: null, offset: { y: radius }, ...AXLE },
        radius: boreRadius,
      },
      ...(
        [
          ["gripLeft", 1],
          ["gripRight", -1],
        ] as const
      ).map(
        ([grip, side]): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelSite<Affordance>,
          Dimension
        > => ({
          id: grip,
          kind: "handle",
          at: {
            part: "tyre",
            axes: "model",
            offset: {
              x: difference(width, shoulder),
              z: scaled(side, radius),
            },
            facing: {
              out: { x: 0, y: 0, z: side },
              along: { x: 0, y: 1, z: 0 },
            },
          },
          grip: "hook",
          symmetry: "none",
          aperture: scaled(2, shoulder),
          length: quantity("wheelGripLength"),
        }),
      ),
    ]),
  });
}
