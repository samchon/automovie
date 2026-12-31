import type { IAutoMovieModelDeclaration, IAutoMoviePartLeaf } from "@automovie/interface";

import type { AutoMovieArchetypeNet } from "../../../primitives/media/AutoMovieArchetypeNet";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;

function isPoint(pin: AutoMovieArchetypeNet.Pins[string]): pin is readonly [Measure, Measure] {
  return Array.isArray(pin);
}

/** Leaf ports of a net panel, directly holding each pin where its frame sits. */
export function netPinPorts(
  pins: AutoMovieArchetypeNet.Pins,
): Readonly<Record<string, IAutoMoviePartLeaf.IPort>> {
  const ports: Record<string, IAutoMoviePartLeaf.IPort> = {};
  for (const [name, pin] of Object.entries(pins)) {
    ports[name] = isPoint(pin)
      ? {
          frame: {
            type: "facing",
            xyz: [pin[0], pin[1], 0],
            out: [0, 0, 1],
            along: [1, 0, 0],
          },
          accepts: "both",
        }
      : { frame: pin.frame, edgeRun: pin.edgeRun, accepts: "both" };
  }
  return ports;
}
