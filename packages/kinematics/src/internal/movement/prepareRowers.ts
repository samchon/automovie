import {
  AutoMovieGeometryRotationOperations as R,
  AutoMovieGeometryUnitStepOperations as Unit,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieEntity,
  IAutoMovieMotionCycle,
  IAutoMovieMotionRowing,
  IAutoMovieVehicleHull,
} from "@automovie/interface";

import type { IRoute } from "./IRoute";
import { sampleRoute } from "./sampleRoute";

/** Resolve the two edges of each blade from its measured oarlock geometry.
 * The sweep, crossover and sliding seat follow prepareVehicleOars (1c4241bff8). */
export function prepareRowers(
  route: IRoute,
  rig: IAutoMovieEntity.IPrepared,
  hull: IAutoMovieVehicleHull,
  rowing: IAutoMovieMotionRowing,
  independent: ReadonlySet<string>,
) {
  if (!route.rowing || !hull.rowers?.length || hull.oars) return null;
  const { offsets, catches, drives } = route.rowing;
  const { stroke, slide, clearance, slip } = rowing;
  const joints = new Map(
    rig.entity.rig.bones.map(({ bone, joint }) => [bone, joint]),
  );
  const used = new Set(independent);
  function claim(link: string, type: "prismatic" | "revolute") {
    const joint = joints.get(link);
    if (joint?.type !== type || joint.coupling || used.has(link)) return null;
    used.add(link);
    return joint.limit;
  }
  const seats: { link: string; from: number; to: number }[] = [];
  const blades: ((
    travels: Record<string, number>,
    pulling: boolean,
    f: number,
  ) => void)[] = [];
  for (const row of hull.rowers) {
    if (row.slide !== undefined) {
      const limit = claim(row.slide, "prismatic");
      if (!slide || !limit || !(limit.min <= 0 && limit.max > 0)) return null;
      const from = slide.travel?.catch ?? 0;
      const to = slide.travel?.finish ?? limit.max;
      if (!(from >= 0 &&
        from < to &&
        to <= limit.max &&
        Number.isFinite(to)))
        return null;
      seats.push({ link: row.slide, from, to });
    }
    if (!row.oars.length) return null;
    for (const oar of row.oars) {
      const { sweep, dip, feather, lock, blade, handle, grip } = oar;
      const arc = claim(sweep, "revolute");
      const lift = claim(dip, "revolute");
      const roll = feather === undefined
        ? undefined
        : claim(feather, "revolute");
      if (
        !arc ||
        !lift ||
        roll === null ||
        (roll &&
        !(roll.min <= 0 &&
        roll.max >= 90))
      )
        return null;
      const reach = Math.min(rowing.catch, arc.max);
      const finish = Math.min(rowing.finish, -arc.min);
      const span = reach + finish;
      if (!(reach > 0 &&
        finish > 0 &&
        span >= slip.catch + slip.finish))
        return null;
      const { tip, length, depth, thickness } = blade;
      const out = V.distance(lock, tip);
      const inner = out - length;
      const rest = Math.atan2(
        tip.y - lock.y,
        Math.hypot(tip.x - lock.x, tip.z - lock.z),
      );
      if (
        !(inner > lock.y &&
        lock.y > 0 &&
        length > 0 &&
        depth > 0 &&
        thickness > 0 &&
        grip > 0)
      )
        return null;
      const working = (Math.asin(-lock.y / Math.hypot(inner, depth / 2)) -
        Math.atan2(depth / 2, inner) - rest) * R.RAD2DEG;
      // At positive elevation the inner lower corner limits the recovery.
      const raised = (height: number, edge: number): number => {
        const radius = height + edge > lock.y ? inner : out;
        return (Math.asin((height - lock.y) / Math.hypot(radius, edge)) +
          Math.atan2(edge, radius) - rest) * R.RAD2DEG;
      };
      const touch = raised(0, depth / 2);
      const high = raised(
        clearance,
        (roll ? Math.hypot(depth, thickness) : depth) / 2,
      );
      // The rest angle and joint endpoints may describe the same corner
      // through different trigonometric inverses. Allow roundoff only.
      const roundoff = 16 * Number.EPSILON * R.RAD2DEG;
      if (!(working >= lift.min - roundoff &&
        high <= lift.max + roundoff))
        return null;
      const mate = row.oars.find(
        (other) => other !== oar && other.lock.x * lock.x < 0,
      );
      let stagger = 0;
      if (mate && V.distance(handle, mate.handle) < (grip + mate.grip) / 2) {
        const sign = Math.sign(lock.y - mate.lock.y) || Math.sign(lock.x);
        const offset = Math.atan2(grip / 2, V.distance(lock, handle) - grip / 2) *
          R.RAD2DEG;
        stagger = sign * offset * span / (reach * finish);
        if (!(Math.abs(stagger) < 1)) return null;
      }
      blades.push((travels, pulling, f) => {
        const angle = (pulling ? reach - span * f : span * f - finish) + span * f * (1 - f) * stagger;
        const covered = Math.min(
          ease((reach - angle) / slip.catch),
          ease((angle + finish) / slip.finish),
        );
        const turn = roll && !pulling ? 90 * covered : 0;
        const radians = turn / R.RAD2DEG;
        const elevation = pulling
          ? touch + covered * (working - touch)
          : raised(
              clearance * covered,
              (depth * Math.cos(radians) + thickness * Math.sin(radians)) / 2,
            );
        travels[sweep] = angle;
        travels[dip] = Math.max(lift.min, Math.min(lift.max, elevation));
        if (feather !== undefined) travels[feather] = turn;
      });
    }
  }
  if (slide?.travel && !seats.length) return null;
  function turns(sample: IRoute.ISample, t: number): number {
    const n = (offsets[sample.index]! + sample.distance) / stroke;
    const nearest = Math.round(n);
    return catches[nearest] === t ? nearest : n;
  }
  const cycle: IAutoMovieMotionCycle = {
    name: "stroke",
    phase: (t) => turns(sampleRoute(route, t), t) % 1,
    count: (t) => Math.floor(turns(sampleRoute(route, t), t)),
    period: (t) => stroke / sampleRoute(route, t).speed,
    footfalls: () => [],
  };
  function drive(
    sample: IRoute.ISample,
    t: number,
    travels: Record<string, number>,
  ): void {
    const n = turns(sample, t);
    const phase = n % 1;
    const share = drives[Math.min(Math.floor(n), drives.length - 1)]!;
    const pulling = phase < share;
    const u = pulling ? phase / share : (phase - share) / (1 - share);
    const f = ease(u);
    if (slide) {
      const seat = pulling
        ? ease(u / slide.driveEnd)
        : 1 - ease((u - slide.recoveryStart) / (1 - slide.recoveryStart));
      for (const { link, from, to } of seats)
        travels[link] =
        from * (1 -
        seat) + to * seat;
    }
    for (const blade of blades) blade(travels, pulling, f);
  }
  return { cycle, drive };
}

function ease(u: number): number {
  // Evaluate the upper half by symmetry. The expanded polynomial can
  // exceed one near the endpoint and would drive the slide past its stop.
  if (u <= 0 || u >= 1) return u <= 0 ? 0 : 1;
  return u <= 0.5 ? Unit.smootherstep(u) : 1 - Unit.smootherstep(1 - u);
}
