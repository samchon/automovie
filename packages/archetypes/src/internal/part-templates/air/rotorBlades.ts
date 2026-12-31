import { AutoMovieArchetypePart } from "../../../models/core/AutoMovieArchetypePart";
import type { IAutoMoviePartAssembly } from "@automovie/interface";
import type { IPartJoint } from "../mechanism/IPartJoint";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";
import type { facing } from "../mechanism/facing";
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
  first: ReturnType<typeof facing>,
  range: IPartJoint["range"],
): IAutoMoviePartAssembly.IGroupBody {
  const { name, count, length, chord, thickness, weight } = blade;
  const part = AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width: thickness, height: length, depth: chord },
      material: "aluminium",
      ...heft(weight),
    },
    ports: {
      root: partPort([0, times(-0.5, length), 0], "base"),
      tip: partPort([0, times(0.5, length), 0], "support"),
      edge: partPort([0, times(0.5, length), times(0.5, chord)], "support"),
    },
  });
  const index: PartMeasure = { dimension: "{blade}" };
  const key = `${name}{blade}`;
  const turn = turning(rotor.axis, { operator: "/", left: times(360, index), right: count }, first);
  return {
    uses: { [key]: AutoMovieArchetypePart.use(part) },
    childPorts: { [rotor.name]: { [`${key}Mount`]: partPort(rotor.hub, "support", turn) } },
    joins: {
      [key]: {
        type: "hinge",
        from: AutoMovieArchetypePart.ref(rotor.name, `${key}Mount`),
        to: AutoMovieArchetypePart.ref(key, "root"),
        range,
        drive: "follower",
      },
    },
    controls: { [key]: { joint: key } },
    ports: { [`${key}Tip`]: AutoMovieArchetypePart.ref(key, "tip"), [`${key}Edge`]: AutoMovieArchetypePart.ref(key, "edge") },
  };
}
