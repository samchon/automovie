import type { IAutoMovieCompilerQueryContext, IAutoMovieStagingResult } from "@automovie/interface";
import { AutoMovieKinematicsRigAdmission } from "@automovie/kinematics";

import type { AutoMovieCompilerRigReading } from "../../services/AutoMovieCompilerRigReading";
import { scopedDeclarationKey } from "../records/scopedDeclarationKey";
import type { IDeclarationKey } from "./IDeclarationKey";
import type { IGroundPlacement } from "./IGroundPlacement";
import type { IMadeRig } from "./IMadeRig";
import { distinctFindings } from "./distinctFindings";
import { errorsOf } from "./errorsOf";
import { isKeyOf } from "./isKeyOf";
import { layDrawn } from "./layDrawn";
import { readDrawn } from "./readDrawn";
import { readRig } from "./readRig";
import { rigAnswer } from "./rigAnswer";

/**
 * Install memoized rig reading and lazy drawn-offset materialization on a session's records.
 */
export function installRigReading(
  props: AutoMovieCompilerRigReading.IProps,
  admitView?: AutoMovieCompilerRigReading.IProps["admit"],
): {
  readonly rig: AutoMovieCompilerRigReading.IRead;
  readonly placements: (
    context: IAutoMovieCompilerQueryContext, key: IDeclarationKey<"environment">,
  ) => readonly IGroundPlacement[];
} {
  const readers = props.readers ?? {};
  const drawnReaders = props.drawn ?? {};
  // The place that names the declaration is no part of the key, so all uses share one record.
  const identity = (key: IDeclarationKey): string => JSON.stringify([
    key.target,
    scopedDeclarationKey(key.id, key.scope ?? []),
  ]);
  const admitPhysical: NonNullable<AutoMovieCompilerRigReading.IProps["admit"]> =
    props.admit ?? ((_context, rig) => AutoMovieKinematicsRigAdmission.admit({ rig }));
  const options = { readers, admit: admitView ? undefined : admitPhysical, resolveReader: props.resolveReader };
  // Keep rest frames and physical data in one source record. Only a staging
  // that binds a replacement needs the frames when a movable prop moves.
  const ground = props.records.record({
    name: "rigReading.ground",
    settled: true,
    identity,
    compute: (context, key: IDeclarationKey<"environment">) => {
      const made = readRig(context, key, options);
      return rigAnswer(
        { rig: made.value, placements: made.placements ?? [] },
        errorsOf(made),
        made.warnings ?? [],
      );
    },
  });
  // Staging admits the physical declaration once. An external admission
  // callback can instead depend on any field of the requested view.
  const read = props.records.record({
    name: "rigReading.rig",
    settled: true,
    identity,
    compute: (context, key: IDeclarationKey): IAutoMovieStagingResult<IMadeRig, IMadeRig | null> => {
      if (!isKeyOf(key, "environment")) return readRig(context, key, options);
      const result = ground(context, key);
      const rig = result.value?.rig;
      if (!rig)
        return { success: false, value: null, errors: errorsOf(result), warnings: result.warnings ?? [] };
      return rigAnswer(rig, errorsOf(result), result.warnings ?? []);
    },
  });
  // The drawing changes without the rig, so what is measured on it has a record of its own.
  const drawn = props.records.record({
    name: "rigReading.drawn",
    settled: true,
    identity,
    compute: (context, key: IDeclarationKey) =>
      readDrawn(context, key, read(context, key).value, drawnReaders),
  });
  // Retain the measured view separately. The staging binds these distances
  // to its admitted link numbers without changing the declaration record.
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
      // An external reader can supply an invalid distance. Preserve the
      // admission findings even when the caller never opens a staging.
      const valid = admitView !== undefined || links === made.value.links || links.every(({ drawn }, index) =>
        drawn === undefined || Object.is(drawn, made.value!.links[index]!.drawn) || drawn >= 0);
      const admission = admitView ? admitView(context, merged) : valid ? undefined : admitPhysical(context, merged);
      return rigAnswer(
        merged,
        distinctFindings([...errorsOf(made), ...errorsOf(far), ...(admission ? errorsOf(admission) : [])]),
        far.warnings?.length || admission?.warnings?.length
          ? distinctFindings([...(made.warnings ?? []), ...(far.warnings ?? []), ...(admission?.warnings ?? [])])
          : (made.warnings ?? []),
      );
    },
  });
  const bare = admitView && props.records.record({
    name: "rigReading.withoutDrawn",
    settled: true,
    identity,
    compute(context, key: IDeclarationKey): IAutoMovieStagingResult<IMadeRig, IMadeRig | null> {
      const made = read(context, key);
      if (!made.value) return made;
      const checked = admitView(context, made.value);
      return rigAnswer(
        made.value,
        distinctFindings([...errorsOf(made), ...errorsOf(checked)]),
        distinctFindings([...(made.warnings ?? []), ...(checked.warnings ?? [])]),
      );
    },
  });
  const rig: AutoMovieCompilerRigReading.IRead = (context, { target, id, scope, location }, options) => {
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
    } else if (!needDrawn && bare && base.value !== null) base = bare(context, key);
    if (base.value === null)
      return { success: false, value: null, errors: errorsOf(base), warnings: base.warnings ?? [] };
    if (location === undefined) return base;
    return rigAnswer(
      { ...base.value, location },
      errorsOf(base),
      base.warnings ?? [],
    );
  };
  return {
    rig,
    placements: (context, key) => ground(context, key).value?.placements ?? [],
  };
}
