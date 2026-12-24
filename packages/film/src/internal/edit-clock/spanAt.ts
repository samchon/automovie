import type { IEdit } from "./IEdit";
import type { ISpan } from "./ISpan";

/** Read one position of the edit. Clips of layers follow all entries. */
export function spanAt(
  edit: Pick<IEdit, "spans" | "layers">,
  index: number,
): ISpan | undefined {
  return edit.spans[index] ?? edit.layers[index - edit.spans.length];
}
