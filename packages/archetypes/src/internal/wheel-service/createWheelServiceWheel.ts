import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelSite,
} from "@automovie/interface";

import { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypeWheelService } from "../../models/vehicles/land/AutoMovieArchetypeWheelService";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { touching } from "../contact-surfaces/touching";
import { AXLE } from "../vehicle-structures/AXLE";
import { WHEEL_SERVICE_COLORS } from "./WHEEL_SERVICE_COLORS";
import { declareWheelServicePart } from "./declareWheelServicePart";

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
  const model = declareWheelServicePart<Affordance>({ ...params, detail: "low" }, {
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
        minimum: 0,
        open: "minimum",
        reason: "The tyre's wall stands on the rim.",
      },
      {
        terms: { width: 1, shoulder: -2 },
        minimum: 0,
        open: "minimum",
        reason: "The tread lies between the tyre's two shoulders.",
      },
      {
        terms: { rimRadius: 1, seatRadius: -1 },
        minimum: 0,
        open: "minimum",
        reason: "The rim's disc lies round the seat.",
      },
      {
        terms: { seatRadius: 1, boreRadius: -1 },
        minimum: 0,
        open: "minimum",
        reason: "The seat lies round the bore.",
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
    rig: { symmetries: sidesAlike([["leftGrip", "rightGrip"]], "z") },
    sites: touching([
      {
        id: "mount",
        at: { part: null, offset: { y: radius }, ...AXLE },
        radius: boreRadius,
      },
      ...(
        [
          ["leftGrip", 1],
          ["rightGrip", -1],
        ] as const
      ).map(
        ([grip, side]): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelSite<Affordance>,
          Dimension
        > => ({
          id: grip,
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
          symmetry: "none",
          aperture: scaled(2, shoulder),
          length: quantity("wheelGripLength"),
        }),
      ),
    ]),
  });
  if (params.detail !== "high") return model;
  // The rain channels lie wholly between the shoulders, even on a narrow tyre.
  const treadWidth = difference(width, scaled(2, shoulder));
  const level = (share: IAutoMovieModelDeclaration.IArithmetic<never>) => sum(shoulder, scaled(share, treadWidth));
  const groove = difference(radius, scaled(0.25, shoulder));
  const lip = quantity("rimDepth");
  const span = difference(rimRadius, seatRadius);
  const edge = difference(rimRadius, scaled(0.08, span));
  const centre = difference(rimRadius, scaled(0.34, span));
  return AutoMovieArchetypeDetail.apply(model, { detail: params.detail, drawings: [
    { part: "tyre", form: { type: "revolve", profile: [
      { x: rimRadius, y: 0 }, { x: tread, y: 0 },
      { x: difference(radius, scaled(0.3, shoulder)), y: scaled(0.3, shoulder) },
      { x: radius, y: shoulder },
      ...[0.2, 0.4, 0.6, 0.8].flatMap((at) => [
        { x: radius, y: level(difference<never>(at, 0.03)) }, { x: groove, y: level(difference<never>(at, 0.02)) },
        { x: groove, y: level(sum<never>(at, 0.02)) }, { x: radius, y: level(sum<never>(at, 0.03)) },
      ]),
      { x: radius, y: difference(width, shoulder) },
      { x: difference(radius, scaled(0.3, shoulder)), y: difference(width, scaled(0.3, shoulder)) },
      { x: tread, y: width }, { x: rimRadius, y: width }, { x: rimRadius, y: 0 },
    ] } },
    { part: "rim", form: { type: "revolve", profile: [
      { x: seatRadius, y: 0 }, { x: rimRadius, y: 0 }, { x: rimRadius, y: lip },
      { x: edge, y: lip }, { x: edge, y: scaled(0.82, lip) },
      { x: centre, y: scaled(0.67, lip) }, { x: seatRadius, y: seatThickness }, { x: seatRadius, y: 0 },
    ] } },
  ] });
}
type Affordance = AutoMovieArchetypeWheelService.WheelAffordance;

type Dimension = AutoMovieArchetypeWheelService.Dimension;
