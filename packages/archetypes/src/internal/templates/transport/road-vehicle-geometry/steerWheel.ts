import type {
  IAutoMovieModelCouplingFormula,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

/**
 * How far a road wheel is steered by the steering wheel, the joint `wheel`, so that all road
 * wheels roll about one centre on the line of the axle that does not steer.
 *
 * The middle of the axle turns by the steering wheel's turn over the ratio. A road wheel that
 * stands beside it by `offset` sees the same centre from there. An angle within 0.005 degrees
 * keeps its axle line within 1 mm of the centre on a circle of 10 m radius.
 *
 * @param props.id The joint that steers the road wheel.
 * @param props.ratio Degrees of the steering wheel for one of the axle's middle.
 * @param props.wheelbase From the steered axle to the other, metres.
 * @param props.offset From the axle's middle to the wheel, metres, positive on the side a
 *   positive turn steers toward.
 * @reference [PhysX](https://github.com/NVIDIA-Omniverse/PhysX): the angle of each wheel
 *   about the common centre
 */
export function steerWheel<D extends string>(props: {
  readonly id: string;
  readonly ratio: Measure<D>;
  readonly wheelbase: Measure<D>;
  readonly offset: Measure<D>;
}): IAutoMovieModelDeclaration.IBind<IAutoMovieModelCouplingFormula, D> {
  const { id, ratio, wheelbase, offset } = props;
  const middle = {
    type: "tan",
    of: { type: "/", left: "leader", right: ratio },
  } as const;
  return {
    type: "formula",
    id: `${id}Steering`,
    leader: { of: "wheel" },
    follower: { of: id },
    within: 0.005,
    value: {
      type: "atan",
      of: {
        type: "/",
        left: middle,
        right: {
          type: "-",
          left: 1,
          right: {
            type: "*",
            left: { type: "/", left: offset, right: wheelbase },
            right: middle,
          },
        },
      },
    },
  };
}

type Measure<D extends string> = IAutoMovieModelDeclaration.IBind<number, D>;
