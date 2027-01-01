import type { AutoMoviePhysicsInfluencePreparing } from "@automovie/physics";

import type { IAutoMovieCompilerJobRequest } from "../../session";
import { boundTrial } from "../job/boundTrial";

/** Observe the active laws of one departure, including those left after a tie breaks. */
export function measureFlightForces(
  reader: AutoMoviePhysicsInfluencePreparing.IReader,
  trial: IAutoMovieCompilerJobRequest.ITrial,
): AutoMoviePhysicsInfluencePreparing.IReader {
  const { debit } = boundTrial(trial, "measuring flight forces")!;
  function observe<Args extends unknown[], Value>(
    owner: object,
    operation: (...args: Args) => Value,
  ): (...args: Args) => Value {
    return (...args) => {
      debit("operations");
      return operation.apply(owner, args);
    };
  }
  function bound(value: AutoMoviePhysicsInfluencePreparing.ILimitBound): AutoMoviePhysicsInfluencePreparing.ILimitBound {
    return {
      knots: value.knots,
      most: observe(value, value.most),
      ...(value.range && { range: observe(value, value.range) }),
    };
  }
  function sample(): void {
    // A force or impulse writes three linear and three angular components into borrowed storage.
    debit("operations", 7);
    debit("traversed", 6 * Float64Array.BYTES_PER_ELEMENT);
  }
  const { changes, varies, size, limits, pushes, enclosure, freeFrom, evenFrom,
    dissipative, buoyancy, buoyancyGravity } = reader;
  const measured: AutoMoviePhysicsInfluencePreparing.IReader = {
    jumps: reader.jumps,
    even: reader.even,
    ...(freeFrom !== undefined && { freeFrom }),
    ...(evenFrom !== undefined && { evenFrom }),
    ...(dissipative && { dissipative }),
    ...(buoyancy !== undefined && { buoyancy }),
    ...(buoyancyGravity && { buoyancyGravity }),
    ...(enclosure && { enclosure: {
      changes: { knots: enclosure.changes.knots, read: observe(enclosure.changes, enclosure.changes.read) },
      varies: { knots: enclosure.varies.knots, read: observe(enclosure.varies, enclosure.varies.read) },
    } }),
    ...(size && { size: bound(size) }),
    ...(changes && { changes: { knots: changes.knots, read: observe(changes, changes.read) } }),
    ...(varies && { varies: { knots: varies.knots, read: observe(varies, varies.read) } }),
    limits: limits.length ? limits.map((limit) => ({
      statement: limit.statement,
      type: limit.type,
      over: observe(limit, limit.over),
      ...(limit.bound && { bound: bound(limit.bound) }),
    })) : limits,
    pushes: pushes.length ? pushes.map((push): AutoMoviePhysicsInfluencePreparing.IPush => ({
      statement: push.statement,
      second: push.second,
      ...(push.enclosure && { enclosure: observe(push, push.enclosure) }),
      ...(push.varies && { varies: observe(push, push.varies) }),
      read(state, out) {
        sample();
        push.read(state, out);
      },
    })) : pushes,
    read(second, state, out) {
      sample();
      reader.read(second, state, out);
    },
    release(statement) {
      debit("operations");
      const next = reader.release(statement);
      return next === reader ? measured : measureFlightForces(next, trial);
    },
  };
  return measured;
}
