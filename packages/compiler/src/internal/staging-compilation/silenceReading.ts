import type { ILegRead } from "./ILegRead";
import type { IPasses } from "./IPasses";
import { silenceStatements } from "./silenceStatements";
import { valueOrBefore } from "./valueOrBefore";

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
  { staging, reads }: ILegRead,
  silent: ReadonlySet<number>,
): ILegRead {
  if (silent.size === 0) return { staging, reads };
  const left: ILegRead["staging"] = silenceStatements(staging, silent);
  return {
    staging: left,
    reads: valueOrBefore(
      passes,
      [],
      passes.findReads(`${staging.staging.id}/silent`, { staging: left }),
      reads,
    ),
  };
}
