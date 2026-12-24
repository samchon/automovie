import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieBone,
} from "@automovie/interface";

import type { poseKeys } from "../human-action/poseKeys";
import type { IBearing } from "./IBearing";
import type { ISupportInput } from "./ISupportInput";
import type { ISupportTrack } from "./ISupportTrack";
import type { supportTrajectory } from "./supportTrajectory";

export function supportFootSpeed(
  input: ISupportInput,
  knots: readonly number[],
  flights: readonly { start: number; end: number }[],
  bearings: readonly IBearing[],
  body: NonNullable<ReturnType<typeof poseKeys>>,
  path: NonNullable<ReturnType<typeof supportTrajectory>>,
): NonNullable<ISupportTrack["footSpeed"]> {
  const { rig, row } = input;
  const hierarchy = new Map(
    rig.skeleton!.bones.map((bone) => [bone.bone, bone]),
  );
  const cache = new Map<Bone, readonly (IBound | null)[]>();
  function prepare(bone: Bone): readonly (IBound | null)[] {
    const foot = bone === "leftFoot" || bone === "leftToes"
      ? "leftFoot"
      : "rightFoot";
    const plants = bearings.filter((item) => item.part === foot);
    let flight = 0, plant = 0;
    return knots.slice(1).map((end, index) => {
      const start = knots[index]!;
      while (flights[flight] && flights[flight]!.end <= start) ++flight;
      while (plants[plant] && plants[plant]!.end <= start) ++plant;
      const free = flights[flight] && flights[flight]!.start <= start && flights[flight]!.end >= end;
      if (
        !free && !(plants[plant] && plants[plant]!.start <= start && plants[plant]!.end >= end)
      )
        return null;
      const span = end - start;
      const a = body.read(start, false), b = body.read(end, true);
      const initial = body.jointRates(start, false), final = body.jointRates(end, true);
      let spin = 0, speed = 0, reach = 0;
      // hpp-core bc815168 src/continuous-validation/solid-solid-collision.cc:215-247,
      // tests/test-continuous-validation.cc:134-153. Bound each ancestor's
      // contribution by the remaining chain length plus the solid radius.
      // A planted ankle has fixed position and attitude under the limb fit.
      let current: Bone | null = bone;
      for (let count = 0; current; ++count) {
        const link: IAutoMovieBone | undefined = hierarchy.get(current);
        if (!link || count >= hierarchy.size) return null;
        if (!free && current === foot) return { speed, spin };
        const i = a.joints.findIndex((joint) => joint.bone === current);
        if (i !== -1) {
          let omega = 0;
          for (const axis of ["flexion", "abduction", "twist"] as const)
            omega += rate(b.joints[i]![axis] - a.joints[i]![axis], span,
              initial[i]![axis]!, final[i]![axis]!);
          omega *= Q.DEG2RAD;
          speed += omega * reach;
          spin += omega;
        }
        reach += V.length(link.rest.translation);
        current = link.parent;
      }
      if (!free) return null;
      const p = path.at(start, false), q = path.at(end, true);
      speed += Math.hypot(...(["x", "y", "z"] as const).map((axis) =>
        rate(q.position[axis] - p.position[axis], span, p.velocity[axis], q.velocity[axis])));
      return { speed: speed + reach * body.spin, spin: spin + body.spin };
    });
  }
  return function footSpeed(bone, radius, start, end) {
    if ((bone !== "leftFoot" &&
      bone !== "rightFoot" &&
      bone !== "leftToes" &&
      bone !== "rightToes") ||
        !(radius >= 0 && radius <= Number.MAX_VALUE && row.interval.start <= start && start < end &&
          end <= row.interval.end)) return null;
    let pieces = cache.get(bone);
    if (!pieces) {
      pieces = prepare(bone);
      cache.set(bone, pieces);
    }
    let lo = 0, hi = pieces.length;
    while (lo < hi) {
      const i = Math.floor((lo + hi) / 2);
      if (knots[i + 1]! <= start) lo = i + 1;
      else hi = i;
    }
    let maximum = 0;
    for (let i = lo; i < pieces.length && knots[i]! < end; ++i) {
      const bound = pieces[i];
      if (!bound) return null;
      maximum = Math.max(maximum, bound.speed + bound.spin * radius);
    }
    return Number.isFinite(maximum) ? maximum : null;
  };
}

interface IBound {
  speed: number;
  spin: number;
}

// TinySpline bb3b02cd src/tinyspline.c:2053-2067, test/c/derive.c:182-246.
// Each derivative is a quadratic Bezier. Its three controls are the two
// endpoint rates and three times the secant minus those rates.
function rate(delta: number, span: number, a: number, b: number): number {
  return Math.max(Math.abs(a), Math.abs(b), Math.abs(3 * delta / span - a - b));
}
