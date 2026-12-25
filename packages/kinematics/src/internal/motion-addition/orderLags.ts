import { AutoMovieGeometryDependency } from "@automovie/geometry";

import type { IAdditionSlot } from "./IAdditionSlot";
import type { IAdditionWork } from "./IAdditionWork";

/** Order the changed coordinates so that each comes after those that it trails. */
export function orderLags(
  works: readonly IAdditionWork[],
  slots: readonly IAdditionSlot[],
): IOrder {
  const numbers: ReadonlyMap<string, number> = new Map(
    slots.map(({ body, coordinate }, slot) => [`${body} ${coordinate}`, slot]),
  );
  const ahead: readonly number[][] = slots.map((): number[] => []);
  for (const { ahead: leader, uses } of works)
    if (leader !== null)
      for (const { body, coordinate } of uses)
        for (const one of leader.coordinates) {
          const slot: number | undefined = numbers.get(`${leader.body} ${one}`);
          if (slot !== undefined)
            ahead[numbers.get(`${body} ${coordinate}`)!]!.push(slot);
        }
  const plan = AutoMovieGeometryDependency.prepare(ahead);
  if (!plan.success)
    return { order: [], rings: plan.errors.map(({ witness }) => ({ slots: witness, yields: yielding(witness) })) };
  const order = plan.value.select(Array.from(slots.keys()));
  return { order: order.success ? order.value : [], rings: [] };

  function yielding(ring: readonly number[]): IAdditionWork {
    return ring.slice(1).flatMap((next, index) => {
      const [first, leads]: readonly IAdditionSlot[] = [slots[ring[index]!]!, slots[next]!];
      return works.filter(({ ahead: leader, uses }) =>
        leader?.body === leads!.body && leader.coordinates.includes(leads!.coordinate)
        && uses.some(({ body, coordinate }) => body === first!.body && coordinate === first!.coordinate));
    }).reduce((late, one) => (one.statement > late.statement ? one : late));
  }
}

/** Coordinates of which each trails the next one, and the last one the first. */
interface IRing {
  /** Numbers of the slots, the first one again at the end. */
  readonly slots: readonly number[];

  /** The addition that gives way: of all that close the ring, the last one in the text. */
  readonly yields: IAdditionWork;
}

/** The changed coordinates in their order, or what keeps them from having one. */
interface IOrder {
  /** Numbers of the slots, each behind those that it trails. Empty where there are rings. */
  readonly order: readonly number[];

  readonly rings: readonly IRing[];
}
