import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeCar } from "../../vehicles/land/AutoMovieArchetypeCar";
import { CAR_BRIGHT_METAL } from "./CAR_BRIGHT_METAL";
import { CAR_DARK_TRIM } from "./CAR_DARK_TRIM";
import { CAR_GREY_TRIM } from "./CAR_GREY_TRIM";
import type { CarEmission } from "./CarEmission";
import type { ICarBodyLayout } from "./ICarBodyLayout";

/** Steering column and its two hand contacts. */
export function steeringCarCabin(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeCar.Affordance,
    AutoMovieArchetypeCar.Dimension
  >,
  l: Pick<ICarBodyLayout, "wheel" | "d">,
  emission: CarEmission = "both",
): void {
  const parts: typeof builder | undefined = emission === "contacts"
    ? undefined
    : builder;
  const contacts: typeof builder | undefined = emission === "parts"
    ? undefined
    : builder;
  const d: Readonly<
    Partial<Record<AutoMovieArchetypeCar.Dimension, number>>
  > = l.d;
  const tilt: number = d.steeringAngle! * AutoMovieArchetypeUnits.DEGREE;
  const axis: IAutoMovieVector3 = AutoMovieCoreVector3.create(
    0,
    Math.sin(tilt),
    -Math.cos(tilt),
  );
  const hub: IAutoMovieVector3 = l.wheel;
  parts?.rod(
    "steering-rim",
    d.steeringDiameter! / 2,
    AutoMovieCoreVector3.subtract(hub, AutoMovieCoreVector3.scale(axis, 0.015)),
    AutoMovieCoreVector3.add(hub, AutoMovieCoreVector3.scale(axis, 0.015)),
    { color: CAR_DARK_TRIM },
  );
  parts?.rod(
    "steering-column",
    0.02,
    AutoMovieCoreVector3.subtract(hub, AutoMovieCoreVector3.scale(axis, 0.3)),
    hub,
    { color: CAR_GREY_TRIM },
  );
  parts?.rod(
    "steering-spoke",
    0.008,
    AutoMovieCoreVector3.add(
      hub,
      AutoMovieCoreVector3.add(
        AutoMovieCoreVector3.scale(axis, 0.02),
        AutoMovieCoreVector3.create(-d.steeringDiameter! / 2, 0, 0),
      ),
    ),
    AutoMovieCoreVector3.add(
      hub,
      AutoMovieCoreVector3.add(
        AutoMovieCoreVector3.scale(axis, 0.02),
        AutoMovieCoreVector3.create(d.steeringDiameter! / 2, 0, 0),
      ),
    ),
    { color: CAR_BRIGHT_METAL },
  );
  contacts?.affordance({
    id: "wheel",
    kind: "wheel",
    frame: AutoMovieArchetypeFrame.facing(
      hub,
      axis,
      AutoMovieCoreVector3.create(1, 0, 0),
    ),
    extent: null,
    grip: "power",
    aperture: 0.03,
    radius: d.steeringDiameter! / 2,
    travel: d.lockTurns! * 180,
    parts: ["steering-rim", "steering-spoke"],
  });

  if (contacts === undefined) return;
  // The right grasp is on the rim and turns with the same column. The rim's
  // round section is wrapped alike from any side, like a rail.
  const rim: IAutoMovieVector3 = AutoMovieCoreVector3.add(
    hub,
    AutoMovieCoreVector3.create(-d.steeringDiameter! / 2, 0, 0),
  );
  contacts?.affordance({
    id: "rightSteeringGrip",
    kind: "handle",
    symmetry: "round",
    frame: AutoMovieArchetypeFrame.facing(
      rim,
      axis,
      AutoMovieCoreVector3.cross(axis, AutoMovieCoreVector3.create(-1, 0, 0)),
    ),
    extent: null,
    grip: "power",
    aperture: 0.03,
    rides: "wheel",
  });

}
