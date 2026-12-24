import type { IArchiving } from "./IArchiving";
import type { IAsked } from "./IAsked";
import type { IFrame } from "./IFrame";
import type { IQuery } from "./IQuery";
import type { IStore } from "./IStore";
import { placeOf } from "./placeOf";

/**
 * Say under which name an answer belongs to the product that is prepared. Undefined
 * when none is prepared, when the answer is a runtime object, and when it is asked by
 * a computation whose own answer is plain, because that one already rests on it.
 */
export function archivePlace(
  { archiving }: IStore,
  query: IQuery,
  frame: IFrame,
  asked: IAsked,
): { readonly archiving: IArchiving; readonly name: string } | undefined {
  if (!archiving || query.opaque || frame.plain) return undefined;
  return { archiving, name: `${placeOf(query, frame.view, asked)}|${asked.version}` };
}
