import type { IAutoMovieEnvironmentCoupling } from "@automovie/interface";

import { detachModelData } from "../model-runtime/detachModelData";
import { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentBuilder } from "./IEnvironmentBuilder";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import type { IEnvironmentState } from "./IEnvironmentState";
import { environmentCouplings } from "./environmentCouplings";
import { environmentFaults } from "./environmentFaults";
import type { environmentLayout } from "./environmentLayout";
import { resolveEnvironmentCoupling } from "./resolveEnvironmentCoupling";

/** Resolve authored rules after the carrier rules, against actual placed models. */
export function applyLayoutCouplings(
  source: IEnvironmentInput["source"],
  state: Pick<IEnvironmentState, "mechanism">,
  qualify: IEnvironmentBuilder["qualify"],
  things: environmentLayout.IProducts["things"],
  local: IEnvironmentBuilder["couplings"],
  report: (fault: EnvironmentFault) => void,
): void {
  if (!source.couplings?.length && !local.length) return;
  const couplings: IEnvironmentBuilder["couplings"] = local.slice();
  for (const [i, coupling] of detachModelData<IAutoMovieEnvironmentCoupling[]>(source.couplings ?? []).entries()) {
    const lowered = resolveEnvironmentCoupling(coupling);
    if (!lowered.success) {
      for (const err of lowered.errors) {
        report(
          new EnvironmentFault(
            ["couplings", i, ...layoutCouplingPathSegments(err.path)],
            err.reason,
          ),
        );
      }
      continue;
    }
    couplings.push({ coupling: lowered.value, segments: ["couplings", i] });
  }
  environmentCouplings({ state, couplings, qualify, attempt }, things);

  function attempt<Value>(
    segments: readonly (string | number)[],
    operation: () => Value,
  ): Value | undefined {
    try {
      return operation();
    } catch (error) {
      for (const fault of environmentFaults(error, segments)) report(fault);
      return undefined;
    }
  }
}

function layoutCouplingPathSegments(path: string): (string | number)[] {
  const out: (string | number)[] = [];
  const trimmed: string = path.replace(/^\$input\.?/, "");
  if (!trimmed) return out;
  for (const match of trimmed.matchAll(/([^.[\]]+)|\[(\d+)\]/g)) {
    if (match[1] !== undefined) out.push(match[1]);
    else if (match[2] !== undefined) out.push(Number(match[2]));
  }
  return out;
}
