import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedMass,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IWrench } from "../motion-measuring/IWrench";
import type { appliedTerms } from "./appliedTerms";
import type { prepareMassBearers } from "./prepareMassBearers";
import { readVectorCurve } from "./readVectorCurve";

const NONE: Vector = { x: 0, y: 0, z: 0 };

/**
 * Read what the carried groups lay on one bearer about a moving centre.
 *
 * @param selected Records and shares gathered for the moment bound on this stretch.
 */
export function prepareMassTransfer(
  group: number,
  { begin, end }: { readonly begin: number; readonly end: number },
  graph: ReturnType<typeof prepareMassBearers>,
  at: (group: number, second: number, side: AutoMovieCompilerSide) => IAutoMovieResolvedMass,
  first = graph(begin, "right"),
  selected?: readonly appliedTerms.ITransfer[],
): (second: number, side: AutoMovieCompilerSide, centre: Vector) => IWrench {
  // Each cut of any course starts a distinct graph object. Equal endpoints
  // on their inward sides certify both the shares and the carried records.
  // A cut inside the span still needs the graph at the requested side.
  const records = first === graph(end, "left")
    ? selected ?? first.burdens[group]!.map((one) => ({
        record: at(one, begin, "right"), share: 1 / first.bearers[one]!.length,
      }))
    : null;
  return (second, side, centre) => {
    let [force, moment]: [Vector, Vector] = [NONE, NONE];
    // The two inward probes say nothing about an adjacent interval.
    if (records && (second > begin || (second === begin && side === "right")) &&
        (second < end || (second === end && side === "left"))) {
      for (const { record, share } of records) add(record, -share);
    } else {
      const { burdens, bearers } = graph(second, side);
      for (const one of burdens[group]!) add(at(one, second, side), -1 / bearers[one]!.length);
    }
    return { force, moment };

    function add(record: IAutoMovieResolvedMass, share: number): void {
      if (!record.load) return;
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
  };
}
