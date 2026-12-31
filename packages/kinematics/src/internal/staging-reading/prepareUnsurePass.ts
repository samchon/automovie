import type { IAutoMovieStagingAddress } from "@automovie/interface";

import type { IReadingEntry } from "./IReadingEntry";
import { isLaterPass } from "./isLaterPass";

/** Tell whether something belongs to a later pass of a cycle of which nobody knows yet how often it runs. */
export function prepareUnsurePass(
  entries: readonly IReadingEntry[],
): (address: IAutoMovieStagingAddress | null) => boolean {
  const root: IPath = { next: new Map() };
  for (const { node, open, address } of entries) {
    if (!open || node.type !== "cycle") continue;
    let at: IPath = root;
    for (const id of address.path) {
      let child = at.next.get(id);
      if (!child) at.next.set(id, (child = { next: new Map() }));
      at = child;
    }
    at.passes ??= { next: new Map() };
    let prefix: IPass = at.passes;
    for (const pass of address.passes) {
      let child = prefix.next.get(pass);
      if (!child) prefix.next.set(pass, (child = { next: new Map() }));
      prefix = child;
    }
    prefix.open = true;
  }
  return (address) => {
    if (!address) return false;
    let path: IPath | undefined = root;
    for (const id of address.path) {
      path = path.next.get(id);
      if (!path) break;
      let prefix = path.passes;
      if (!prefix) continue;
      for (const pass of address.passes) {
        if (prefix.open && isLaterPass(pass)) return true;
        prefix = prefix.next.get(pass);
        if (!prefix) break;
      }
    }
    return false;
  };
}

interface IPath {
  readonly next: Map<string, IPath>;
  passes?: IPass;
}

interface IPass {
  readonly next: Map<number, IPass>;
  open?: boolean;
}
