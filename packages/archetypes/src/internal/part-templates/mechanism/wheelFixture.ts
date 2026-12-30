import { AutoMovieArchetypeWheelModule } from "../../../models/vehicles/land/AutoMovieArchetypeWheelModule";
import type { IPartFixture } from "./IPartFixture";
import type { IWheelFixture } from "./IWheelFixture";
import { facing } from "./facing";
import { minus } from "./minus";
import { times } from "./times";

/**
 * A wheel that turns without end about the model's `+X` on either side, so that a positive turn
 * rolls the thing ahead.
 *
 * Its port `<name>Mark` lies on the tread, at rest straight before the axle.
 */
export function wheelFixture(wheel: IWheelFixture): Readonly<Record<string, IPartFixture>> {
  const { name, on, centre, radius, width, kg, spokes, material = "rubber", drive } = wheel;
  const [x, y, z] = centre;
  return {
    [name]: {
      part:
        spokes === undefined
          ? AutoMovieArchetypeWheelModule.tyre({ radius, width, material, weight: { type: "measured", kg } })
          : AutoMovieArchetypeWheelModule.spokedRing({
              outerRadius: radius,
              innerRadius: times(0.88, radius),
              hubRadius: times(0.16, radius),
              thickness: width,
              spokeSize: times(0.6, width),
              spokes,
            }),
      ...(on === undefined ? {} : { on }),
      port: "seat",
      by: {
        type: "hinge",
        at: [minus(x, times(0.5, width)), y, z],
        turn: facing("+x", "+z"),
        range: "endless",
        ...(drive === undefined ? {} : { drive }),
      },
      ports: { [`${name}Mark`]: "mark" },
      tread: { port: "tread", radius, width, material },
    },
  };
}
