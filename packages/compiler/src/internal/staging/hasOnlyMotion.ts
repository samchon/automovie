import { COMPILATION } from "../motion-archive/COMPILATION";
import type { ICompilationInput } from "../motion-archive/ICompilationInput";
import type { IStore } from "../records/IStore";
import { besideOf } from "../records/besideOf";
import { placeOf } from "../records/placeOf";
import { scopedDeclarationKey } from "../records/scopedDeclarationKey";
import { versionOf } from "../records/versionOf";

/**
 * Skip wrapping a standalone motion when its report is requested. A compilation
 * restored from storage or retained for undo already carries the report. Both
 * routes still ask registered queries to validate the declarations and findings.
 */
export function hasOnlyMotion(
  store: IStore,
  view: string,
  motionName: string,
  input: ICompilationInput,
): boolean {
  const motion = store.queries.get(motionName);
  const compilation = store.queries.get(COMPILATION);
  if (!motion || !compilation) return false;
  const asked = { identity: scopedDeclarationKey(input.id, input.scope) };
  const unit = placeOf(motion, view, asked);
  if (!store.records.has(unit) && !store.beside.has(unit)) return false;

  // Both queries take the same normalized input, including the join and demand.
  const version = versionOf(input, store);
  return retained(unit) && !retained(placeOf(compilation, view, asked));

  function retained(address: string): boolean {
    const current = store.records.get(address);
    const record = current?.version === version
      ? current
      : store.records.get(besideOf(address, version));
    return !!record?.answer && !record.busy && !record.released && record.answer.value !== null;
  }
}
