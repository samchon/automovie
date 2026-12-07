import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeCart } from "../../vehicles/AutoMovieArchetypeCart";
import { UP } from "../world-axes/UP";
import type { ICartWheelPair } from "./ICartWheelPair";

/**
 * Adds a pair of road wheels on one axle, each a spoked disc spinning on a
 * `knob` about the axle, and returns the ids of the parts that turn with the
 * axle and no knob binds.
 */
export function buildCartWheelPair(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeCart.Affordance,
    AutoMovieArchetypeCart.Dimension
  >,
  pair: ICartWheelPair,
): string[] {
  const { track, radius, z, prefix } = pair;
  const axle: string = `${prefix}axle`;
  builder.rod(
    axle,
    0.03,
    AutoMovieEngineVector3.create(-track / 2, radius, z),
    AutoMovieEngineVector3.create(track / 2, radius, z),
    {
      color: AutoMovieArchetypeCart.COLORS.metal,
    },
  );
  for (const [k, side, sign] of [
    [0, "left", 1],
    [1, "right", -1],
  ] as const) {
    const centre: IAutoMovieVector3 = AutoMovieEngineVector3.create(
      (sign * track) / 2,
      radius,
      z,
    );
    const wheel: string = `${prefix}wheel-${side}`;
    const parts: string[] = [wheel];
    builder.rod(
      wheel,
      radius,
      AutoMovieEngineVector3.create(centre.x - 0.03, radius, z),
      AutoMovieEngineVector3.create(centre.x + 0.03, radius, z),
      {
        color: AutoMovieArchetypeCart.COLORS.wood,
        density: 0.2,
        ...(pair.surface === undefined ? {} : { surface: pair.surface }),
      },
    );
    for (let n: number = 0; n < pair.spokes / 2; n++) {
      const angle: number = (2 * Math.PI * n) / pair.spokes;
      const along: IAutoMovieVector3 = AutoMovieEngineVector3.create(
        0,
        Math.cos(angle) * radius,
        Math.sin(angle) * radius,
      );
      const hub: IAutoMovieVector3 = AutoMovieEngineVector3.create(
        centre.x + sign * 0.035,
        radius,
        z,
      );
      const spoke: string = `${prefix}spoke-${side}-${n}`;
      builder.rod(
        spoke,
        0.012,
        AutoMovieEngineVector3.subtract(hub, along),
        AutoMovieEngineVector3.add(hub, along),
        { color: AutoMovieArchetypeCart.COLORS.paint },
      );
      parts.push(spoke);
    }
    builder.affordance({
      id: pair.spins[k],
      kind: "knob",
      frame: AutoMovieArchetypeFrame.facing(
        centre,
        AutoMovieEngineVector3.create(1, 0, 0),
        UP,
      ),
      extent: null,
      travel: 360,
      parts,
      ...(pair.rides === undefined ? {} : { rides: pair.rides }),
    });
  }
  return [axle];
}
