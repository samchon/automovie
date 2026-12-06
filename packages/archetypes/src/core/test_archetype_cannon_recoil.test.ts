import {
  AutoMovieArchetypeCannon,
  AutoMovieArchetypeRefusal,
  type AutoMovieArchetype,
} from "@automovie/archetypes";
import {
  AutoMovieEngineEntity,
  AutoMovieEngineModelValidation,
} from "@automovie/engine";
import type {
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionProp,
} from "@automovie/interface";
import { AutoMovieMotionProp } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { archetypeExtent } from "../../../../tooling/test-runner/src/support/archetypes/archetypeExtent";

/**
 * A field gun's recoil track, played by the prop law, runs the gun back on
 * firing and brings it to rest at its run.
 *
 * Scenarios, at four seeds:
 *
 * 1. The played recoil holds 0 before the shot and the gun's `recoil` after its
 *    end, rises monotonically between, and stops.
 * 2. It starts at the speed the 6.1 lb shot's momentum at 1439 ft/s gives the
 *    gun's mass, and lasts twice the run over that speed.
 * 3. A later shot second shifts the played recoil whole.
 * 4. At the run's end the whole carriage and tube stand the run behind where they
 *    stood, and the pose is an admitted model.
 * 5. A naval gun, which has no recoil slider, is refused at `kind`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the recoil track, the shot second, the held ends, the momentum's speed and the posed model at the run's end.
 * @evidence contracts/development/testing.md#behavioral-verification Plays the archetype's recoil track over the gun's own entity through `AutoMovieMotionProp.articulate`, samples the planned slider travel and measures the posed model's translation.
 * @evidence contracts/development/testing.md#independent-expectations The speed comes from the read shot mass and muzzle velocity over the gun's mass and the duration from the even braking `2 run / v`; a wrong mass, run or start fails them.
 */
export function test_archetype_cannon_recoil(): void {
  const findings: string[] = [];
  for (const seed of [0, 3, 7, 12]) {
    const gun: AutoMovieArchetype<
      AutoMovieArchetypeCannon.Affordance,
      AutoMovieArchetypeCannon.Dimension
    > = AutoMovieArchetypeCannon.create({ kind: "fieldGun" }, seed);
    const run: number = gun.dimensions.recoil!;
    const speed: number = (6.1 * LB * 1439 * FT) / gun.dimensions.mass!;
    const duration: number = (2 * run) / speed;
    const plan: IAutoMovieMotionEntityPlan<string> = played(gun, 2);
    function travel(seconds: number): number {
      return plan.pose(seconds).travels.recoil ?? 0;
    }
    if (!(Math.abs(plan.end - plan.start - duration) <= 1e-9))
      findings.push(`@${seed}: the recoil lasts ${plan.end - plan.start} s`);
    if (
      travel(1) !== 0 ||
      travel(2 + duration) !== run ||
      travel(3 + duration) !== run
    )
      findings.push(`@${seed}: the recoil does not hold its ends`);
    const step: number = 1e-6;
    if (!(Math.abs((travel(2 + step) - travel(2)) / step - speed) <= 1e-3))
      findings.push(`@${seed}: it does not start at the momentum's speed`);
    if (
      !(
        Math.abs((travel(2 + duration) - travel(2 + duration - step)) / step) <=
        1e-3
      )
    )
      findings.push(`@${seed}: it does not stop`);
    let last: number = -1;
    for (let k: number = 0; k <= 100; k++) {
      const x: number = travel(2 + (duration * k) / 100);
      if (!(x >= last - 1e-12 && x >= 0 && x <= run))
        findings.push(`@${seed}: the run goes forward at step ${k}`);
      last = x;
    }
    const later: IAutoMovieMotionEntityPlan<string> = played(gun, 5);
    for (const t of [2, 2.5, 3, 2 + duration])
      if (
        !(
          Math.abs((later.pose(t + 3).travels.recoil ?? 0) - travel(t)) <= 1e-12
        )
      )
        findings.push(`@${seed}: the recoil is not the shot second's alone`);
    const back: AutoMovieArchetype<
      AutoMovieArchetypeCannon.Affordance,
      AutoMovieArchetypeCannon.Dimension
    > = gun.articulate({ recoil: travel(2 + duration) });
    for (const part of ["trail", "chase"]) {
      const moved: number =
        archetypeExtent(gun, "z", [part]).low -
        archetypeExtent(back, "z", [part]).low;
      if (!(Math.abs(moved - run) <= 1e-6))
        findings.push(`@${seed}: the ${part} runs back ${moved} m, not ${run}`);
    }
    if (!AutoMovieEngineModelValidation.validateModel({ model: back }).success)
      findings.push(`@${seed}: the recoiled pose is refused`);
  }
  let refused: unknown = null;
  try {
    AutoMovieArchetypeCannon.recoil(
      AutoMovieArchetypeCannon.create({ kind: "navalGun" }, 1),
      0,
    );
  } catch (error) {
    refused = error;
  }
  if (
    !(refused instanceof AutoMovieArchetypeRefusal && refused.axis === "kind")
  )
    findings.push("a naval gun's recoil is not refused");
  TestValidator.equals(
    "a field gun recoils by its track and comes to rest",
    findings,
    [],
  );
}

/** A pound, kilograms. */
const LB: number = 0.45359237;

/** A foot, metres. */
const FT: number = 0.3048;

/* The gun's recoil from a shot second played by the prop law. */
function played(
  gun: AutoMovieArchetype<
    AutoMovieArchetypeCannon.Affordance,
    AutoMovieArchetypeCannon.Dimension
  >,
  start: number,
): IAutoMovieMotionEntityPlan<string> {
  const result:
    | IAutoMovieMotionProp.ISuccess<string>
    | IAutoMovieMotionProp.IFailure = AutoMovieMotionProp.articulate<string>({
      entity: AutoMovieEngineEntity.fromModel(gun),
      placement: {
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
      tracks: [AutoMovieArchetypeCannon.recoil(gun, start)],
    });
  if (!result.success) throw new Error(result.reason);
  return result.plan;
}
