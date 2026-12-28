import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieCompilerRigReading } from "../../services/AutoMovieCompilerRigReading";
import { scopedDeclarationKey } from "../records/scopedDeclarationKey";
import type { IDeclarationKey } from "./IDeclarationKey";
import type { IMadeRig } from "./IMadeRig";
import { distinctFindings } from "./distinctFindings";
import { errorsOf } from "./errorsOf";
import { layDrawn } from "./layDrawn";
import { readDrawn } from "./readDrawn";
import { readRig } from "./readRig";
import { rigAnswer } from "./rigAnswer";

/**
 * Install memoized rig reading and lazy drawn-offset materialization on a session's records.
 */
export function installRigReading(
  props: AutoMovieCompilerRigReading.IProps,
): AutoMovieCompilerRigReading.IRead {
  const readers = props.readers ?? {};
  const drawnReaders = props.drawn ?? {};
  // The place that names the declaration is no part of the key, so all uses share one record.
  const identity = (key: IDeclarationKey): string => JSON.stringify([
    key.target,
    scopedDeclarationKey(key.id, key.scope ?? []),
  ]);
  const read = props.records.record({
    name: "rigReading.rig",
    settled: true,
    identity,
    compute: (context, key: IDeclarationKey) =>
      readRig(context, key, {
        readers,
        admit: props.admit,
        resolveReader: props.resolveReader,
      }),
  });
  // The drawing changes without the rig, so what is measured on it has a record of its own.
  const drawn = props.records.record({
    name: "rigReading.drawn",
    settled: true,
    identity,
    compute: (context, key: IDeclarationKey) =>
      readDrawn(context, key, read(context, key).value, drawnReaders),
  });
  // Keep the merged rig without `location` so downstream admission receives a kept handle.
  const withDrawn = props.records.record({
    name: "rigReading.withDrawn",
    settled: true,
    identity,
    compute: (
      context,
      key: IDeclarationKey,
    ): IAutoMovieStagingResult<IMadeRig, IMadeRig | null> => {
      const made = read(context, key);
      if (made.value === null)
        return { success: false, value: null, errors: errorsOf(made), warnings: made.warnings ?? [] };
      const far = drawn(context, key);
      return rigAnswer(
        {
          ...made.value,
          links: layDrawn(made.value.links, far.value),
        },
        distinctFindings([...errorsOf(made), ...errorsOf(far)]),
        far.warnings?.length
          ? distinctFindings([...(made.warnings ?? []), ...far.warnings])
          : (made.warnings ?? []),
      );
    },
  });
  return (context, { target, id, scope, location }, options) => {
    const key: IDeclarationKey = {
      target,
      id,
      ...(scope === undefined ? {} : { scope }),
    };
    let base = options?.drawn === false
      ? read(context, key)
      : withDrawn(context, key);
    // A rig declaring self-clearance relations (`apart`/`inside`) reads `link.drawn`
    // even when the staging itself has `clearance: null`.
    if (
      options?.drawn === false &&
      base.value !== null &&
      (base.value.relations?.length ?? 0) > 0
    )
      base = withDrawn(context, key);
    if (base.value === null)
      return { success: false, value: null, errors: errorsOf(base), warnings: base.warnings ?? [] };
    if (location === undefined) return base;
    return rigAnswer(
      { ...base.value, location },
      errorsOf(base),
      base.warnings ?? [],
    );
  };
}
