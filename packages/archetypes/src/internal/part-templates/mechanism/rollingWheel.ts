import type { IPartMember } from "./IPartMember";
import type { ISpokedWheelForm } from "./ISpokedWheelForm";
import { facing } from "./facing";
import { minus } from "./minus";
import { plus } from "./plus";
import { spokedWheel } from "./spokedWheel";
import { times } from "./times";

/**
 * A spoked wheel that turns without end about the model's `+X` on either side, so that a positive
 * turn rolls the thing ahead.
 *
 * Its port `<name>Mark` lies on the tread, at rest straight before the axle, and it rolls by the
 * band `<name>Road`.
 *
 * @param name The joint by which it turns.
 * @param wheel Its place, its sizes and what it is made of, whose tyre meets the ground.
 * @param on The member that carries it. Absent, `body`.
 */
export function rollingWheel(
  name: string,
  wheel: ISpokedWheelForm,
  on?: string,
): Readonly<Record<string, IPartMember>> {
  const { centre, radius, build, materials } = wheel;
  const [x, y, z] = centre;
  const turn = facing("+x", "+z");
  return {
    [name]: {
      ...(on === undefined ? {} : { on }),
      joint: { type: "hinge", at: centre, turn, range: "endless" },
      solids: spokedWheel("x", wheel),
      ports: { [`${name}Mark`]: { at: [x, y, plus(z, radius)], turn } },
      treads: {
        [`${name}Road`]: {
          at: [minus(x, times(0.5, build.width)), y, z],
          turn,
          radius,
          width: build.width,
          material: materials.tyre,
        },
      },
    },
  };
}
