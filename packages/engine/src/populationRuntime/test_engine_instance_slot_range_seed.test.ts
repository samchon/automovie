import { AutoMovieEnginePopulationRuntime } from "@automovie/engine";
import type { IAutoMovieInstanceSlot } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { createInstanceVariationPlacement as crowd } from "../../../../tooling/test-runner/src/support/engine/createInstanceVariationPlacement";
import { namedFacts } from "../../../../tooling/test-runner/src/support/archetypes/namedFacts";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { sampleInstanceVariationSlots as slots } from "../../../../tooling/test-runner/src/support/engine/sampleInstanceVariationSlots";
import { test12ValuesClose } from "../../../../tooling/test-runner/src/support/engine/test12ValuesClose";

/**
 * Two thousand seeded member draws preserve scale, trait and palette ranges; changing the seed changes the same slots, while zero-width ranges retain their exact authored values.
 *
 * Scenarios:
 * 1. All 2,000 draws remain in the authored ranges and use every palette entry.
 * 2. A second seed changes more than 90% of scale draws; 64 fixed draws stay exact.
 * 3. The same prepared reader reproduces its full records in reverse slot order.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Regenerates each addressed member through the actual instance-slot owner, observing scale and trait bounds, palette coverage, exact zero-width ranges, changed scales after a seed edit and exact reverse-order replay.
 * @evidence contracts/development/testing.md#independent-expectations Authored .5..1.5 and -1..1 intervals, three palette entries, 1.2/.25 fixed values and the original greater-than-90-percent threshold define the oracle independently. Two selected seeds witness sensitivity without proving all seeds or statistical independence.
 * @evidence contracts/development/common.md#meaningful-documentation Two thousand samples exercise authored bounds and palette coverage. A changed seed changes most scales, while fixed cases replay exactly.
 */
export function test_engine_instance_slot_range_seed(): void {
  const read = AutoMovieEnginePopulationRuntime.prepareInstanceSlot(crowd());
  const members: IAutoMovieInstanceSlot[] = Array.from(
    { length: COUNT },
    (_: unknown, slot: number): IAutoMovieInstanceSlot => read(slot),
  );
  const reseeded: ReturnType<typeof slots> = slots(crowd({ seed: 54_321 }));
  const fixed: ReturnType<typeof slots> = slots(
    crowd({
      count: 64,
      layout: { kind: "grid", rows: 8, columns: 8, spacing: { x: 1, z: 1 } },
      variation: {
        scale: { min: 1.2, max: 1.2 },
        palette: ["#111111"],
        traits: [{ name: "lean", min: 0.25, max: 0.25 }],
      },
    }),
  );
  TestValidator.equals(
    "a seeded value stays inside its authored range and follows its seed",
    namedFacts([
      [
        "scaleRange",
        (): boolean =>
          members.every(
            (member: (typeof members)[number]): boolean =>
              member.scale >= 0.5 && member.scale <= 1.5,
          ),
      ],
      [
        "traitRange",
        (): boolean =>
          members.every(
            (member: (typeof members)[number]): boolean =>
              member.traits.lean! >= -1 && member.traits.lean! <= 1,
          ),
      ],
      [
        "everyPaletteEntry",
        (): boolean =>
          new Set(
            members.map(
              (member: (typeof members)[number]): string => member.palette,
            ),
          ).size === 3,
      ],
      [
        "zeroWidth",
        (): boolean =>
          fixed.every(
            (member: (typeof fixed)[number]): boolean =>
              nclose(member.scale, 1.2, 1e-12) &&
              nclose(member.traits.lean!, 0.25, 1e-12),
          ),
      ],
      [
        "replay",
        (): boolean =>
          members.every((_: IAutoMovieInstanceSlot, index: number): boolean => {
            const slot: number = COUNT - 1 - index;
            return test12ValuesClose(read(slot), members[slot]);
          }),
      ],
      [
        "seedMatters",
        (): boolean =>
          members.filter(
            (member: (typeof members)[number], slot: number): boolean =>
              member.scale !== reseeded[slot]!.scale,
          ).length >
          COUNT * 0.9,
      ],
    ]),
    {
      scaleRange: true,
      traitRange: true,
      everyPaletteEntry: true,
      zeroWidth: true,
      replay: true,
      seedMatters: true,
    },
  );
}

const COUNT: number = 2_000;
