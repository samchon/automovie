import type { ILegRead } from "../leg-solving/ILegRead";
import type { IPasses } from "../leg-solving/IPasses";
import { valueOrBefore } from "../leg-solving/valueOrBefore";
import { silenceStatements } from "./silenceStatements";

/**
 * A reading as it would be if some of its statements did not exist, with what the others then depend on.
 *
 * It is how one statement that cannot be played is left out where it stands, while everything else
 * goes on.
 *
 * @param silent Numbers of the statements. Without any the same reading comes back.
 */
export function silenceReading(
  passes: Pick<IPasses, "findReads" | "tell">,
  { staging, reads, demand }: ILegRead,
  silent: ReadonlySet<number>,
): ILegRead {
  const kept: Pick<ILegRead, "demand"> = demand === undefined ? {} : { demand };
  if (silent.size === 0) return { staging, reads, ...kept };
  const muted: number[] = [];
  const left: ILegRead["staging"] = silenceStatements(staging, silent, muted);
  if (left === staging) return { staging, reads, ...kept };
  return {
    staging: left,
    reads: valueOrBefore(
      passes,
      [],
      passes.findReads(`${staging.staging.id}/silent/${muted.join(",")}`, { staging: left }),
      reads,
    ),
    ...kept,
  };
}
