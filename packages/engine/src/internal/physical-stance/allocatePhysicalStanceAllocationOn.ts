import type { IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieEnginePhysicalStanceAllocation } from "../../physics/AutoMovieEnginePhysicalStanceAllocation";
import { add, scale, subtract } from "../vectors/vector3";
import type { IPhysicalStanceAllocationAllocateResultShape } from "./IPhysicalStanceAllocationAllocateResultShape";
import type { preparePhysicalStanceSupportClip } from "./preparePhysicalStanceSupportClip";
import { preparePhysicalBalanceNearest } from "../physical-balance/preparePhysicalBalanceNearest";

/** Run one allocation with a prepared clip reader. */
export function allocatePhysicalStanceAllocationOn(
  clip: ReturnType<typeof preparePhysicalStanceSupportClip>,
  input: AutoMovieEnginePhysicalStanceAllocation.IAllocateInput,
): AutoMovieEnginePhysicalStanceAllocation.IAllocateResult {
  const { capture, command, offset } = input;
  const nearestSupport: (point: IAutoMovieVector3) => IAutoMovieVector3 =
    preparePhysicalBalanceNearest(input.support);
  const nearestShrunken: (point: IAutoMovieVector3) => IAutoMovieVector3 =
    preparePhysicalBalanceNearest(input.shrunken);
  // Every branch keeps the pivot within the stance hips' hold of the centre
  // of pressure along the pivot's own direction from it (rule 2); the
  // branch past the support's edge that took the hip strategy names its
  // outward direction, along which the stance hips release the trunk
  // (when xi_eff is beyond the true edge).
  function result(
    pressure: IAutoMovieVector3,
    wanted: IAutoMovieVector3,
    strategy?: IAutoMovieVector3,
  ): IPhysicalStanceAllocationAllocateResultShape {
    const dx: number = wanted.x - pressure.x;
    const dz: number = wanted.z - pressure.z;
    const length: number = Math.hypot(dx, dz);
    const most: number =
      input.bound && length > 1e-12
        ? Math.max(0, input.bound({ x: dx / length, y: 0, z: dz / length }))
        : Infinity;
    const pivot: IAutoMovieVector3 =
      length > most
        ? {
            x: pressure.x + (dx * most) / length,
            y: wanted.y,
            z: pressure.z + (dz * most) / length,
          }
        : wanted;
    return {
      pressure,
      pivot,
      clamped: Math.hypot(pivot.x - command.x, pivot.z - command.z) > 1e-9,
      ...(strategy ? { strategy } : {}),
    };
  }
  const edge: IAutoMovieVector3 = nearestSupport(capture);
  const gap: number = Math.hypot(capture.x - edge.x, capture.z - edge.z);
  if (input.support.length >= 3 && gap > 1e-9) {
    const direction: IAutoMovieVector3 = {
      x: (capture.x - edge.x) / gap,
      y: 0,
      z: (capture.z - edge.z) / gap,
    };
    const strategy: number | undefined = input.hip?.(direction);
    if (strategy !== undefined) {
      const along: number =
        (command.x - edge.x) * direction.x +
        (command.z - edge.z) * direction.z;
      const shift: number =
        strategy >= 0 ? Math.min(strategy, Math.max(0, along)) : strategy;
      return result(
        edge,
        add(
          edge,
          scale(direction, shift),
        ),
        direction,
      );
    }
    return result(edge, subtract(edge, offset));
  }
  const inner: IAutoMovieVector3 = nearestShrunken(capture);
  const sheltered: boolean =
    Math.hypot(capture.x - inner.x, capture.z - inner.z) <= 1e-9;
  const inward: boolean = input.shrunken.length >= 3 && sheltered;
  const room: readonly IAutoMovieVector3[] = inward
    ? input.shrunken
    : input.support;
  const nearestRoom: (point: IAutoMovieVector3) => IAutoMovieVector3 = inward
    ? nearestShrunken
    : nearestSupport;
  const away: IAutoMovieVector3 = subtract(
    capture,
    input.reference,
  );
  const length: number = Math.hypot(away.x, away.z);
  const admissible: IAutoMovieVector3[] =
    room.length >= 3 && length > 1e-9
      ? clip(room, capture, {
          x: away.x / length,
          y: 0,
          z: away.z / length,
        })
      : [];
  const wanted: IAutoMovieVector3 = add(
    command,
    offset,
  );
  const pressure: IAutoMovieVector3 =
    admissible.length > 0
      ? preparePhysicalBalanceNearest(admissible)(wanted)
      : nearestRoom(wanted);
  // In the band, past the shrunken edge and inside the support, capture is
  // at risk: convergence goes before the trunk, the pivot keeping the law's
  // command and the trunk's offset trimmed to the room left, as far past
  // the centre of pressure as the hip strategy toward the excess reaches; a
  // stance without one keeps the order inside (rule 2b).
  const out: number = Math.hypot(capture.x - inner.x, capture.z - inner.z);
  const outward: IAutoMovieVector3 | undefined =
    !sheltered && out > 1e-9
      ? {
          x: (capture.x - inner.x) / out,
          y: 0,
          z: (capture.z - inner.z) / out,
        }
      : undefined;
  const strategy: number | undefined = outward
    ? input.hip?.(outward)
    : undefined;
  if (outward && strategy !== undefined) {
    const excess: number =
      (command.x - pressure.x) * outward.x +
      (command.z - pressure.z) * outward.z;
    const allowed: number =
      strategy >= 0 ? Math.min(strategy, excess) : strategy;
    return result(
      pressure,
      excess > allowed
        ? subtract(
            command,
            scale(outward, excess - allowed),
          )
        : command,
    );
  }
  // Without one, the trunk's offset in the band is trimmed so the pivot
  // stays on the capture point's outer side, u . n >= xi . n, the condition
  // under which xi' = omega (xi - u) does not carry xi out (Hof et al. 2005;
  // Koolen et al., Corollary 3).
  const pivot: IAutoMovieVector3 = subtract(
    pressure,
    offset,
  );
  const inside: number = outward
    ? (capture.x - pivot.x) * outward.x + (capture.z - pivot.z) * outward.z
    : 0;
  return result(
    pressure,
    inside > 0
      ? add(
          pivot,
          scale(outward!, inside),
        )
      : pivot,
  );
}
