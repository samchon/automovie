import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeCar } from "../../vehicles/land/AutoMovieArchetypeCar";
import { CAR_DARK_TRIM } from "./CAR_DARK_TRIM";
import { CAR_RECIPE_FOOT } from "./CAR_RECIPE_FOOT";
import type { CarEmission } from "./CarEmission";
import type { ICarBodyLayout } from "./ICarBodyLayout";

/** Floor contacts and the pedal on the driver's side. */
export function pedalsCarCabin(
  builder: AutoMovieArchetypeBuilder<AutoMovieArchetypeCar.Affordance, AutoMovieArchetypeCar.Dimension>,
  l: Pick<ICarBodyLayout, "reference" | "floor" | "heel" | "pedal" | "ball" | "d">,
  emission: CarEmission = "both",
): void {
  const parts: typeof builder | undefined = emission === "contacts"
    ? undefined
    : builder;
  const contacts: typeof builder | undefined = emission === "parts"
    ? undefined
    : builder;
  const sx: number = l.reference.x;
  const d: ICarBodyLayout["d"] = l.d;
  // A sole can bear on the modeled floor either side of the seat center.
  // Share the accelerator heel's longitudinal station in the front row.
  // The floor never travels, so these points bind no part.
  if (contacts !== undefined)
    for (const [id, x] of [
      ["driverLeftRest", sx + CAR_RECIPE_FOOT],
      ["passengerLeftRest", -sx + CAR_RECIPE_FOOT],
      ["passengerRightRest", -sx - CAR_RECIPE_FOOT],
    ] as const)
      contacts.affordance({
        id,
        kind: "surface",
        frame: AutoMovieArchetypeFrame.upright(
          AutoMovieCoreVector3.create(x, l.floor, l.heel.z),
        ),
        extent: null,
      });

  // The accelerator on the pedal plane at the ball of foot under the right foot; its plate faces the sole, out of the plane toward the seat.
  const slope: number = l.pedal * AutoMovieArchetypeUnits.DEGREE;
  const sole: IAutoMovieVector3 = AutoMovieCoreVector3.create(
    0,
    Math.cos(slope),
    -Math.sin(slope),
  );
  const at: IAutoMovieVector3 = AutoMovieCoreVector3.create(
    sx - CAR_RECIPE_FOOT,
    l.ball.y,
    l.ball.z,
  );
  parts?.box(
    "pedal-accelerator",
    AutoMovieCoreVector3.create(0.05, 0.01, 0.08),
    at,
    {
      color: CAR_DARK_TRIM,
      rotation: AutoMovieArchetypeFrame.facing(
        at,
        sole,
        AutoMovieCoreVector3.create(1, 0, 0),
      ).rotation,
    },
  );
  contacts?.affordance({
    id: "accelerator",
    kind: "pedal",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieCoreVector3.add(at, AutoMovieCoreVector3.scale(sole, 0.005)),
      sole,
      AutoMovieCoreVector3.create(1, 0, 0),
    ),
    extent: null,
    width: 0.05,
    depth: 0.08,
    travel: d.pedalTravel!,
    parts: ["pedal-accelerator"],
  });
}
