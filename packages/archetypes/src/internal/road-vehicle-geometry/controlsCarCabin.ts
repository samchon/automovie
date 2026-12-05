import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeCar } from "../../vehicles/AutoMovieArchetypeCar";
import type { ICarBodyLayout } from "./ICarBodyLayout";
import { CAR_RECIPE_FOOT } from "./CAR_RECIPE_FOOT";

import { CAR_CABIN_METAL } from "./CAR_CABIN_METAL";

/**
 * The driver's controls: the steering wheel and the accelerator. The brake,
 * the gear lever, the mirror and the belt grip are not built until a source
 * places them.
 * Parameter builder: The car under construction.
 * Parameter l: The layout.
 */
export function controlsCarCabin(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeCar.Affordance,
    AutoMovieArchetypeCar.Dimension
  >,
  l: ICarBodyLayout,
): void {
  const d: Readonly<
    Partial<Record<AutoMovieArchetypeCar.Dimension, number>>
  > = l.d;
  const sx: number = l.reference.x;
  const tilt: number = d.steeringAngle! * AutoMovieArchetypeUnits.DEGREE;
  const axis: IAutoMovieVector3 = AutoMovieEngineVector3.create(
    0,
    Math.sin(tilt),
    -Math.cos(tilt),
  );
  const hub: IAutoMovieVector3 = l.wheel;
  builder.rod(
    "steering-rim",
    d.steeringDiameter! / 2,
    AutoMovieEngineVector3.subtract(
      hub,
      AutoMovieEngineVector3.scale(axis, 0.015),
    ),
    AutoMovieEngineVector3.add(
      hub,
      AutoMovieEngineVector3.scale(axis, 0.015),
    ),
    { color: DARK },
  );
  builder.rod(
    "steering-column",
    0.02,
    AutoMovieEngineVector3.subtract(
      hub,
      AutoMovieEngineVector3.scale(axis, 0.3),
    ),
    hub,
    { color: GREY },
  );
  builder.rod(
    "steering-spoke",
    0.008,
    AutoMovieEngineVector3.add(
      hub,
      AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.scale(axis, 0.02),
        AutoMovieEngineVector3.create(-d.steeringDiameter! / 2, 0, 0),
      ),
    ),
    AutoMovieEngineVector3.add(
      hub,
      AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.scale(axis, 0.02),
        AutoMovieEngineVector3.create(d.steeringDiameter! / 2, 0, 0),
      ),
    ),
    { color: CAR_CABIN_METAL },
  );
  builder.affordance({
    id: "wheel",
    kind: "wheel",
    frame: AutoMovieArchetypeFrame.facing(
      hub,
      axis,
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
    grip: "power",
    aperture: 0.03,
    radius: d.steeringDiameter! / 2,
    travel: d.lockTurns! * 180,
    parts: ["steering-rim", "steering-spoke"],
  });

  // The right grasp is on the rim and turns with the same column. The rim's
  // round section is wrapped alike from any side, like a rail.
  const rim: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    hub,
    AutoMovieEngineVector3.create(-d.steeringDiameter! / 2, 0, 0),
  );
  builder.affordance({
    id: "rightSteeringGrip",
    kind: "handle",
    symmetry: "round",
    frame: AutoMovieArchetypeFrame.facing(
      rim,
      axis,
      AutoMovieEngineVector3.cross(
        axis,
        AutoMovieEngineVector3.create(-1, 0, 0),
      ),
    ),
    extent: null,
    grip: "power",
    aperture: 0.03,
    rides: "wheel",
  });

  // A sole can bear on the modeled floor either side of the seat center.
  // Share the accelerator heel's longitudinal station in the front row.
  // The floor never travels, so these points bind no part.
  for (const [id, x] of [
    ["driverLeftRest", sx + CAR_RECIPE_FOOT],
    ["passengerLeftRest", -sx + CAR_RECIPE_FOOT],
    ["passengerRightRest", -sx - CAR_RECIPE_FOOT],
  ] as const)
    builder.affordance({
      id,
      kind: "surface",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(x, l.floor, l.heel.z),
      ),
      extent: null,
    });

  // The accelerator on the pedal plane at the ball of foot under the right foot; its plate faces the sole, out of the plane toward the seat.
  const slope: number = l.pedal * AutoMovieArchetypeUnits.DEGREE;
  const sole: IAutoMovieVector3 = AutoMovieEngineVector3.create(
    0,
    Math.cos(slope),
    -Math.sin(slope),
  );
  const at: IAutoMovieVector3 = AutoMovieEngineVector3.create(
    sx - CAR_RECIPE_FOOT,
    l.ball.y,
    l.ball.z,
  );
  builder.box(
    "pedal-accelerator",
    AutoMovieEngineVector3.create(0.05, 0.01, 0.08),
    at,
    {
      color: DARK,
      rotation: AutoMovieArchetypeFrame.facing(
        at,
        sole,
        AutoMovieEngineVector3.create(1, 0, 0),
      ).rotation,
    },
  );
  builder.affordance({
    id: "accelerator",
    kind: "pedal",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.add(
        at,
        AutoMovieEngineVector3.scale(sole, 0.005),
      ),
      sole,
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
    width: 0.05,
    depth: 0.08,
    travel: d.pedalTravel!,
    parts: ["pedal-accelerator"],
  });
}

/**
 * A dark trim's colour.
 */
const DARK: string = "#22262b";

/**
 * A grey trim's colour.
 */
const GREY: string = "#55595f";
