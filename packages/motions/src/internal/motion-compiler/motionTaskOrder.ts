import type { IMotionBlock } from "./IMotionBlock";
import type { IMotionOrder } from "./IMotionOrder";
import type { IMotionSelection } from "./IMotionSelection";
import { selectMotionInputs } from "./selectMotionInputs";

/** Select a child port with its mandatory effects or one lazy scalar producer. */
export function motionTaskOrder(
  block: IMotionBlock,
  slot: number,
  withEffects: boolean,
  policy: IMotionOrder = block,
): IMotionSelection {
  if (block.graph === undefined) return policy.demand;
  const cache: Map<number, IMotionSelection> = withEffects
    ? (policy.ports ??= new Map())
    : (policy.arguments ??= new Map());
  const known: IMotionSelection | undefined = cache.get(slot);
  if (known !== undefined) return known;
  const order: ReturnType<typeof block.graph.select> =
    block.graph.select(withEffects ? [...policy.effects.order, slot] : [slot]);
  if (!order.success)
    throw new Error("An admitted scalar port lost its producer.");
  const selection: IMotionSelection = selectMotionInputs(
    block.definition,
    block.signatures,
    policy.calls,
    order.value,
    [slot],
  );
  cache.set(slot, selection);
  return selection;
}
