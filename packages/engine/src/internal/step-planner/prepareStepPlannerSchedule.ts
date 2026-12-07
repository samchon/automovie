import type {
  IAutoMovieFootfallPattern,
  IAutoMovieStepPlanner,
} from "@automovie/interface";

import type { IStepPlannerSchedule } from "./IStepPlannerSchedule";
import { prepareStepPlannerStride } from "./prepareStepPlannerStride";
import { stepPlannerAngle } from "./stepPlannerAngle";

export function prepareStepPlannerSchedule(
  input: IAutoMovieStepPlanner.IInput,
): IStepPlannerSchedule {
  const schedule: IAutoMovieStepPlanner.IStep[] = [];
  const limbs: IAutoMovieFootfallPattern["limbs"] = input.pattern.limbs;
  if (
    input.end < input.start ||
    input.rate <= 0 ||
    input.duration <= 0 ||
    input.threshold <= 0 ||
    input.maximumStride <= 0 ||
    input.height < 0 ||
    limbs.length === 0 ||
    limbs.some(
      (limb: (typeof limbs)[number], index: number): boolean =>
        limbs
          .slice(0, index)
          .some((other): boolean => other.bone === limb.bone),
    ) ||
    input.pattern.minimumSupports < 0 ||
    input.pattern.minimumSupports >= limbs.length
  )
    throw new Error(
      "Invalid step planner interval, budget or support pattern",
    );

  const height: number = input.height;
  const peakPitch: number = input.peakPitch ?? 0;
  for (const limb of limbs) {
    if (
      !limb.bone.trim() ||
      limb.chain.at(-1) !== limb.bone ||
      limb.phase < 0 ||
      limb.phase >= 1 ||
      limb.duty < 0 ||
      limb.duty > 1 ||
      limb.stride.length === 0 ||
      limb.stride.some(
        (sample: (typeof limb.stride)[number], i: number): boolean =>
          sample.speed < 0 ||
          sample.length <= 0 ||
          (i > 0 && sample.speed <= limb.stride[i - 1]!.speed),
      )
    )
      throw new Error(`Invalid footfall limb ${limb.bone}`);
  }
  const bones: readonly string[] = limbs.map(
    (limb: (typeof limbs)[number]): string => limb.bone,
  );
  const segments: readonly IAutoMovieStepPlanner.IStep[][] = limbs.map(
    (): IAutoMovieStepPlanner.IStep[] => [],
  );
  const first: Record<string, IAutoMovieStepPlanner.IPlacement> =
    structuredClone(input.desired(input.start));
  const initial: readonly IAutoMovieStepPlanner.IPlacement[] = bones.map(
    (bone): IAutoMovieStepPlanner.IPlacement => first[bone]!,
  );
  if (
    input.swingRetargeting !== undefined &&
    input.swingRetargeting !== "after-landing" &&
    input.swingRetargeting !== "from-scheduled-landing"
  )
    throw new Error("Invalid swing retargeting policy");
  const planted: IAutoMovieStepPlanner.IPlacement[] = structuredClone([
    ...initial,
  ]);
  const busy: IAutoMovieStepPlanner.IReservation[] = [
    ...input.reservations,
  ].sort(
    (
      a: IAutoMovieStepPlanner.IReservation,
      b: IAutoMovieStepPlanner.IReservation,
    ): number => a.start - b.start,
  );
  const reserved: readonly number[] = busy.map((reservation, i): number => {
    const limb: number = bones.indexOf(reservation.bone);
    if (
      limb < 0 ||
      reservation.end <= reservation.start ||
      busy
        .slice(0, i)
        .some(
          (other: IAutoMovieStepPlanner.IReservation): boolean =>
            other.bone === reservation.bone && other.end > reservation.start,
        )
    )
      throw new Error("Invalid or overlapping support reservation");
    return limb;
  });
  const period: number = 1 / input.rate;
  const candidates: readonly number[] = [...limbs.keys()];
  const rest: readonly number[] = limbs.map(
    (limb): number => (input.duration * limb.duty) / (1 - limb.duty),
  );
  const strideAt = limbs.map((limb) => prepareStepPlannerStride(limb.stride));
  const retargets: readonly boolean[] = limbs.map(
    (limb): boolean =>
      input.swingRetargeting === "from-scheduled-landing" && limb.duty === 0,
  );
  let free: number = input.start;
  let next: number = 0;
  let last: number | undefined;
  let lastEnd: number = -Infinity;
  const available: number[] = limbs.map((): number => -Infinity);
  for (let t: number = input.start; t < input.end; t += period) {
    // A sample period under half the spacing of doubles at `t` leaves the
    // clock where it is, and the schedule would never reach its end.
    if (t + period <= t)
      throw new Error(
        `The step planner's rate ${input.rate} is finer than the resolution of second ${t}`,
      );
    while (next < busy.length && busy[next]!.start <= t) {
      const limb: number = reserved[next]!;
      const reservation: IAutoMovieStepPlanner.IReservation = busy[next++]!;
      const to: IAutoMovieStepPlanner.IPlacement = structuredClone(
        input.desired(reservation.end)[reservation.bone]!,
      );
      add(limb, {
        ...reservation,
        kind: "reserved",
        from: planted[limb]!,
        to,
      });
      planted[limb] = to;
      free = Math.max(free, reservation.end + input.reservationMargin);
    }
    if (
      t < free ||
      t + input.duration + input.margin > (busy[next]?.start ?? Infinity)
    )
      continue;
    const wanted: Record<string, IAutoMovieStepPlanner.IPlacement> =
      structuredClone(input.desired(t + input.duration));
    const targets: readonly (IAutoMovieStepPlanner.IPlacement | undefined)[] =
      limbs.map((limb) => wanted[limb.bone]);
    const active: boolean[] = segments.map(
      (steps: readonly IAutoMovieStepPlanner.IStep[]): boolean =>
        (steps.at(-1)?.end ?? -Infinity) > t,
    );
    const swinging: number = active.filter((busy): boolean => busy).length;
    const over: number[] = candidates.filter(
      (index: number): boolean => {
        const limb: (typeof limbs)[number] = limbs[index]!;
        const to: IAutoMovieStepPlanner.IPlacement | undefined =
          targets[index];
        const from: IAutoMovieStepPlanner.IPlacement | undefined =
          planted[index];
        if (to === undefined || from === undefined)
          throw new Error(`Invalid support placement ${limb.bone}`);
        const retarget: boolean = retargets[index]! && active[index]!;
        const capacity: boolean =
          limbs.length - swinging - (active[index]! ? 0 : 1) >=
          input.pattern.minimumSupports;
        return (
          capacity &&
          (retarget ||
            (!active[index]! && t >= available[index]!)) &&
          limb.duty < 1 &&
          Math.hypot(
            to.point[0] - from.point[0],
            to.point[1] - from.point[1],
          ) +
            input.yawLever *
              Math.abs(stepPlannerAngle(to.yaw - from.yaw)) +
            input.pitchLever * Math.abs(to.pitch - from.pitch) >
            input.threshold
        );
      },
    );
    if (over.length === 0) continue;
    const heading: number = input.heading(t);
    const dx: number =
      limbs.reduce(
        (
          sum: number,
          _limb: IAutoMovieFootfallPattern["limbs"][number],
          index: number,
        ): number =>
          sum + targets[index]!.point[0] - planted[index]!.point[0],
        0,
      ) / limbs.length;
    const dz: number =
      limbs.reduce(
        (
          sum: number,
          _limb: IAutoMovieFootfallPattern["limbs"][number],
          index: number,
        ): number =>
          sum + targets[index]!.point[1] - planted[index]!.point[1],
        0,
      ) / limbs.length;
    const cosine: number = Math.cos(heading);
    const sine: number = Math.sin(heading);
    const forward: number = dx * cosine - dz * sine;
    const left: number = -dx * sine - dz * cosine;
    over.sort(
      (first: number, second: number): number => {
        const a: (typeof limbs)[number] = limbs[first]!;
        const b: (typeof limbs)[number] = limbs[second]!;
        const direction: number =
          Math.abs(forward) >= Math.abs(left)
            ? Math.sign(forward) * (b.offset.forward - a.offset.forward)
            : Math.sign(left) * (b.offset.left - a.offset.left);
        return direction || a.phase - b.phase;
      },
    );
    let index: number = over[0]!;
    if (
      index === last &&
      t - lastEnd < input.alternationWindow &&
      over.length > 1
    )
      index = over[1]!;
    const chosen: IAutoMovieFootfallPattern["limbs"][number] = limbs[index]!;
    const from: IAutoMovieStepPlanner.IPlacement = planted[index]!;
    const to: IAutoMovieStepPlanner.IPlacement = targets[index]!;
    const reach: number = Math.hypot(
      to.point[0] - from.point[0],
      to.point[1] - from.point[1],
    );
    const speed: number = Math.hypot(dx, dz) / input.duration;
    const stride: number = strideAt[index]!(speed);
    const limit: number = Math.min(input.maximumStride, stride);
    if (reach > limit)
      to.point = [
        from.point[0] + ((to.point[0] - from.point[0]) * limit) / reach,
        from.point[1] + ((to.point[1] - from.point[1]) * limit) / reach,
      ];
    const step: IAutoMovieStepPlanner.IStep = {
      bone: chosen.bone,
      kind: "swing",
      start: t,
      end: t + input.duration,
      from,
      to,
    };
    add(index, step);
    planted[index] = structuredClone(to);
    available[index] = step.end + rest[index]!;
    free = step.end - input.overlap;
    last = index;
    lastEnd = step.end;
  }
  schedule.sort(
    (
      a: IAutoMovieStepPlanner.IStep,
      b: IAutoMovieStepPlanner.IStep,
    ): number => a.start - b.start,
  );
  return { schedule, height, peakPitch, bones, segments, initial };

  /** Append a step to the schedule and to its limb's steps. */
  function add(limb: number, step: IAutoMovieStepPlanner.IStep): void {
    schedule.push(step);
    segments[limb]!.push(step);
  }
}
