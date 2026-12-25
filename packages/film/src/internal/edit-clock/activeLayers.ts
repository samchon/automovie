import type { IEdit } from "./IEdit";
import type { ILayerSpan } from "./ILayerSpan";
import type { IRatio } from "./IRatio";
import { subtractTime } from "./subtractTime";

/** List the clips above the entries at one time or left limit, from the bottom to the top. */
export function activeLayers(
  edit: Pick<IEdit, "layers">,
  time: IRatio,
  left: boolean,
): ILayerSpan[] {
  function past(edge: IRatio): boolean {
    const difference: bigint = subtractTime(time, edge).n;
    return left ? difference > 0n : difference >= 0n;
  }
  return edit.layers.filter(
    ({ start, end }: ILayerSpan): boolean => past(start) && !past(end),
  );
}
