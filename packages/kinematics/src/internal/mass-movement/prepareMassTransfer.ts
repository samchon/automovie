import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedMass,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IWrench } from "../motion-measuring/IWrench";
import type { prepareMassBearers } from "./prepareMassBearers";
import { readVectorCurve } from "./readVectorCurve";

const NONE: Vector = { x: 0, y: 0, z: 0 };

/** Read what the carried groups lay on one bearer about a moving centre. */
export function prepareMassTransfer(
  group: number,
  { begin, end }: { readonly begin: number; readonly end: number },
  graph: ReturnType<typeof prepareMassBearers>,
  at: (group: number, second: number, side: AutoMovieCompilerSide) => IAutoMovieResolvedMass,
  first = graph(begin, "right"),
): (second: number, side: AutoMovieCompilerSide, centre: Vector) => IWrench {
  // Each cut of any course starts a distinct graph object. Equal endpoints
  // on their inward sides certify both the shares and the carried records.
  // A cut inside the span still needs the graph at the requested side.
  const records = first === graph(end, "left")
    ? first.burdens[group]!.map((one) => at(one, begin, "right"))
    : null;
  return (second, side, centre) => {
    let [force, moment]: [Vector, Vector] = [NONE, NONE];
    const { burdens, bearers } = records ? first : graph(second, side);
    const carried = burdens[group]!;
    for (let i = 0; i < carried.length; ++i) {
      const one = carried[i]!;
      const record = records ? records[i]! : at(one, second, side);
      if (!record.load) continue;
      const share: number = -1 / bearers[one]!.length;
      const push: Vector = readVectorCurve(record.load.force, second, side);
      const arm: Vector = V.subtract(
        readVectorCurve(record.centre, second, side),
        centre,
      );
      force = V.addScaled(force, push, share);
      moment = V.addScaled(
        moment,
        V.add(readVectorCurve(record.load.moment, second, side), V.cross(arm, push)),
        share,
      );
    }
    return { force, moment };
  };
}
