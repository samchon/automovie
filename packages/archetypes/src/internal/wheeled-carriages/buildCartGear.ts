import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeCart } from "../../vehicles/AutoMovieArchetypeCart";
import type { ICartGear } from "./ICartGear";
import { buildCartWheelPair } from "./buildCartWheelPair";

/**
 * Adds the running gear: the rear pair under the origin and a steering front
 * axle one wheelbase ahead, carrying a pole that pitches on the front axle
 * through `drawbarPitch`. The ±180 degree travel is a principal-angle chart,
 * not a measured limit.
 */
export function buildCartGear(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeCart.Affordance,
    AutoMovieArchetypeCart.Dimension
  >,
  d: Readonly<Partial<Record<AutoMovieArchetypeCart.Dimension, number>>>,
  gear: ICartGear,
): void {
  const wheelbase: number = d.wheelbase!;
  const front: number = d.frontWheelDiameter! / 2;
  buildCartWheelPair(builder, {
    track: gear.track,
    radius: d.wheelDiameter! / 2,
    spokes: gear.spokes[1],
    z: 0,
    prefix: "rear-",
    spins: ["rearLeftSpin", "rearRightSpin"],
    ...(gear.surface === undefined ? {} : { surface: gear.surface }),
  });
  const axle: string[] = buildCartWheelPair(builder, {
    track: gear.track,
    radius: front,
    spokes: gear.spokes[0],
    z: wheelbase,
    prefix: "front-",
    spins: ["frontLeftSpin", "frontRightSpin"],
    rides: "frontAxle",
    ...(gear.surface === undefined ? {} : { surface: gear.surface }),
  });
  const reach: number = Math.sqrt(gear.pole ** 2 - (front - gear.tip) ** 2);
  const tip: IAutoMovieVector3 = AutoMovieEngineVector3.create(
    0,
    gear.tip,
    wheelbase + reach,
  );
  builder.rod(
    "pole",
    0.04,
    AutoMovieEngineVector3.create(0, front, wheelbase),
    tip,
    { color: AutoMovieArchetypeCart.COLORS.wood },
  );
  builder.affordance({
    id: "frontAxle",
    kind: "wheel",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, front, wheelbase),
      AutoMovieEngineVector3.create(0, 1, 0),
      AutoMovieEngineVector3.create(0, 0, 1),
    ),
    extent: null,
    travel: gear.lock,
    parts: [...axle],
  });
  builder.affordance({
    id: "drawbarPitch",
    kind: "hinge",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, front, wheelbase),
      AutoMovieEngineVector3.create(1, 0, 0),
      AutoMovieEngineVector3.create(0, 1, 0),
    ),
    extent: null,
    travel: 180,
    reverse: 180,
    parts: ["pole"],
    rides: "frontAxle",
  });
  builder.affordance({
    id: "coupling",
    kind: "hook",
    frame: AutoMovieArchetypeFrame.upright(tip),
    extent: null,
    rides: "drawbarPitch",
  });
}
