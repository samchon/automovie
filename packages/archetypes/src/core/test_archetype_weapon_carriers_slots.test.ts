import {
  AutoMovieArchetypeHolster,
  AutoMovieArchetypeRefusal,
} from "@automovie/archetypes";
import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

/**
 * A quiver's slots are the places its arrows stand: one per arrow, on the
 * mouth, inside the tube and apart from one another.
 *
 * Scenarios:
 *
 * 1. A quiver of 12 slots, the default, and of 1, 24 and 50: as many `slot`
 *    sockets as asked, each facing up on the mouth's plane and inside the
 *    tube's radius, every two at least the spacing an even packing of that many
 *    in the mouth gives apart, half the mouth's diameter over the square root
 *    of the count.
 * 2. A quiver count of 0, 51 or 2.5 is refused with the axis `slots`.
 * 3. A holster's parameters cannot carry slots.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines authored counts, physical slot placement at the mouth, spacing and invalid count cases.
 * @evidence contracts/development/testing.md#behavioral-verification Builds real carrier props at the tested counts and reads the emitted slot frames and collider boundary. It checks missing, crowded, tilted or physically outlying slots.
 * @evidence contracts/development/testing.md#independent-expectations Uses the stated capacity bound and independent disk spacing scale from radius divided by the square root of count. The measured mouth constrains each slot position.
 */
export function test_archetype_weapon_carriers_slots(): void {
  const findings: string[] = [];
  function slotsOf(
    carrier: ReturnType<typeof AutoMovieArchetypeHolster.create>,
  ): IAutoMovieAffordance[] {
    return carrier.affordances.filter((a: IAutoMovieAffordance): boolean =>
      a.id.startsWith("slot"),
    );
  }
  function upright(a: IAutoMovieAffordance): boolean {
    return Math.abs(Math.abs(a.frame.rotation.w) - 1) < 1e-12;
  }

  // 1. A quiver's slots spread over its mouth.
  for (const count of [undefined, 1, 24, 50] as const) {
    const quiver: ReturnType<typeof AutoMovieArchetypeHolster.create> =
      AutoMovieArchetypeHolster.create({ kind: "quiver", slots: count }, 3);
    const n: number = count ?? 12;
    const slots: IAutoMovieAffordance[] = slotsOf(quiver);
    const r: number = quiver.dimensions.diameter! / 2;
    const mouth: number = quiver.affordance("socket").frame.translation.y;
    if (slots.length !== n)
      findings.push(`quiver of ${n}: ${slots.length} slots`);
    for (const slot of slots) {
      const at: IAutoMovieVector3 = slot.frame.translation;
      if (
        Math.abs(at.y - mouth) > 1e-12 ||
        !(Math.hypot(at.x, at.z) < r) ||
        !upright(slot)
      )
        findings.push(`quiver of ${n}: ${slot.id} is off the mouth`);
    }
    for (let i: number = 0; i < slots.length; i++)
      for (let j: number = i + 1; j < slots.length; j++)
        if (
          !(
            AutoMovieEngineVector3.length(
              AutoMovieEngineVector3.subtract(
                slots[i]!.frame.translation,
                slots[j]!.frame.translation,
              ),
            ) >=
            r / Math.sqrt(n)
          )
        )
          findings.push(
            `quiver of ${n}: ${slots[i]!.id} crowds ${slots[j]!.id}`,
          );
  }

  // 2. Counts outside a quiver's capacity, or not whole.
  for (const slots of [0, 51, 2.5]) {
    let refused: AutoMovieArchetypeRefusal | null = null;
    try {
      AutoMovieArchetypeHolster.create({ kind: "quiver", slots });
    } catch (error) {
      refused = error instanceof AutoMovieArchetypeRefusal ? error : null;
    }
    if (refused === null || refused.axis !== "slots")
      findings.push(`a quiver of ${slots} slots was not refused`);
  }
  TestValidator.equals("carriers place their items' slots", findings, []);

  // 3. A holster takes no slots; its variant rejects them before any draw.
  const holsterSlots: {
    kind: "holster";
    slots: number;
  } extends AutoMovieArchetypeHolster.IParams
    ? true
    : false = false;
  TestValidator.equals("a holster has no slots", holsterSlots, false);
}
