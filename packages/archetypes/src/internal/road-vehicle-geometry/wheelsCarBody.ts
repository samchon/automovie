import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieAffordanceCoupling, IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeCar } from "../../vehicles/AutoMovieArchetypeCar";
import { CAR_RECIPE_STEER_STEP } from "./CAR_RECIPE_STEER_STEP";
import { ackermannCarRecipe } from "./ackermannCarRecipe";

import type { ICarBodyLayout } from "./ICarBodyLayout";

/**
 * The road wheels: each on a `knob` that spins it about its axle, the front
 * pair's knobs riding their steering, which follows the steering wheel by its
 * Ackermann angle (`AutoMovieArchetypeCar.ackermann`).
 * Parameter builder: The car under construction.
 * Parameter l: The layout.
 */
export function wheelsCarBody(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeCar.Affordance,
    AutoMovieArchetypeCar.Dimension
  >,
  l: ICarBodyLayout,
): void {
  const wheelbase: number = l.d.wheelbase!;
  const radius: number = l.d.wheelDiameter! / 2;
  const ratio: number = l.d.steeringRatio!;
  const lock: number = l.d.lockTurns! * 180;
  const track: number = 2 * (l.half - 0.08);
  for (const [name, x, z] of [
    ["front-left", 1, wheelbase / 2],
    ["front-right", -1, wheelbase / 2],
    ["rear-left", 1, -wheelbase / 2],
    ["rear-right", -1, -wheelbase / 2],
  ] as const) {
    const centre: IAutoMovieVector3 = AutoMovieEngineVector3.create(
      (x * track) / 2,
      radius,
      z,
    );
    builder.rod(
      `wheel-${name}`,
      radius,
      AutoMovieEngineVector3.create(x * (l.half - 0.18), radius, z),
      AutoMovieEngineVector3.create(x * (l.half + 0.02), radius, z),
      { color: TYRE, surface: "rubber" },
    );
    builder.box(
      `hub-${name}`,
      AutoMovieEngineVector3.create(0.01, radius * 1.6, 0.05),
      AutoMovieEngineVector3.create(x * (l.half + 0.025), radius, z),
      { color: METAL },
    );
    const steer: "frontLeftWheel" | "frontRightWheel" | null =
      name === "front-left"
        ? "frontLeftWheel"
        : name === "front-right"
          ? "frontRightWheel"
          : null;
    if (steer !== null) {
      function angle(steering: number): number {
        return ackermannCarRecipe(
          steering / ratio,
          wheelbase,
          (x * track) / 2,
        );
      }

      // Rows each side of straight, so straight ahead is a row and gives straight wheels exactly.
      const rows: number = Math.ceil(lock / ratio / CAR_RECIPE_STEER_STEP);
      builder.affordance({
        id: steer,
        kind: "wheel",
        frame: AutoMovieArchetypeFrame.facing(
          centre,
          AutoMovieEngineVector3.create(0, 1, 0),
          AutoMovieEngineVector3.create(0, 0, 1),
        ),
        extent: null,
        travel: ackermannCarRecipe(lock / ratio, wheelbase, track / 2),
        follows: {
          type: "table",
          id: "wheel",
          table: Array.from(
            { length: 2 * rows + 1 },
            (_: unknown, k: number): IAutoMovieAffordanceCoupling.IPoint => {
              const steering: number =
                k === 0
                  ? -lock
                  : k === 2 * rows
                    ? lock
                    : (lock * (k - rows)) / rows;
              return { leader: steering, follower: angle(steering) };
            },
          ),
        },
      });
    }
    builder.affordance({
      id: SPIN[name],
      kind: "knob",
      frame: AutoMovieArchetypeFrame.facing(
        centre,
        AutoMovieEngineVector3.create(1, 0, 0),
        AutoMovieEngineVector3.create(0, 1, 0),
      ),
      extent: null,
      travel: 360,
      parts: [`wheel-${name}`, `hub-${name}`],
      ...(steer === null ? {} : { rides: steer }),
    });
  }
}

/**
 * A tyre's colour.
 */
const TYRE: string = "#22262b";

/**
 * Bright metal's colour.
 */
const METAL: string = "#c9ccd1";

/**
 * Each road wheel's spin knob.
 */
const SPIN: Readonly<
  Record<
    "front-left" | "front-right" | "rear-left" | "rear-right",
    "frontLeftSpin" | "frontRightSpin" | "rearLeftSpin" | "rearRightSpin"
  >
> = {
  "front-left": "frontLeftSpin",
  "front-right": "frontRightSpin",
  "rear-left": "rearLeftSpin",
  "rear-right": "rearRightSpin",
};
