import type { IHumanMersenneTwisterDrawn } from "../IHumanMersenneTwisterDrawn";
import type { IHumanMersenneTwisterState } from "../IHumanMersenneTwisterState";
import { humanMersenneTwisterUniform01 } from "../humanMersenneTwisterUniform01";
import { prepareHumanMersenneTwisterUniformReal } from "../prepareHumanMersenneTwisterUniformReal";
import type { Cover as HumanArmConnectCover } from "./Cover";
import type { IDraw as IHumanArmConnectDraw } from "./IDraw";
import type { IInterval as IHumanArmConnectInterval } from "./IInterval";
import type { IQuery as IHumanArmConnectQuery } from "./IQuery";
import type { IReading as IHumanArmConnectReading } from "./IReading";
import type { ISampled as IHumanArmConnectSampled } from "./ISampled";
import type { ISpace as IHumanArmConnectSpace } from "./ISpace";
import { LONGEST_VALID } from "./LONGEST_VALID";
import type { Metric as HumanArmConnectMetric } from "./Metric";
import type { Motion as HumanArmConnectMotion } from "./Motion";
import { RADIANS } from "./RADIANS";
import { RANGE } from "./RANGE";
import { prepareLerp as humanArmConnectPrepareLerp } from "./prepareLerp";

/**
 * OMPL's compound space of the query: its metric, its uniform sampler, its
 * motion validator and a tree's step.
 */
export function prepareSpace<State>(
  query: IHumanArmConnectQuery<State>,
): IHumanArmConnectSpace {
  const dims: number = query.low.length;
  // What each coordinate draws of a sample: a disc's first coordinate both,
  // its second none, every other its own uniform draw, prepared once here.
  const draws: IHumanArmConnectDraw[] = query.low.map(
    (low: number, i: number): IHumanArmConnectDraw => ({
      real: prepareHumanMersenneTwisterUniformReal(low, query.high[i]!),
    }),
  );
  for (const disc of query.discs) {
    draws[disc.x] = { disc };
    draws[disc.y] = { disc };
  }
  const time: [number, number] = [query.start[dims]!, query.goal[dims]!];
  // The uniform draw of the time, fixed with the space.
  const clock: (
    state: IHumanMersenneTwisterState,
  ) => IHumanMersenneTwisterDrawn = prepareHumanMersenneTwisterUniformReal(
    time[0],
    time[1],
  );
  const joints: number = Math.hypot(
    ...query.low.map(
      (low: number, i: number): number => query.high[i]! - low,
    ),
  );
  const span: number = time[1] - time[0];
  const distance: HumanArmConnectMetric = (
    a: readonly number[],
    b: readonly number[],
  ): number =>
    RADIANS *
      Math.hypot(
        ...a.slice(0, dims).map((v: number, i: number): number => v - b[i]!),
      ) +
    query.scale * Math.abs(a[dims]! - b[dims]!);

  // `CompoundStateSpace::validSegmentCount`: the larger of the components'
  // counts, each its distance over a hundredth of its extent.
  const segments: HumanArmConnectMetric = (
    a: readonly number[],
    b: readonly number[],
  ): number =>
    Math.max(
      Math.ceil(
        Math.hypot(
          ...a
            .slice(0, dims)
            .map((v: number, i: number): number => v - b[i]!),
        ) /
          (LONGEST_VALID * joints),
      ),
      Math.ceil(Math.abs(a[dims]! - b[dims]!) / (LONGEST_VALID * span)),
    );
  const reading: IHumanArmConnectReading<State> | undefined = query.reading;
  const checkMotion: HumanArmConnectMotion = (
    a: readonly number[],
    b: readonly number[],
  ): boolean => {
    if (reading === undefined) {
      if (!query.valid(b)) return false;
      const nd: number = segments(a, b);
      if (nd < 2) return true;
      const along: ReturnType<typeof humanArmConnectPrepareLerp> = humanArmConnectPrepareLerp(
        a,
        b,
      );
      const queue: [number, number][] = [[1, nd - 1]];
      for (let next: number = 0; next < queue.length; ++next) {
        const [first, second]: [number, number] = queue[next]!;
        const mid: number = Math.floor((first + second) / 2);
        if (!query.valid(along(mid / nd))) return false;
        if (first < mid) queue.push([first, mid - 1]);
        if (second > mid) queue.push([mid + 1, second]);
      }
      return true;
    }

    // The same states in the same order, each interval carrying the
    // nearest states read on either side of it: a midpoint either of them
    // certifies by its margin (conservative advancement) is valid unread,
    // and the motion is valid exactly where every state is.
    const end: HumanArmConnectCover<State> | null = reading.cover(b);
    if (end === null) return false;
    const nd: number = segments(a, b);
    if (nd < 2) return true;
    const along: ReturnType<typeof humanArmConnectPrepareLerp> = humanArmConnectPrepareLerp(
      a,
      b,
    );
    const queue: IHumanArmConnectInterval<State>[] = [
      {
        first: 1,
        second: nd - 1,
        before: reading.cover(a) ?? undefined,
        from: 0,
        after: end,
        to: nd,
      },
    ];
    for (let next: number = 0; next < queue.length; ++next) {
      const { first, second, before, from, after, to }: IHumanArmConnectInterval<State> =
        queue[next]!;
      const mid: number = Math.floor((first + second) / 2);
      const q: number[] = along(mid / nd);
      const [near, far]: [
        HumanArmConnectCover<State> | undefined,
        HumanArmConnectCover<State> | undefined,
      ] = mid - from <= to - mid ? [before, after] : [after, before];
      // The state is made at the first comparison, where a neighbour has a
      // cover to compare it with.
      const state: State | undefined =
        near === undefined && far === undefined ? undefined : reading.state(q);
      let cover: HumanArmConnectCover<State> | null | undefined;
      if (near?.(state!) !== true && far?.(state!) !== true) {
        cover = reading.cover(q);
        if (cover === null) return false;
      }
      if (first < mid)
        queue.push({
          first,
          second: mid - 1,
          before,
          from,
          after: cover ?? after,
          to: cover === undefined ? to : mid,
        });
      if (second > mid)
        queue.push({
          first: mid + 1,
          second,
          before: cover ?? before,
          from: cover === undefined ? from : mid,
          after,
          to,
        });
    }
    return true;
  };
  return {
    distance,
    interpolate: humanArmConnectPrepareLerp,
    checkMotion,
    valid:
      reading === undefined
        ? query.valid
        : (q: readonly number[]): boolean => reading.cover(q) !== null,
    // `sampleUniform` within the space's own bounds: a disc's pair
    // uniformly within the disc (r = R sqrt(u), theta = 2 pi v), every other
    // coordinate within its range, then the time.
    sample: (rng: IHumanMersenneTwisterState): IHumanArmConnectSampled => {
      const q: number[] = new Array<number>(dims + 1).fill(0);
      let state: IHumanMersenneTwisterState = rng;
      for (let i: number = 0; i < dims; ++i) {
        const { disc, real: draw }: IHumanArmConnectDraw = draws[i]!;
        if (disc === undefined) {
          const real: IHumanMersenneTwisterDrawn = draw!(state);
          q[i] = real.value;
          state = real.state;
        } else if (disc.x === i) {
          const radial: IHumanMersenneTwisterDrawn =
            humanMersenneTwisterUniform01(state);
          const turn: IHumanMersenneTwisterDrawn =
            humanMersenneTwisterUniform01(radial.state);
          state = turn.state;
          const r: number = disc.radius * Math.sqrt(radial.value);
          const theta: number = 2 * Math.PI * turn.value;
          q[disc.x] = r * Math.cos(theta);
          q[disc.y] = r * Math.sin(theta);
        }
      }
      const last: IHumanMersenneTwisterDrawn = clock(state);
      q[dims] = last.value;
      return { sample: q, state: last.state };
    },
    range: RANGE,
    time,
    dims,
    velocities: query.velocities.map(
      (v: number): number => v * query.scale,
    ),
  };
}
