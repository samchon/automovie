import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IDeclarationKey } from "./IDeclarationKey";
import type { IMadeRig } from "./IMadeRig";
import type { IRigFinding } from "./IRigFinding";
import type { IRigReader } from "./IRigReader";
import { DECLARATION_KINDS } from "../session/DECLARATION_KINDS";
import { RIG_READERS } from "./RIG_READERS";
import { admitMade } from "./admitMade";
import { errorsOf } from "./errorsOf";
import { isKeyOf } from "./isKeyOf";
import { readDeclaredRig } from "./readDeclaredRig";
import { readFigureRig } from "./readFigureRig";
import { rigAnswer } from "./rigAnswer";
import { rigFinding } from "./rigFinding";

/**
 * Make the rig of one declaration and admit it.
 *
 * A rig with a fault is handed on with all its findings. There is none only where the
 * declaration gives no body.
 */
export function readRig(
  context: IAutoMovieCompilerQueryContext,
  key: IDeclarationKey,
): IAutoMovieStagingResult<IMadeRig, IMadeRig | null> {
  if (context.member(key.target, key.id, key.scope) === undefined)
    return refuse(rigFinding({
      kind: "reference",
      segments: [],
      value: key.id,
      expected: `A declaration of the type ${key.target}`,
      reason: `No ${key.target} "${key.id}" is declared here.`,
      fix: "Name a declaration of this module, or declare this one.",
      feasible: { kind: "alternatives", values: context.index(key.target, key.scope).map((
        member,
      ) => member.id) },
    }));
  const made: IAutoMovieStagingResult<IMadeRig, IMadeRig | null> = make();
  if (made.value === null) return made;
  const admitted = admitMade(made.value);
  return rigAnswer(
    made.value,
    [...errorsOf(made), ...errorsOf(admitted)],
    [...(made.warnings ?? []), ...(admitted.warnings ?? [])],
  );

  function make(): IAutoMovieStagingResult<IMadeRig, IMadeRig | null> {
    if (isKeyOf(key, "rig"))
      return { success: true, value: readDeclaredRig(context.member("rig", key.id, key.scope)!) };
    // A kind that the compiler does not have is one of a generator, which makes the rig itself.
    const read = (RIG_READERS[key.target]
      ?? (DECLARATION_KINDS.has(key.target) ? undefined : readFigureRig)) as IRigReader | undefined;
    if (read === undefined)
      return refuse(rigFinding({
        kind: "unsupported",
        segments: [],
        value: key.target,
        expected: `A declaration of the type ${["rig", ...Object.keys(RIG_READERS)].join(", ")}`,
        reason: `The ${key.target} "${key.id}" gives no rig.`,
        fix: "Name a declaration that has a rig, or state the rig itself.",
      }));
    if (context.request === undefined)
      return refuse(rigFinding({
        kind: "unsupported",
        segments: [],
        value: key.target,
        expected: "A request of a session",
        reason: `A ${key.target} is read through the queries of its own family, and this request has none.`,
        fix: "Ask within a session.",
      }));
    return read(context.request, key);
  }
}

function refuse(finding: IRigFinding): IAutoMovieStagingResult<IMadeRig> {
  return { success: false, value: null, errors: [finding] };
}
