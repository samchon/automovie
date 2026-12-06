import { AutoMovieEngineSound } from "@automovie/engine";
import type {
  IAutoMovieCompiledShotSource,
  IAutoMovieProductionSoundEvent,
  IAutoMovieProductionSoundPlan,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../test/src/support/numeric/nclose";
import { productionSoundCompiled } from "../../../../test/src/support/engine/productionSoundCompiled";
import { productionSoundTimeline } from "../../../../test/src/support/engine/productionSoundTimeline";
import { shotContractFixture } from "../../../../test/src/support/engine/shotContractFixture";
import { contactFoleyFixture } from "../../../../test/src/support/engine/contactFoleyFixture";

/**
 * A recorded impact reads the earlier pose only when a participant needs it.
 *
 * Scenarios:
 *
 * 1. The lone striker uses its recorded 5 m/s and samples its track once.
 * 2. A second participant moving in the same direction at 1 m/s requires the
 *    earlier shot sample and reduces the impact to 4 m/s.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The cases state both source velocities, the resulting relative speed and the required shot samples.
 * @evidence contracts/development/testing.md#behavioral-verification Plans the real sound event with a recorded interaction and counts actual reads of the authored held track through its owned array, apart from key preparation.
 * @evidence contracts/development/testing.md#independent-expectations The recorded velocity gives 5 m/s against the still world, while the table covers one metre in one second along the same axis, leaving 4 m/s of relative speed.
 */
export function test_engine_sound_contact_foley_prior_sample(): void {
  const { eventOf, landing, node } = contactFoleyFixture;
  let samples: number = 0;
  class HeldValues extends Array<number> {
    public override slice(start?: number, end?: number): number[] {
      if (start === undefined && end === undefined) ++samples;
      return super.slice(start, end);
    }
  }
  const base: IAutoMovieCompiledShotSource = productionSoundCompiled();
  const compiled: IAutoMovieCompiledShotSource = {
    ...base,
    eventSamples: [{ id: "set-down", time: 0.5 }],
    scene: {
      ...base.scene,
      nodes: [
        node("cup", { x: 0.5, y: 0, z: -3 }, 1),
        node("table", { x: 0, y: 0, z: -3 }, 1),
      ],
    },
    shot: {
      ...base.shot,
      objectMotions: [
        {
          id: "contact-placement",
          name: null,
          duration: 1,
          loop: "none",
          tracks: [
            {
              channel: { kind: "node", node: "cup", path: "translation" },
              times: [0],
              values: new HeldValues(0.5, 0, -3),
              interpolation: "step",
            },
            {
              channel: { kind: "node", node: "table", path: "translation" },
              times: [0, 1],
              values: [0, 0, -3, 1, 0, -3],
              interpolation: "linear",
            },
          ],
        },
      ],
      events: [landing("recorded", 0.5, { x: 5, y: 0, z: 0 })],
    },
  };
  function planContact(subjects: string[]): IAutoMovieProductionSoundEvent.IContact {
    samples = 0;
    const shot: string = compiled.shot.id;
    const plan: IAutoMovieProductionSoundPlan =
      AutoMovieEngineSound.deriveProductionSoundPlan({
        timeline: productionSoundTimeline(),
        contracts: new Map([
          [
            shot,
            shotContractFixture(shot, [
              {
                id: "set-down",
                kind: "contact",
                window: { from: 0.4, to: 0.6 },
                subjects,
                predicates: [],
              },
            ]),
          ],
        ]),
        compiled: new Map([[shot, compiled]]),
      });
    return eventOf(plan, "set-down").contact!;
  }

  const lone: IAutoMovieProductionSoundEvent.IContact = planContact(["cup"]);
  TestValidator.equals(
    "lone striker only samples the current pose",
    samples,
    1,
  );
  TestValidator.predicate(
    "recorded speed against the world",
    nclose(lone.impactSpeed, 5, 1e-9),
  );

  const pair: IAutoMovieProductionSoundEvent.IContact = planContact([
    "cup",
    "table",
  ]);
  TestValidator.equals("moving pair samples both poses", samples, 2);
  TestValidator.predicate(
    "relative speed against the moving table",
    nclose(pair.impactSpeed, 4, 1e-9),
  );
}
