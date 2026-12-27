import { AutoMovieArchetypePart as A } from "../../../models/core/AutoMovieArchetypePart";
import type { IPartFixture } from "../mechanism/IPartFixture";
import type { IPartJoint } from "../mechanism/IPartJoint";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";
import { heft } from "../mechanism/heft";
import { times } from "../mechanism/times";
import { turning } from "../mechanism/turning";
import { partPort } from "../partPort";

/**
 * The equal blades of a rotor, each turning about its own length as a lever sets its pitch.
 *
 * A positive turn lifts the leading edge toward the side to which the rotor's axis points. Ports
 * `<name>Tip` and `<name>Edge` are the end of a blade's axis and its leading edge there.
 *
 * @param rotor Its member, the axis of the model about which it turns, and its hub.
 * @param blade Name before the number, how many, the length from the hub, the chord, the
 *   thickness and the estimated weight of one.
 * @param first The frame of the blade `0` at rest: `+Y` along it and `+X` along the rotor's axis.
 * @param range Degrees that the lever turns each by.
 */
export function rotorBlades(
  rotor: Readonly<{ name: string; axis: "x" | "y"; hub: PartPoint }>,
  blade: Readonly<{
    name: string;
    count: number;
    length: PartMeasure;
    chord: number;
    thickness: number;
    weight: number;
  }>,
  first: readonly [number, number, number, number],
  range: IPartJoint["range"],
): Readonly<Record<string, IPartFixture>> {
  const { name, count, length, chord, thickness, weight } = blade;
  const part = A.leaf({
    element: {
      shape: { type: "box", width: thickness, height: length, depth: chord },
      material: "aluminium",
      ...heft(weight),
    },
    ports: {
      root: partPort([0, times(-0.5, length), 0], "base"),
      tip: partPort([0, times(0.5, length), 0], "support"),
      edge: partPort([0, times(0.5, length), 0.5 * chord], "support"),
    },
  });
  return Object.fromEntries(
    Array.from({ length: count }, (_, index): [string, IPartFixture] => {
      const key: string = `${name}${index}`;
      return [
        key,
        {
          part,
          on: rotor.name,
          port: "root",
          by: {
            type: "hinge",
            at: rotor.hub,
            turn: turning(rotor.axis, (index * 360) / count, first),
            range,
            drive: "follower",
          },
          ports: { [`${key}Tip`]: "tip", [`${key}Edge`]: "edge" },
        },
      ];
    }),
  );
}
