import { AutoMovieGeometryPlainContentOperations as Plain } from "@automovie/geometry";

import type { comparePairs } from "../comparePairs";
import type { IField } from "./IField";
import type { IMember } from "./IMember";
import { samePlainValue } from "./samePlainValue";

/**
 * Give each field its object, keeping the previous version's `IField` identity
 * when structural content is equal, and deferring SHA-256 digest computation
 * until a reader actually asks for `field.digest`.
 *
 * Both `previous.data` and `data` are canonical snapshots created by `snapshotRoot`,
 * so structural equality passes `canonical: true` to `samePlainValue` for zero
 * brand-getter throws even without host brand checks.
 *
 * @param equal What was compared so far. An object may stand in several fields, and a declaration
 *   around this one takes its verdict from here instead of going into it again.
 */
export function reviseFields(
  previous: IMember | undefined,
  data: Readonly<Record<string, unknown>>,
  equal: ReturnType<typeof comparePairs>,
): ReadonlyMap<string, IField> {
  const fields: Map<string, IField> = new Map();
  let kept: number = 0;
  for (const [name, value] of Object.entries(data)) {
    const prior: IField | undefined = previous?.fields.get(name);
    if (
      prior !== undefined &&
      Object.hasOwn(previous!.data, name) &&
      samePlainValue(previous!.data[name], value, equal, undefined, true)
    ) {
      fields.set(name, prior);
      ++kept;
      continue;
    }
    let digest: string | undefined;
    fields.set(name, {
      get digest(): string {
        if (digest === undefined) digest = Plain.digestPlainContent(value);
        return digest;
      },
    });
  }
  if (previous !== undefined)
    equal(
      previous.data,
      data,
      () => kept === fields.size && kept === previous.fields.size,
    );
  return fields;
}
