import type {
  IAutoMovieResolvedReads,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import type { AutoMovieKinematicsStretchOrder } from "../../services/AutoMovieKinematicsStretchOrder";
import { orderStretches } from "./orderStretches";
import { prepareSets } from "./prepareSets";

/**
 * Order the stretches of a staging whose times are set again and again, each of its forms from one
 * preparation.
 *
 * Who needs whom hangs on what the statements name and on the rigs, and on no second. Each setting of
 * the times writes its staging anew, so what the statements say is compared and not the staging.
 */
export function bindStretches(): typeof AutoMovieKinematicsStretchOrder.order {
  let known: Map<IAutoMovieResolvedReads, IPrepared> | undefined;
  return (props) => {
    known ??= new Map();
    const { staging, reads } = props;
    let prepared: IPrepared | undefined = known.get(reads);
    if (prepared === undefined || !isSame(prepared.staging, staging))
      known.set(reads, prepared = { staging, sets: prepareSets(staging, reads) });
    return orderStretches(props, prepared.sets);
  };
}

/** A form of the staging with what was prepared for it. */
interface IPrepared {
  readonly staging: IAutoMovieResolvedStaging;
  readonly sets: ReturnType<typeof prepareSets>;
}

function isSame(
  one: IAutoMovieResolvedStaging,
  other: IAutoMovieResolvedStaging,
): boolean {
  return one === other || (
    (one.staging.clearance === null) === (other.staging.clearance === null) &&
    one.bodies.length === other.bodies.length &&
    one.statements.length === other.statements.length &&
    one.bodies.every(({ rig, fixed, start }, body: number): boolean =>
      rig === other.bodies[body]!.rig && fixed === other.bodies[body]!.fixed &&
      start?.in === other.bodies[body]!.start?.in) &&
    one.statements.every((statement, number: number): boolean => isSaid(statement, other.statements[number]!))
  );
}

/** Whether two statements name the same. Their moments may be others. */
function isSaid(
  one: IAutoMovieResolvedStatement,
  other: IAutoMovieResolvedStatement,
): boolean {
  return one === other || (
    one.statement === other.statement &&
    one.frames === other.frames &&
    one.bodies === other.bodies &&
    one.sets === other.sets &&
    one.statements === other.statements &&
    one.coordinates === other.coordinates &&
    one.rank === other.rank
  );
}
