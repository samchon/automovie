import {
  AutoMovieArchetypeEquineSpanishWalk,
  AutoMovieArchetypeHorse,
  AutoMovieArchetypeRide,
  AutoMovieArchetypeTrajectory,
  type AutoMovieArchetypeEquine,
} from "@automovie/archetypes";
import type {
  IAutoMovieModelPart,
  IAutoMovieTransform,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { qclose } from "../../../../tooling/test-runner/src/support/numeric/qclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * A Spanish walk reads its named footprints once and preserves its swing.
 *
 * Scenarios:
 * 1. Both forefeet share two landing seconds. Preparation reads the base ride
 *    once at each landing, and each swing read visits only its own second.
 * 2. Reversed and repeated reads preserve the raised foreleg. The rotation
 *    returns to the base pose at both landing seconds.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Layers the public ride over a counting pose reader and observes the public pastern transforms.
 * @evidence contracts/development/testing.md#independent-expectations Two authored landing seconds and a prescribed forward trajectory determine the reads. The pose begins and ends at the base pose and raises the leg between landings.
 */
export function test_archetypes_animals_equine_spanish_walk(): void {
  const horse: ReturnType<typeof AutoMovieArchetypeHorse.create> =
    AutoMovieArchetypeHorse.create({ tack: "bare", tempo: 0 }, 43);
  const visits: number[] = [];
  const base: Ride = AutoMovieArchetypeRide.along(
    horse,
    AutoMovieArchetypeTrajectory.timed("horse", [
      { time: 0, x: 0, z: 0 },
      { time: 1, x: 0, z: 1 },
    ]),
    (
      state: AutoMovieArchetypeTrajectory.IState,
      t: number,
    ): AutoMovieArchetypeRide.IPose<
      AutoMovieArchetypeEquine.Affordance,
      AutoMovieArchetypeEquine.Dimension
    > => {
      visits.push(t);
      const { placement } = state;
      return {
        archetype: horse,
        placement: {
          ...placement,
          translation: {
            ...placement.translation,
            y: placement.translation.y + 0.5,
          },
        },
      };
    },
    [
      { time: 0, label: "leftForeOn" },
      { time: 0, label: "rightForeOn" },
      { time: 1, label: "leftForeOn" },
      { time: 1, label: "rightForeOn" },
    ],
  );
  const spanish: Ride = AutoMovieArchetypeEquineSpanishWalk.layer(base);
  const prepared: number[] = visits.splice(0);
  const seconds: readonly number[] = [0.75, 0.25, 0.75, 0.25];
  const swings: readonly IAutoMovieTransform[] = seconds.map(
    (time: number): IAutoMovieTransform => pastern(spanish, time),
  );
  TestValidator.predicate(
    "each swing read visits only its own second",
    visits.length === seconds.length &&
      visits.every((time: number, index: number): boolean =>
        nclose(time, seconds[index]!, 1e-12),
      ),
  );
  TestValidator.predicate(
    "both forefeet share each prepared landing read",
    prepared.length === 2 &&
      nclose(prepared[0]!, 0, 1e-12) &&
      nclose(prepared[1]!, 1, 1e-12),
  );
  const rest: IAutoMovieTransform = pastern(base, 0);
  TestValidator.predicate(
    "the raised foreleg repeats after a reverse seek",
    !qclose(swings[0]!.rotation, rest.rotation, 1e-6) &&
      same(swings[0]!, swings[2]!) &&
      same(swings[1]!, swings[3]!),
  );
  TestValidator.predicate(
    "both ends of the swing keep the base pose",
    same(pastern(spanish, 0), rest) && same(pastern(spanish, 1), rest),
  );
}

type Ride = AutoMovieArchetypeRide.IRide<
  AutoMovieArchetypeEquine.Affordance,
  AutoMovieArchetypeEquine.Dimension
>;

function pastern(ride: Ride, time: number): IAutoMovieTransform {
  return ride
    .at(time)
    .archetype.parts.find(
      (part: IAutoMovieModelPart): boolean => part.id === "leftForePastern",
    )!.transform!;
}

function same(a: IAutoMovieTransform, b: IAutoMovieTransform): boolean {
  return (
    vclose(a.translation, b.translation, 1e-12) &&
    qclose(a.rotation, b.rotation, 1e-12)
  );
}
