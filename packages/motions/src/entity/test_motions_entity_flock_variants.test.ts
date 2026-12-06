import {
  AutoMovieEngineMotionFlight,
  type AutoMovieEngineMotionCrowd,
  type IAutoMovieEngineMotionPlan,
} from "@automovie/engine";
import { AutoMovieMotionFlock } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../test/src/features/internal/nclose";
import { vclose } from "../../../../test/src/features/internal/vclose";

/**
 * Pins each flock variant's choices on the same pair of starting marks.
 *
 * Scenarios:
 *
 * 1. The birds take the guide's moving target and nonzero film window.
 * 2. The school routes its two water heights to the flock plan.
 * 3. The swarm suppresses alignment while retaining the attraction radius.
 * 4. Member order and seeded poses survive shuffled reads and a second plan.
 * 5. The swarm accepts equal repulsion and attraction and rejects less attraction.
 */
export function test_motions_entity_flock_variants(): void {
  const common: AutoMovieEngineMotionCrowd.IFlock = {
    agents: [
      { at: { x: -2, y: 0.05, z: 1 }, velocity: { x: 0, y: -1, z: 1 } },
      { at: { x: 0, y: 0.95, z: 1 }, velocity: { x: 1, y: 1, z: 0 } },
    ],
    repulsion: 0.25,
    orientation: 3,
    attraction: 4,
    speed: 1,
    turn: 90,
    vision: 360,
    noise: 2,
    seed: "flock-variants",
    start: 8,
    end: 9,
  };
  const flight: ReturnType<typeof AutoMovieEngineMotionFlight.prepare> =
    AutoMovieEngineMotionFlight.prepare({
      start: {
        position: { x: 2, y: 1, z: 3 },
        heading: 0,
        climb: 0,
        speed: 2,
        time: 8,
      },
      legs: [{ type: "climb", length: 2, angle: 0, speed: 2 }],
      acceleration: 1,
      deceleration: 1,
    });
  if (!flight.success) throw new Error(flight.fix);

  const { start, end, orientation, ...swarm }: AutoMovieEngineMotionCrowd.IFlock =
    common;
  const birds: AutoMovieMotionFlock.IBirds = {
    ...swarm,
    orientation,
    guide: flight.value,
  };
  const cases: IVariant[] = [
    {
      name: "birds",
      actual: AutoMovieMotionFlock.birds(birds),
      expected: AutoMovieMotionFlock.plan({
        ...common,
        goal: (t) => flight.value.at(t).transform.position,
      }),
    },
    {
      name: "school",
      actual: AutoMovieMotionFlock.school({ ...common, bottom: 0, surface: 1 }),
      expected: AutoMovieMotionFlock.plan({ ...common, floor: 0, ceiling: 1 }),
    },
    {
      name: "swarm",
      actual: AutoMovieMotionFlock.swarm({ ...swarm, start, end }),
      expected: AutoMovieMotionFlock.plan({
        ...common,
        orientation: common.repulsion,
      }),
    },
  ];

  for (const { name, actual, expected } of cases) {
    if (!actual.success) throw new Error(`${name}: ${actual.fix}`);
    if (!expected.success) throw new Error(expected.fix);
    TestValidator.equals(`${name} member count`, actual.value.agents.length, 2);
    for (const [index, plan] of actual.value.agents.entries()) {
      const reference: IAutoMovieEngineMotionPlan = expected.value.agents[index]!;
      TestValidator.predicate(
        `${name} member ${index} uses its starting mark and film window`,
        nclose(plan.start, 8, 1e-9) &&
          nclose(plan.end, 9, 1e-9) &&
          vclose(plan.at(8).transform.position, common.agents[index]!.at, 1e-9),
      );
      for (const t of [8.8, 8.3, 8.55, 8.8])
        TestValidator.predicate(
          `${name} member ${index} routes the authored variant at ${t}`,
          vclose(plan.at(t).transform.position, reference.at(t).transform.position, 1e-9),
        );
    }
  }

  const admitted: AutoMovieMotionFlock.IResult = AutoMovieMotionFlock.swarm({
    ...swarm,
    start,
    end,
    attraction: common.repulsion,
  });
  const refused: AutoMovieMotionFlock.IResult = AutoMovieMotionFlock.swarm({
    ...swarm,
    start,
    end,
    attraction: common.repulsion / 2,
  });
  TestValidator.predicate(
    "the collapsed alignment zone can meet attraction",
    admitted.success,
  );
  TestValidator.predicate(
    "a shorter attraction zone reports its axis",
    !refused.success && refused.type === "zones" && refused.axis === "attraction",
  );
}

/** One template and the explicit public call that specifies its decisions. */
interface IVariant {
  name: string;
  actual: AutoMovieMotionFlock.IResult;
  expected: AutoMovieMotionFlock.IResult;
}
