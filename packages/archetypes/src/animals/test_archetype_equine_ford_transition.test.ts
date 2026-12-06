import {
  AutoMovieArchetypeEquineFord,
  AutoMovieArchetypeFrame,
  AutoMovieArchetypeHorse,
  type AutoMovieArchetypeEquineFordPlan,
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
 * An equid's crossing keeps both handoffs on the film clock.
 *
 * Scenarios:
 *
 * 1. The wade and climb each travel eight metres at the swim's 1.2 m/s on a broad
 *    bed. The 4.8-metre swim lasts four seconds and each handoff owns its
 *    start, finishing after 0.6 seconds.
 * 2. At both handoffs the placement follows the trajectory's authored heading and
 *    speed. The displayed part frames at repeated and reverse-order samples
 *    agree, including the four phase boundaries.
 * 3. When the swim lasts only as long as the first handoff, the swim and land
 *    events share a second and landing owns that time in every seek order.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the known distances, clocks, heading, and half-open handoffs.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the published events, placements, and displayed part frames from the public Ford sampler at its exact cuts and out of order.
 * @evidence contracts/development/testing.md#independent-expectations Distances divided by the authored common speed determine the boundaries. The world heading independently determines placement at each sample's trajectory distance.
 */
export function test_archetype_equine_ford_transition(): void {
  const gaitDistance: number = 8;
  const swimDistance: number = 4.8;
  const speed: number = 1.2;
  const duration: number = 0.6;
  const heading: number = 37;
  const horse: ReturnType<typeof AutoMovieArchetypeHorse.create> =
    AutoMovieArchetypeHorse.create({ tack: "bare" }, 1);
  const params: AutoMovieArchetypeEquineFordPlan.IParams = {
    water: 1.85,
    footing: {
      planes: [
        {
          id: "bed",
          origin: { x: 0, y: 0, z: 0 },
          x: [-50, 50],
          z: [-25, 50],
          slope: { x: 0, z: 0 },
        },
      ],
    },
    start: { x: 0, z: 0, heading },
    entry: {
      legs: [{ kind: "straight", length: gaitDistance }],
      cruise: speed,
      speed,
      gait: "walk",
    },
    swim: {
      length: swimDistance,
      speed,
      cycle: 1.1,
      immersion: 0.12,
      neck: 25,
    },
    recovery: {
      legs: [{ kind: "straight", length: gaitDistance }],
      cruise: speed,
      speed,
      gait: "walk",
    },
    transition: duration,
  };
  const clip: ReturnType<typeof AutoMovieArchetypeEquineFord.create> =
    AutoMovieArchetypeEquineFord.create(horse, params);
  const float: number = gaitDistance / speed;
  const land: number = float + swimDistance / speed;
  const expected: Readonly<
    Record<AutoMovieArchetypeEquineFordPlan.Event, number>
  > = {
    float,
    swim: float + duration,
    land,
    climb: land + duration,
  };
  const before: number = 1e-4;
  const boundaries: readonly (readonly [
    AutoMovieArchetypeEquineFordPlan.Event,
    AutoMovieArchetypeEquineFordPlan.Phase,
    AutoMovieArchetypeEquineFordPlan.Phase,
  ])[] = [
    ["float", "wading", "floating"],
    ["swim", "floating", "swimming"],
    ["land", "swimming", "landing"],
    ["climb", "landing", "climbing"],
  ];
  for (const [event, previous, at] of boundaries) {
    const seconds: number = clip.events[event];
    TestValidator.predicate(
      event + " occurs at the authored distance and duration",
      nclose(seconds, expected[event], 1e-12),
    );
    TestValidator.equals(
      event + " owns the next phase",
      clip.sample(seconds).phase,
      at,
    );
    TestValidator.equals(
      event + " excludes the preceding instant",
      clip.sample(seconds - before).phase,
      previous,
    );
  }

  const samples: number[] = [
    clip.events.float - before,
    clip.events.float,
    clip.events.float + duration / 2,
    clip.events.swim,
    clip.events.land - before,
    clip.events.land,
    clip.events.land + duration / 2,
    clip.events.climb,
  ];
  const baseline: IAutoMovieTransform[][] = samples.map(displayed);
  const yaw: number = (heading * Math.PI) / 180;
  for (let index: number = samples.length - 1; index >= 0; index--) {
    const seconds: number = samples[index]!;
    const at: IAutoMovieTransform = clip.sample(seconds).placement;
    const distance: number = seconds * speed;
    TestValidator.predicate(
      "the two cuts keep the authored trajectory",
      nclose(at.translation.x, distance * Math.sin(yaw), 1e-11) &&
        nclose(at.translation.z, distance * Math.cos(yaw), 1e-11),
    );
    const reread: IAutoMovieTransform[] = displayed(seconds);
    TestValidator.predicate(
      "displayed parts agree after seeking across the two cuts",
      reread.length === baseline[index]!.length &&
        reread.every(({ translation, rotation }, part: number): boolean => {
          const first: IAutoMovieTransform = baseline[index]![part]!;
          return (
            vclose(translation, first.translation, 1e-12) &&
            qclose(rotation, first.rotation, 1e-12)
          );
        }),
    );
  }

  const coincident: typeof clip = AutoMovieArchetypeEquineFord.create(horse, {
    ...params,
    swim: { ...params.swim, length: speed * duration },
  });
  const shared: number = coincident.events.land;
  TestValidator.equals(
    "swim and land share one film second",
    coincident.events.swim,
    shared,
  );
  TestValidator.equals(
    "both markers are kept at the coincident time",
    coincident.instants
      .filter(
        ({ time, label }): boolean =>
          time === shared && (label === "swim" || label === "land"),
      )
      .map(({ label }): string => label),
    ["swim", "land"],
  );
  TestValidator.equals(
    "landing owns the exact coincident time through shuffled reads",
    [
      coincident.sample(coincident.events.climb).phase,
      coincident.sample(shared).phase,
      coincident.sample(shared - before).phase,
      coincident.sample(shared).phase,
    ],
    ["climbing", "landing", "floating", "landing"],
  );

  function displayed(seconds: number): IAutoMovieTransform[] {
    const sample: ReturnType<typeof clip.sample> = clip.sample(seconds);
    return sample.archetype.parts.map(
      (part: IAutoMovieModelPart): IAutoMovieTransform =>
        AutoMovieArchetypeFrame.compose(sample.placement, part.transform!),
    );
  }
}
