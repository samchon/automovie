import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import type { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import { frameBodies } from "../solve-order/frameBodies";
import type { IBearing } from "./IBearing";
import type { IMeasureContext } from "./IMeasureContext";
import type { IMeasureOpen } from "./IMeasureOpen";
import { nameStatement } from "./nameStatement";
import { prepareBearingMeasure } from "./prepareBearingMeasure";

/**
 * Prepare to read what relations bear at one second.
 *
 * The bodies of the second frame are asked first, with all that they carry, and then those of the
 * first one, on which the load acts the other way round. A relation that is no contact of them
 * bears nothing.
 *
 * @returns Gives the force on the second frame of a statement in world axes, where it acts and its
 *   moment about that place, `null` for none, or why nobody knows it.
 */
export function prepareLoads(
  context: IMeasureContext,
  second: number,
  side: AutoMovieCompilerSide,
  measure?: ReturnType<typeof prepareBearingMeasure>,
): (
  statement: number,
) => AutoMovieKinematicsMassSupport.ILoad | IMeasureOpen | null {
  const { distance } = context.staging.staging.tolerance;
  // The relations of one body share the answer of its contacts.
  const known: Map<string, IBearing | IMeasureOpen> = new Map();
  let activeMeasure: ReturnType<typeof prepareBearingMeasure> | undefined = measure;
  const bear = (bodies: readonly number[]): IBearing | IMeasureOpen => {
    const key: string = bodies.join();
    const cached: IBearing | IMeasureOpen | undefined = known.get(key);
    if (cached !== undefined) return cached;
    activeMeasure ??= prepareBearingMeasure(context);
    const found: IBearing | IMeasureOpen = activeMeasure.bearing(
      bodies,
      second,
      side,
      distance,
    );
    known.set(key, found);
    return found;
  };
  return (statement) => {
    const { address, frames }: IAutoMovieResolvedStatement = context.staging.statements[statement]!;
    const [a, b]: readonly (readonly number[])[] = frames.slice(0, 2).map(
      (frame) =>
        frameBodies(frame).filter(
          (body) => !context.staging.bodies[body]!.fixed,
        ),
    );
    let missing: IMeasureOpen | null = null;
    for (const [own, other, sign] of [
      [b!, a!, 1],
      [a!, b!, -1],
    ] as const) {
      if (!own.length) continue;
      const found: IBearing | IMeasureOpen = bear(own);
      if ("type" in found) {
        missing ??= found;
        continue;
      }
      const number: number = found.contacts.findIndex(
        ({ relation }) => relation === statement,
      );
      if (number < 0) {
        // One that carries the other side cannot tell what passes between them.
        if (!other.some((body) => found.bodies.includes(body))) return null;
        continue;
      }
      if (!found.loads)
        return {
          type: "open",
          missing: `contacts that can bear what relation ${nameStatement(address)} holds`,
          halve: false,
        };
      const { force, moment, point } = found.loads[number]!;
      return {
        force: AutoMovieGeometryVector3.scale(force, sign),
        moment: AutoMovieGeometryVector3.scale(moment, sign),
        point,
      };
    }
    return missing ?? {
      type: "open",
      missing: `force of relation ${nameStatement(address)}`,
      halve: false,
    };
  };
}
