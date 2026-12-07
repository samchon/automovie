import type {
  IAutoMovieContactReceipt,
  IAutoMovieRecordPhysicalContact,
} from "@automovie/interface";

import { recordContact } from "./recordContact";

export function prepareRecordPhysicalContact(
  colliders: readonly (IAutoMovieContactReceipt["a"] | undefined)[],
): (
  a: number,
  b: number,
  input: Omit<IAutoMovieRecordPhysicalContact.IInput, "a" | "b">,
) => IAutoMovieContactReceipt {
  const sides = colliders.map((side) =>
    side === undefined ? undefined : { side, key: JSON.stringify(side) },
  );
  function sideAt(handle: number) {
    const fixed = sides[handle];
    if (fixed !== undefined) return fixed;
    const added: IAutoMovieContactReceipt["a"] = colliders[handle]!;
    return { side: added, key: JSON.stringify(added) };
  }
  return (a, b, input) => {
    const left = sideAt(a);
    const right = sideAt(b);
    return recordContact(left.side, right.side, left.key, right.key, input);
  };
}
