import type {
  IAutoMovieSoftBodyResolvedAnchor,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../test/src/features/internal/nclose";
import { qclose } from "../../../../test/src/features/internal/qclose";
import { vclose } from "../../../../test/src/features/internal/vclose";
import {
  ClothCapsuleExchangeFixture,
} from "../../../../test/src/support/motions/entity/internal/ClothCapsuleExchangeFixture";

type IExchange = ClothCapsuleExchangeFixture.IExchange;
type IPlan = ClothCapsuleExchangeFixture.IPlan;
const { fixture, poles, prepare, refuses }: typeof ClothCapsuleExchangeFixture = ClothCapsuleExchangeFixture;

/**
 * Read a fixed-attitude capsule's prepared translation on separated cloth steps.
 *
 * Scenarios:
 * 1. The mounted poles move between keys while the cloth and pin samples hold.
 *    Exact keys and out-of-range seeks agree with the default held plan.
 * 2. A rounded film span reads the corresponding fraction of its solver step.
 * 3. Rotation and a projected contact each refuse clear translation playback.
 * 4. An opening tangent and a sweep through a triangle placed by its initial pins both refuse.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the placed sweep, its clock, the paired held case and the unsupported cases.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the exchange and the actual mounted capsule through the public entry points at authored and off-grid film times, then exercises located playback refusals.
 * @evidence contracts/development/testing.md#independent-expectations At three quarters of a metre per second the root moves 3/32 m in an eighth of a second. The mounted poles add 1/4 m in X and extend to plus and minus 1/2 m in Z. The crossing capsule travels from y = -1 to y = 1. At the midpoint its axis crosses the triangle with pins placed at x = 2, while the rest triangle is entirely at x <= 0.
 */
export function test_motions_entity_cloth_capsule_exchange_clear_translation(): void {
  const props: IExchange = fixture();
  const { start }: IExchange = props;
  const far: IExchange = {
    ...props,
    from: { ...props.from, position: { x: -9 / 4, y: 0, z: 0 } },
  };
  const held: IPlan = prepare(far);
  const clear: IPlan = prepare({ ...far, playback: "clear-translation" });
  const tolerance: number = 1e-12;
  const mid: number = start + 1 / 8;
  const [a, b]: readonly [IAutoMovieVector3, IAutoMovieVector3] = poles(
    clear,
    mid,
  );
  TestValidator.predicate(
    "the placed capsule translates from the opening velocity at an off-grid second",
    vclose(held.prop.pose(mid).root.position, far.from.position, tolerance) &&
      vclose(clear.prop.pose(mid).root.position, { x: -69 / 32, y: 0, z: 0 }, tolerance) &&
      vclose(a, { x: -61 / 32, y: 0, z: -1 / 2 }, tolerance) &&
      vclose(b, { x: -61 / 32, y: 0, z: 1 / 2 }, tolerance) &&
      qclose(clear.prop.pose(mid).root.rotation, far.from.rotation, tolerance) &&
      clear.prop.rate(mid) === null,
  );
  TestValidator.predicate(
    "every exact key and the outer holds keep their original pose and cloth state",
    clear.prop.start === start && clear.prop.end === start + 3 / 4 &&
      [start + 1, start + 3 / 4, start + 1 / 2, start + 1 / 4, start, start - 1]
        .every((t: number): boolean =>
          vclose(clear.prop.pose(t).root.position, held.prop.pose(t).root.position, tolerance) &&
          qclose(clear.prop.pose(t).root.rotation, held.prop.pose(t).root.rotation, tolerance) &&
          clear.at(t).positions.every((x: number, i: number): boolean => nclose(x, held.at(t).positions[i]!, tolerance)) &&
          clear.at(t).velocities.every((x: number, i: number): boolean => nclose(x, held.at(t).velocities[i]!, tolerance)) &&
          vclose(clear.at(t).propVelocity, held.at(t).propVelocity, tolerance),
        ) &&
      nclose(clear.at(start + 5 / 8).positions[3]!, 1, tolerance) &&
      nclose(clear.at(start + 3 / 4).positions[3]!, 9 / 8, tolerance) &&
      vclose(clear.prop.pose(mid).root.position, { x: -69 / 32, y: 0, z: 0 }, tolerance),
  );

  const roundedStart: number = 2 ** 50;
  const rounded: IPlan = prepare({
    ...far,
    start: roundedStart,
    pins: far.pins.slice(0, 2),
    domain: {
      ...far.domain,
      solver: { ...far.domain.solver, fixedStepDuration: 3 / 5 },
    },
    playback: "clear-translation",
  });
  TestValidator.predicate(
    "half the placed film span advances half the fixed solver step",
    rounded.prop.end === roundedStart + 1 / 2 &&
      vclose(rounded.prop.pose(roundedStart + 1 / 4).root.position, { x: -81 / 40, y: 0, z: 0 }, tolerance) &&
      vclose(rounded.prop.pose(rounded.prop.end).root.position, { x: -9 / 5, y: 0, z: 0 }, tolerance),
  );

  refuses(
    {
      ...far,
      rotation: { axis: { x: 0, y: 1, z: 0 }, momentOfInertia: 1 },
      playback: "clear-translation",
    },
    "$input.playback",
  );
  refuses(
    { ...props, playback: "clear-translation" },
    "$input.playback",
    "capsule contact projection",
  );

  const tangent: IExchange = {
    ...props,
    pins: props.pins.slice(0, 2),
    from: { ...props.from, position: { x: -1 / 2, y: 0, z: 0 } },
    velocity: { x: -3 / 4, y: 0, z: 0 },
  };
  const tangentHeld: IPlan = prepare(tangent);
  TestValidator.predicate(
    "the default step departs from an opening tangent without a projection",
    vclose(
      tangentHeld.at(tangentHeld.prop.end).propVelocity,
      tangent.velocity,
      tolerance,
    ),
  );
  refuses(
    { ...tangent, playback: "clear-translation" },
    "$input.playback",
    "separation unproven",
  );

  const pins: readonly IAutoMovieSoftBodyResolvedAnchor[] = [
    { particle: 1, position: { x: 2, y: 0, z: -1 } },
    { particle: 2, position: { x: 2, y: 0, z: 1 } },
  ];
  const crossing: IExchange = {
    ...props,
    domain: { ...props.domain, rest: [0, 0, 0, -2, 0, -1, -2, 0, 1] },
    pins: [pins, pins],
    from: { ...props.from, position: { x: 3 / 4, y: -1, z: 0 } },
    velocity: { x: 0, y: 8, z: 0 },
  };
  const discrete: IPlan = prepare(crossing);
  TestValidator.predicate(
    "the actual pinned triangle has clear end placements and no particle reaction",
    nclose(discrete.at(start).positions[3]!, 2, tolerance) &&
      nclose(poles(discrete, start)[0].y, -1, tolerance) &&
      nclose(poles(discrete, discrete.prop.end)[0].y, 1, tolerance) &&
      vclose(discrete.at(discrete.prop.end).propVelocity, crossing.velocity, tolerance),
  );
  refuses(
    { ...crossing, playback: "clear-translation" },
    "$input.playback",
    "separation unproven",
  );
}
