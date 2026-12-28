import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeStageCarriage } from "../../models/weapons/AutoMovieArchetypeStageCarriage";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { rodPiece } from "../object-parts/rodPiece";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/** Thickness of the leg under the trail's end over the chassis's height, an estimate. */
const LEG: number = 0.25;

/**
 * A two-wheeled carriage on the ground at the origin under its axle, which stands on its wheels and
 * on a leg under the rear end of its chassis.
 */
export function declareStageCarriagePart(
  params: AutoMovieArchetypeStageCarriage.ICarriageParams,
): IAutoMoviePartAssembly {
  const { track, chassisWidth, chassisHeight, chassisLength, wheelRadius, wheelWidth } = params;
  const { shoulder = 0.01, chassisMatter = "wood", cradleMatter = "steel" } = params;
  const top: Measure = plus(wheelRadius, times(0.5, chassisHeight));
  const under: Measure = less(wheelRadius, times(0.5, chassisHeight));
  const rear: Measure = times(-0.5, chassisLength);
  const leg: Measure = times(LEG, chassisHeight);
  const reach: Measure = less(times(0.5, wheelWidth), shoulder);
  const wheels = [
    { name: "left", side: 0.5, part: params.leftWheel },
    { name: "right", side: -0.5, part: params.rightWheel },
  ] as const;
  /** Both wheels turn about the same way, forward on the ground. */
  const axle = (side: number): IObjectPart.IPlaced => ({
    at: [times(side, track), wheelRadius, 0],
    turn: OBJECT_TURNS.Y_TO_POS_X,
  });
  const face = (at: IObjectPart.Point, depth: Measure): IObjectPart.ISite => ({
    at,
    turn: OBJECT_TURNS.Y_TO_NEG_Z,
    surface: { type: "rectangle", width: chassisWidth, depth },
  });
  return declareObjectPart({
    ...(params.kg !== undefined ? { kg: params.kg } : {}),
    pieces: {
      chassis: boxPiece([chassisWidth, chassisHeight, chassisLength], {
        matter: chassisMatter,
        at: [0, wheelRadius, 0],
      }),
      leg: boxPiece([chassisWidth, under, leg], {
        matter: chassisMatter,
        at: [0, times(0.5, under), plus(rear, times(0.5, leg))],
      }),
      ...Object.fromEntries(
        wheels.map(({ name, side }): [string, IObjectPart.IPiece] => {
          // An arm of the axle, from the side of the chassis through the wheel.
          const arm: Measure = times(0.5, less(plus(track, wheelWidth), chassisWidth));
          return [
            `${name}Arm`,
            rodPiece(params.axleRadius, arm, {
              matter: "steel",
              at: [times(2 * side, times(0.5, plus(chassisWidth, arm))), wheelRadius, 0],
              turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
            }),
          ];
        }),
      ),
      cradle: boxPiece([chassisWidth, params.cradleHeight, params.cradleLength], {
        matter: cradleMatter,
        on: "elevation",
        at: [0, plus(top, times(0.5, params.cradleHeight)), 0],
        ...(params.cradleKg !== undefined ? { kg: params.cradleKg } : {}),
      }),
    },
    moves: {
      ...Object.fromEntries(
        wheels.map(({ name, side }): [string, IObjectPart.IMove] => [
          `${name}Spin`,
          { type: "hinge", ...axle(side), range: "endless" },
        ]),
      ),
      elevation: {
        type: "hinge",
        at: [0, top, 0],
        turn: OBJECT_TURNS.Y_TO_NEG_X,
        range: params.elevationRange,
      },
    },
    components: {
      ...Object.fromEntries(
        wheels.map(({ name, side, part }): [string, IObjectPart.IComponent] => [
          `${name}Wheel`,
          { part, ...axle(side), on: `${name}Spin`, sites: { [`${name}Rim`]: "rim" } },
        ]),
      ),
      ...(params.displayTrim !== undefined
        ? { displayTrim: { part: params.displayTrim, at: [0, top, times(0.5, chassisLength)] } }
        : {}),
    },
    ports: {
      propMount: { at: [0, plus(top, params.cradleHeight), 0], on: "elevation" },
    },
    sites: {
      trailGrip: { ...face([0, wheelRadius, rear], chassisHeight), matter: chassisMatter },
      elevatingGrip: {
        ...face(
          [0, plus(top, times(0.5, params.cradleHeight)), times(-0.5, params.cradleLength)],
          params.cradleHeight,
        ),
        on: "elevation",
        matter: cradleMatter,
      },
    },
    bands: Object.fromEntries(
      wheels.map(({ name }): [string, IObjectPart.IBand] => [
        `${name}Road`,
        {
          on: `${name}Spin`,
          radius: wheelRadius,
          interval: [times(-1, reach), reach],
          matter: params.treadMatter ?? "iron",
        },
      ]),
    ),
  });
}
