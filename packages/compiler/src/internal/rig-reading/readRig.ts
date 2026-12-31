import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieDeclaration,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import type { AutoMovieKinematicsRigAdmission } from "@automovie/kinematics";

import type { IDeclarationKey } from "./IDeclarationKey";
import type { IGroundPlacement } from "./IGroundPlacement";
import type { IMadeRig } from "./IMadeRig";
import type { IRigFinding } from "./IRigFinding";
import type { IRigReader } from "./IRigReader";
import { distinctFindings } from "./distinctFindings";
import { errorsOf } from "./errorsOf";
import { isKeyOf } from "./isKeyOf";
import { readDeclaredRig } from "./readDeclaredRig";
import { rigAnswer } from "./rigAnswer";
import { rigFinding } from "./rigFinding";

type Reading = IAutoMovieStagingResult<IMadeRig, IMadeRig | null> & {
  readonly placements?: readonly IGroundPlacement[];
};

/**
 * Make the rig of one declaration through owner-registered readers and admit it.
 *
 * A declared `rig` node is read directly; every other declaration kind is dispatched
 * through caller-registered `readers` or `resolveReader`. A rig with a fault is handed
 * on with all its findings. There is none only where the declaration gives no body.
 */
export function readRig(
  context: IAutoMovieCompilerQueryContext,
  key: IDeclarationKey,
  options: {
    /** Omitted when a caller admits the completed view, including its measured offsets. */
    readonly admit?: (
      context: IAutoMovieCompilerQueryContext,
      rig: IMadeRig,
    ) => ReturnType<typeof AutoMovieKinematicsRigAdmission.admit>;
    readonly readers: {
      readonly [Target in IAutoMovieDeclaration["type"]]?: IRigReader<Target>;
    };
    readonly resolveReader?: (target: string) => IRigReader | undefined;
  },
): Reading {
  const declared = isKeyOf(key, "rig")
    ? context.member("rig", key.id, key.scope)
    : undefined;
  if (
    (key.target === "rig" ? declared : context.member(key.target, key.id, key.scope)) ===
    undefined
  )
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
  const made: Reading = make();
  if (made.value === null || !options.admit) return made;
  const admitted = options.admit(context, made.value);
  const answer = rigAnswer(
    made.value,
    distinctFindings([...errorsOf(made), ...errorsOf(admitted)]),
    distinctFindings([...(made.warnings ?? []), ...(admitted.warnings ?? [])]),
  );
  return made.placements ? { ...answer, placements: made.placements } : answer;

  function make(): Reading {
    if (isKeyOf(key, "rig"))
      return { success: true, value: readDeclaredRig(declared!) };
    const registered = Object.hasOwn(options.readers, key.target)
      ? options.readers[key.target]
      : undefined;
    const read = (registered ??
      options.resolveReader?.(key.target)) as IRigReader | undefined;
    if (read === undefined)
      return refuse(rigFinding({
        kind: "unsupported",
        segments: [],
        value: key.target,
        expected: `A declaration of the type ${["rig", ...Object.keys(options.readers)].join(", ")}`,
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
