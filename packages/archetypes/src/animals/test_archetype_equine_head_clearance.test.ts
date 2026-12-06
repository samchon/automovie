import {
  AutoMovieArchetypeEquineExpression,
  AutoMovieArchetypeHorse,
  AutoMovieArchetypeRefusal,
  AutoMovieArchetypeRide,
  AutoMovieArchetypeTrajectory,
  type AutoMovieArchetypeEquine,
  type AutoMovieArchetypeEquineExpressionCue,
} from "@automovie/archetypes";
import type {
  IAutoMovieModelPart,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * A muzzle reach can touch its bearing forelimb. A reach that crosses that
 * limb to reach a point outside its bearing radius refuses when checked.
 *
 * Scenarios:
 *
 * 1. Fixed targets inside and on the lateral bearing boundary are admitted.
 * 2. A target one millimetre farther out refuses during layer creation.
 * 3. A tracked target at that same point is admitted when the sampled humerus
 *    is translated toward it or widened.
 * 4. Swapping the two humeri in the parts list preserves the refusal's
 *    obstructing part and overlap.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers inclusive bearing, the reach instants and when a fixed or tracked target refuses.
 * @evidence contracts/development/testing.md#behavioral-verification Layers fixed and tracked reaches on a seeded horse through public APIs. A displayed bar offset changes bearing at a sample, and the refusal identifies the obstructing bar and its positive overlap in metres.
 * @evidence contracts/development/testing.md#independent-expectations The humerus axis lies in a sagittal plane. At fixed Y and Z, increasing positive X separation increases perpendicular distance, while moving the bar toward the target reduces that distance. The same stationary pose and target give the same overlap at either fully held second.
 */
export function test_archetype_equine_head_clearance(): void {
  const horse: ReturnType<typeof AutoMovieArchetypeHorse.create> =
    AutoMovieArchetypeHorse.create({ tack: "bare" }, 7);
  const plan: AutoMovieArchetypeTrajectory.IPlan =
    AutoMovieArchetypeTrajectory.timed(horse.archetype, [
      { time: 0, x: 0, z: 0 },
      { time: 2, x: 0, z: 0 },
    ]);
  const ride: AutoMovieArchetypeRide.IRide<
    AutoMovieArchetypeEquine.Affordance,
    AutoMovieArchetypeEquine.Dimension
  > = AutoMovieArchetypeRide.along(horse, plan);
  // Here the represented bearing distance and bound are both
  // 0.09104106983564335 m. The squared calculation rounds one ulp outside.
  const boundary: IAutoMovieVector3 = {
    x: 0.26556560404003127,
    y: 1.00155827683559,
    z: 0.6017708196822487,
  };
  const step: number = 0.001;
  const outside: IAutoMovieVector3 = { ...boundary, x: boundary.x + step };
  const cue: AutoMovieArchetypeEquineExpressionCue.IReach = {
    kind: "reach",
    act: "groom",
    from: 0,
    to: 2,
    ease: 0.25,
    gap: 0,
    target: { kind: "point", point: boundary },
  };
  AutoMovieArchetypeEquineExpression.layer(horse, ride, [
    {
      ...cue,
      target: { kind: "point", point: { ...boundary, x: boundary.x - step } },
    },
  ]).at(1);
  AutoMovieArchetypeEquineExpression.layer(horse, ride, [cue]).at(1);
  const fixedDepth: number = overlap(() =>
    AutoMovieArchetypeEquineExpression.layer(horse, ride, [
      { ...cue, target: { kind: "point", point: outside } },
    ]),
  );

  const left: number = horse.parts.findIndex(
    (part: IAutoMovieModelPart): boolean => part.id === "leftForeHumerus",
  );
  const right: number = horse.parts.findIndex(
    (part: IAutoMovieModelPart): boolean => part.id === "rightForeHumerus",
  );
  const humerus: IAutoMovieModelPart = horse.parts[left]!;
  const { geometry, transform } = humerus;
  if (
    transform === null ||
    geometry.type !== "primitive" ||
    (geometry.shape.type !== "capsule" && geometry.shape.type !== "cylinder")
  )
    throw new Error("Expected the horse's left humerus to be a posed bar.");

  const moved: IAutoMovieModelPart[] = [...horse.parts];
  moved[left] = {
    ...humerus,
    transform: {
      ...transform,
      translation: {
        ...transform.translation,
        x: transform.translation.x + 2 * step,
      },
    },
  };
  // Moving the target by step can increase its axis distance by at most step.
  const widened: IAutoMovieModelPart[] = [...horse.parts];
  widened[left] = {
    ...humerus,
    geometry: {
      ...geometry,
      shape: { ...geometry.shape, radius: geometry.shape.radius + 2 * step },
    },
  };
  const reordered: IAutoMovieModelPart[] = [...horse.parts];
  reordered[left] = horse.parts[right]!;
  reordered[right] = humerus;
  const frames: IAutoMovieTransform[] = horse.affordances.map(
    (contact) => contact.frame,
  );
  const shifted: typeof horse = horse.reposed(moved, frames);
  const wider: typeof horse = horse.reposed(widened, frames);
  const swapped: typeof horse = horse.reposed(reordered, frames);
  const moving: AutoMovieArchetypeRide.IRide<
    AutoMovieArchetypeEquine.Affordance,
    AutoMovieArchetypeEquine.Dimension
  > = AutoMovieArchetypeRide.along(horse, plan, (state, t) => ({
    archetype:
      t === 0.25 ? shifted : t === 0.75 ? wider : t === 1.25 ? swapped : horse,
    placement: state.placement,
  }));
  const tracked: AutoMovieArchetypeEquineExpression.IRide<
    AutoMovieArchetypeEquine.Affordance,
    AutoMovieArchetypeEquine.Dimension
  > = AutoMovieArchetypeEquineExpression.layer(horse, moving, [
    { ...cue, target: { kind: "track", at: (): IAutoMovieVector3 => outside } },
  ]);
  tracked.at(0);
  tracked.at(0.25);
  tracked.at(0.75);
  tracked.at(2);
  TestValidator.predicate(
    "grooming begins and ends its hold at the authored seconds",
    tracked.instants.some(
      ({ time, label }) => time === 0.25 && label === "groomOn",
    ) &&
      tracked.instants.some(
        ({ time, label }) => time === 1.75 && label === "groomOff",
      ),
  );
  TestValidator.predicate(
    "the tracked sample reports the same overlap in the same displayed pose",
    nclose(
      overlap(() => tracked.at(1)),
      fixedDepth,
      1e-12,
    ),
  );
  TestValidator.predicate(
    "the overlap still belongs to the left humerus after the parts are swapped",
    nclose(
      overlap(() => tracked.at(1.25)),
      fixedDepth,
      1e-12,
    ),
  );
  tracked.at(0.75);
}

function overlap(read: () => unknown): number {
  try {
    read();
  } catch (error) {
    if (!(error instanceof AutoMovieArchetypeRefusal)) throw error;
    const match: RegExpExecArray | null =
      /^the head reaches the target only through the leftForeHumerus, by (.+) m$/.exec(
        error.reason,
      );
    const depth: number = Number(match?.[1]);
    TestValidator.predicate(
      "the refusal gives the head's positive overlap with the humerus in metres",
      error.kind === "parameter" && error.axis === "target" && depth > 0,
    );
    return depth;
  }
  throw new Error("Expected the head to overlap the humerus.");
}
