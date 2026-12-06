import {
  AutoMovieArchetypeEquineEncounter,
  AutoMovieArchetypeHorse,
  AutoMovieArchetypeRide,
  type AutoMovieArchetypeEquine,
} from "@automovie/archetypes";
import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { equineExpressionObservation } from "../../../../test/src/support/archetypes/equineExpressionObservation";
import { nclose } from "../../../../test/src/features/internal/nclose";
import { qclose } from "../../../../test/src/features/internal/qclose";
import { vclose } from "../../../../test/src/features/internal/vclose";

/**
 * A stock oval-bodied horse reaches another horse's neck after both halt. The
 * reaching horse keeps its earlier pose when a later retreat is added. During
 * the retreat its muzzle reaches the neck's displayed position.
 */
export function test_archetypes_animals_equine_encounter(): void {
  const first = AutoMovieArchetypeHorse.create({ tack: "bare", tempo: 0 }, 43);
  const second = AutoMovieArchetypeHorse.create({ tack: "bare", tempo: 0 }, 61);
  const front = along(first, 0, 0, 0.05, 0.2);
  const mate = along(second, 0.8, 0.8, 0.05, 0.2);
  const halt: IAutoMovieVector3 = mate.at(mate.duration).placement.translation;
  const retreat = along(second, halt.x, halt.z, 0.8, 0.35);
  const act = {
    horse: 0,
    kind: "bite",
    region: "neck",
    from: 1,
    to: 3,
    ease: 0.5,
  } as const;
  const still = AutoMovieArchetypeEquineEncounter.stage(
    [first, second],
    [{ ride: front }, { ride: mate }],
    [act],
  );
  const moving = AutoMovieArchetypeEquineEncounter.stage(
    [first, second],
    [{ ride: front }, { ride: mate, retreat: { from: 1.2, ride: retreat } }],
    [act],
  );

  const stillHead = equineExpressionObservation.frame(
    still[0].at(1.15),
    "head",
  );
  const movingHead = equineExpressionObservation.frame(
    moving[0].at(1.15),
    "head",
  );
  TestValidator.predicate(
    "a later retreat leaves the earlier reaching pose intact",
    vclose(movingHead.translation, stillHead.translation) &&
      qclose(movingHead.rotation, stillHead.rotation),
  );
  const held: number = 2;
  const shown = moving[1].at(held);
  TestValidator.predicate(
    "the other horse has moved away from its original halt",
    shown.placement.translation.z - halt.z > 0.2,
  );
  const head = equineExpressionObservation.bar(moving[0].at(held), "head");
  const forward: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.subtract(head.to, head.from),
  );
  const muzzle: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
    head.to,
    forward,
    head.radius,
  );
  TestValidator.predicate(
    "the muzzle meets the neck in its current displayed pose",
    nclose(
      equineExpressionObservation.surface(
        equineExpressionObservation.bar(shown, "neck"),
        muzzle,
      ),
      0,
      1e-9,
    ),
  );
}

function along(
  animal: ReturnType<typeof AutoMovieArchetypeHorse.create>,
  x: number,
  z: number,
  length: number,
  cruise: number,
): AutoMovieArchetypeRide.IRide<
  AutoMovieArchetypeEquine.Affordance,
  AutoMovieArchetypeEquine.Dimension
> {
  return AutoMovieArchetypeRide.along(animal, {
    start: { x, z, heading: 0 },
    startSpeed: 0,
    cruise,
    endSpeed: 0,
    acceleration: 2,
    deceleration: 2,
    legs: [{ kind: "straight", length }],
  });
}
