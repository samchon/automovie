import {
  AutoMovieArchetypeHorse,
  AutoMovieArchetypeQuadruped,
  AutoMovieArchetypeTrajectory,
} from "@automovie/archetypes";
import type {
  IAutoMovieModelPart,
  IAutoMovieTransform,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { vclose } from "../../../../test/src/features/internal/vclose";

/**
 * A ridden horse reads the same at a second however its seconds are read: in
 * order, repeated, shuffled or reversed, through its placement, its contacts'
 * frames or its posed model.
 *
 * Scenarios:
 *
 * 1. A stock horse trotting 3.6 m/s down a 6 s timed trajectory is read at 37
 *    seconds in order: its placement, its seat and stirrup frames and every
 *    part of its posed model.
 * 2. Read again in reverse, then in a shuffled order with each second twice, and
 *    with the model read before the frames, every value matches the first
 *    reading within 1e-12.
 */
export function test_archetypes_animals_ride_read_order(): void {
  const horse: ReturnType<typeof AutoMovieArchetypeHorse.create> =
    AutoMovieArchetypeHorse.create({}, 1);
  const ride = AutoMovieArchetypeQuadruped.ride(
    horse,
    AutoMovieArchetypeTrajectory.timed("horse", [
      { time: 0, x: 0, z: 0 },
      { time: 6, x: 0, z: 21.6 },
    ]),
    "trot",
  );
  const contacts = ["seat", "leftStirrup", "rightStirrup"] as const;
  const seconds: number[] = Array.from(
    { length: 37 },
    (_: unknown, i: number): number => i / 6,
  );
  function reading(at: number, modelFirst: boolean): IAutoMovieTransform[] {
    const model: IAutoMovieTransform[] = [];
    function parts(): void {
      for (const part of ride.at(at).archetype.parts as IAutoMovieModelPart[])
        if (part.transform !== undefined && part.transform !== null)
          model.push(part.transform);
    }
    if (modelFirst) parts();
    const frames: IAutoMovieTransform[] = [
      ride.at(at).placement,
      ...contacts.map((id): IAutoMovieTransform => ride.frame(id, at)),
    ];
    if (!modelFirst) parts();
    return [...frames, ...model];
  }
  const first: IAutoMovieTransform[][] = seconds.map(
    (at: number): IAutoMovieTransform[] => reading(at, false),
  );
  function same(
    label: string,
    order: readonly number[],
    modelFirst: boolean,
  ): void {
    for (const k of order) {
      const again: IAutoMovieTransform[] = reading(seconds[k]!, modelFirst);
      TestValidator.predicate(
        `${label} at ${seconds[k]} s`,
        again.length === first[k]!.length &&
          again.every(
            (frame: IAutoMovieTransform, j: number): boolean =>
              vclose(frame.translation, first[k]![j]!.translation, 1e-12) &&
              Math.abs(frame.rotation.x - first[k]![j]!.rotation.x) <= 1e-12 &&
              Math.abs(frame.rotation.y - first[k]![j]!.rotation.y) <= 1e-12 &&
              Math.abs(frame.rotation.z - first[k]![j]!.rotation.z) <= 1e-12 &&
              Math.abs(frame.rotation.w - first[k]![j]!.rotation.w) <= 1e-12,
          ),
      );
    }
  }
  same(
    "reversed",
    seconds.map((_: number, i: number): number => seconds.length - 1 - i),
    false,
  );
  // A fixed shuffle with each second twice: 7 is coprime to 37.
  same(
    "shuffled and repeated, the model first",
    [...seconds, ...seconds].map(
      (_: number, i: number): number => (i * 7) % seconds.length,
    ),
    true,
  );
}
