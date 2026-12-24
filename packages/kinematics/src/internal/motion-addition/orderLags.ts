import { AutoMovieGeometryDependency } from "@automovie/geometry";
import type { IAutoMovieResolvedStaging, IAutoMovieStagingResult } from "@automovie/interface";

import type { IAdditionWork } from "./IAdditionWork";
import { coordinateName } from "./coordinateName";
import { refuseAddition } from "./refuseAddition";

/** A coordinate that is changed. */
interface ISlot {
  readonly body: number;
  readonly coordinate: number;
}

/**
 * Order the changed coordinates so that each comes after those that it trails. Coordinates that
 * in the end trail themselves are refused, each ring with all its members.
 *
 * @param slots The changed coordinates.
 * @returns Numbers of the slots in their order.
 */
export function orderLags(
  staging: IAutoMovieResolvedStaging,
  works: readonly IAdditionWork[],
  slots: readonly ISlot[],
): IAutoMovieStagingResult<readonly number[]> {
  const numbers: ReadonlyMap<string, number> = new Map(slots.map(({ body, coordinate }, slot) => [`${body} ${coordinate}`, slot]));
  const ahead: readonly number[][] = slots.map((): number[] => []);
  for (const { ahead: leader, uses } of works)
    if (leader !== null)
      for (const { body, coordinate } of uses)
        for (const one of leader.coordinates) {
          const slot: number | undefined = numbers.get(`${leader.body} ${one}`);
          if (slot !== undefined) ahead[numbers.get(`${body} ${coordinate}`)!]!.push(slot);
        }
  const plan = AutoMovieGeometryDependency.prepare(ahead);
  if (plan.success) {
    const order = plan.value.select(Array.from(slots.keys()));
    if (order.success) return { success: true, value: order.value };
  }
  const rings: readonly (readonly number[])[] = plan.success ? [] : plan.errors.map(({ witness }) => witness);
  return {
    success: false,
    value: null,
    errors: rings.flatMap((ring) => {
      const [first, next]: readonly ISlot[] = [slots[ring[0]!]!, slots[ring[1]!]!];
      const owner: IAdditionWork = works.find(({ ahead: leader, uses }) =>
        leader?.body === next!.body && leader.coordinates.includes(next!.coordinate)
        && uses.some(({ body, coordinate }) => body === first!.body && coordinate === first!.coordinate))!;
      const names: string = ring.map((slot) => coordinateName(staging, slots[slot]!.body, slots[slot]!.coordinate)).join(", then ");
      return refuseAddition(owner.statement, {
        kind: "cycle", value: names, expected: "Coordinates of which one is ahead of all others",
        reason: `Each of these trails the next one: ${names}.`, fix: "Leave out one of these additions, or name another coordinate that is ahead.",
      }).errors;
    }),
  };
}
