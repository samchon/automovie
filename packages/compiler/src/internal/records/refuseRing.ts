import { finding } from "../diagnostics/finding";
import type { IRequest } from "./IRequest";

/**
 * End the request, because a computation needs its own answer. `names` are the
 * computations of the ring in the order in which they called each other. The
 * finding begins with the least name, so it is the same wherever the ring was
 * entered.
 */
export function refuseRing(request: IRequest, names: readonly string[]): never {
  const n = names.length;
  const trial = request.store?.activeTrial;
  let left = 0;
  let right = 1;
  let same = 0;
  // At a mismatch, starting anywhere in the losing prefix also loses to
  // the corresponding offset of the other candidate. Compare whole names.
  while (left < n && right < n && same < n) {
    trial?.debit("operations");
    trial?.debit("traversed", 16);
    const a = names[(left + same) % n]!;
    const b = names[(right + same) % n]!;
    if (a === b) {
      ++same;
      continue;
    }
    if (a > b) {
      left += same + 1;
      if (left === right) ++left;
    } else {
      right += same + 1;
      if (right === left) ++right;
    }
    same = 0;
  }
  const first = Math.min(left, right);
  trial?.debit("operations", n + 1);
  trial?.debit("traversed", 8 * (n + 1));
  const ring: string[] = [];
  for (let i = 0; i < n; ++i) ring.push(names[(first + i) % n]!);
  ring.push(ring[0]!);
  const issue = finding("cycle", [], [], ring.join(" -> "),
    "Computations that do not wait for each other",
    "Each of these computations needs the answer of the next one, and the last one that of the first.",
    "Report it. The fault lies in the program and in no declaration.");
  const refusal = Object.assign(new Error(issue.reason), issue);
  request.refusal = refusal;
  throw refusal;
}
