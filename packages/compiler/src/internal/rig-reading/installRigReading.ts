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
  const deferAdmit: boolean = props.admit !== undefined;
  // The place that names the declaration is no part of the key, so all uses share one record.
  const identity = (key: IDeclarationKey): string => JSON.stringify([
    key.target,
    scopedDeclarationKey(key.id, key.scope ?? []),
  ]);
  const admitRig = (
    context: Parameters<AutoMovieCompilerRigReading.IRead>[0],
    result: IAutoMovieStagingResult<IMadeRig, IMadeRig | null>,
  ): IAutoMovieStagingResult<IMadeRig, IMadeRig | null> => {
    if (!deferAdmit || result.value === null) return result;
    const admitted = props.admit!(context, result.value);
    const errors = errorsOf(admitted);
    const warnings = admitted.warnings ?? [];
    if (errors.length === 0 && warnings.length === 0) return result;
    return rigAnswer(
      result.value,
      distinctFindings([...errorsOf(result), ...errors]),
      distinctFindings([...(result.warnings ?? []), ...warnings]),
    );
  };
  const read = props.records.record({
    name: "rigReading.rig",
    settled: true,
    identity,
    compute: (context, key: IDeclarationKey) =>
      readRig(context, key, {
        readers,
        admit: props.admit,
        resolveReader: props.resolveReader,
        skipAdmit: deferAdmit,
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
      const links = layDrawn(made.value.links, far.value);
      const merged: IMadeRig = links === made.value.links
        ? made.value
        : { ...made.value, links };
      return admitRig(
        context,
        rigAnswer(
          merged,
          distinctFindings([...errorsOf(made), ...errorsOf(far)]),
          far.warnings?.length
            ? distinctFindings([...(made.warnings ?? []), ...far.warnings])
            : (made.warnings ?? []),
        ),
      );
    },
  });
  return (context, { target, id, scope, location }, options) => {
    const key: IDeclarationKey = {
      target,
      id,
      ...(scope === undefined ? {} : { scope }),
    };
    const needDrawn: boolean = options?.drawn !== false;
    let base = needDrawn
      ? withDrawn(context, key)
      : read(context, key);
    // A rig declaring self-clearance relations (`apart`/`inside`) reads `link.drawn`
    // even when the staging itself has `clearance: null`.
    if (
      !needDrawn &&
      base.value !== null &&
      (base.value.relations?.length ?? 0) > 0
    ) {
      base = withDrawn(context, key);
    } else if (!needDrawn) {
      base = admitRig(context, base);
    }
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
