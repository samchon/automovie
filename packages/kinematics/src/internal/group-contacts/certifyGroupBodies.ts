import { AutoMovieGeometryPhysics as Physics } from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerVerdict,
  IAutoMovieEnvironmentCollisionShape as Shape,
} from "@automovie/interface";
import { AutoMoviePhysicsClearance as Clearance } from "@automovie/physics";

import type { IGroupMember } from "./IGroupMember";
import { groupFinding } from "./groupFinding";

export function certifyGroupBodies(
  group: number,
  members: readonly IGroupMember[],
  times: readonly number[],
): IAutoMovieCompilerFinding | null {
  // IAutoMovieMotionHumanVerdicts.partner admits 10 mm of skin give.
  const floor: number = -0.01;
  let unresolved: IAutoMovieCompilerFinding | null = null;
  for (let i: number = 0; i < members.length; i++) {
    const a: IGroupMember = members[i]!;
    for (let j: number = i + 1; j < members.length; j++) {
      const b: IGroupMember = members[j]!;
      for (const x of a.solids) for (const y of b.solids) {
        const first = { subject: a.id, bone: x.bone, shape: x.shape.id };
        const second = { subject: b.id, bone: y.bone, shape: y.shape.id };
        let measure: ReturnType<typeof Physics.prepareShapePairContact> | undefined;

        function distance(time: number): number | null {
          const left: Shape | undefined = a.sample(time).shapes[x.index];
          const right: Shape | undefined = b.sample(time).shapes[y.index];
          if (left?.id !== x.shape.id || right?.id !== y.shape.id) return null;
          measure ??= Physics.prepareShapePairContact(x.physical, y.physical);
          return measure(left.frame, right.frame).distance;
        }

        // Cover even the quiet gaps between declared touches. A separate
        // window for each knot makes a penetration there a replayable witness.
        for (let k: number = 1; k < times.length; k++) {
          const start: number = times[k - 1]!;
          const end: number = times[k]!;
          const left: Shape | undefined = a.sample(start).shapes[x.index];
          const right: Shape | undefined = b.sample(start).shapes[y.index];
          if (left?.id === x.shape.id && right?.id === y.shape.id &&
              separated(left, right, (x.speed + y.speed) * (end - start))) continue;
          const result: IAutoMovieCompilerVerdict = Clearance.certify(
            start,
            end,
            x.speed,
            y.speed,
            floor,
            0,
            distance,
          );
          if (result.type === "proof") continue;
          const expected: string = "body clearance throughout the group span";
          if (result.type === "undecided") {
            unresolved ??=
              groupFinding(group, "uncertain", { start, end, first, second }, expected, result.reason);
            continue;
          }
          const time: number = result.witness.filmTime!;
          const measured: number | null = distance(time);
          if (measured === floor) {
            if (x.speed || y.speed) unresolved ??= groupFinding(group, "uncertain",
              { first, second, time, distance: measured }, expected, "The moving bodies reach the clearance limit.", [], time);
            continue;
          }
          return groupFinding(
            group,
            "clearance",
            { first, second, time, distance: measured },
            expected,
            "The performers interpenetrate beyond the permitted skin give.",
            [],
            time,
          );
        }
      }
    }
  }
  return unresolved;

  // JoltPhysics 7f019b73 Jolt/Geometry/GJKClosestPoint.h:228-241.
  // A gap along any world axis greater than both travels separates the
  // swept bounds. Only the remaining candidates need a convex query.
  function separated(a: Shape, b: Shape, travel: number): boolean {
    for (const axis of ["x", "y", "z"] as const)
      if (a.bounds.min[axis] - b.bounds.max[axis] > travel ||
          b.bounds.min[axis] - a.bounds.max[axis] > travel) return true;
    return false;
  }
}
