import type {
  IAutoMovieAffordanceCoupling,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";

/**
 * Rows to each side of straight ahead. The angle between two of them is read off a
 * straight line. With a lock of up to 45 degrees that keeps the axle line of a car's
 * or a bus's wheel within 1 mm of the centre on a circle of 10 m radius.
 */
const ROWS: number = 32;

/**
 * How far a road wheel is steered at each turn of the steering wheel, so that all wheels
 * roll about one centre on the line of the axle that does not steer.
 *
 * The middle of the axle turns by the steering wheel's turn over the ratio. A wheel that
 * stands beside it by `offset` sees the same centre from there.
 *
 * @param props.lock Turn of the steering wheel from straight ahead to either stop, degrees.
 * @param props.ratio Degrees of the steering wheel for one of the axle's middle.
 * @param props.wheelbase From the steered axle to the other, metres.
 * @param props.offset From the axle's middle to the wheel, metres, positive on the side a
 *   positive turn steers toward.
 * @reference [PhysX](https://github.com/NVIDIA-Omniverse/PhysX): the angle of each wheel
 *   about the common centre
 */
export function steeredWheelTable<D extends string>(props: {
  readonly lock: Measure<D>;
  readonly ratio: Measure<D>;
  readonly wheelbase: Measure<D>;
  readonly offset: Measure<D>;
}): IAutoMovieModelDeclaration.IBind<IAutoMovieAffordanceCoupling.IPoint, D>[] {
  const { lock, ratio, wheelbase, offset } = props;
  return Array.from({ length: 2 * ROWS + 1 }, (_, i) => {
    const share: number = i / ROWS - 1;
    if (share === 0) return { leader: 0, follower: 0 };
    const leader = scaled(share, lock);
    const tangent = {
      function: "tan",
      of: { operator: "/", left: leader, right: ratio },
    } as const;
    return {
      leader,
      follower: {
        function: "atan",
        of: {
          operator: "/",
          left: tangent,
          right: {
            operator: "-",
            left: 1,
            right: {
              operator: "*",
              left: { operator: "/", left: offset, right: wheelbase },
              right: tangent,
            },
          },
        },
      },
    };
  });
}

type Measure<D extends string> = IAutoMovieModelDeclaration.IBind<number, D>;
