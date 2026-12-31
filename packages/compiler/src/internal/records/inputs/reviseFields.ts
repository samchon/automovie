import { AutoMovieGeometryPlainContentOperations } from "@automovie/geometry";

import type { comparePairs } from "../comparePairs";
import type { IField } from "./IField";
import type { IMember } from "./IMember";
import type { measureEdit } from "./measureEdit";
import { samePlainValue } from "./samePlainValue";

/**
 * Give each field its object, keeping the previous version's `IField` identity
 * when structural content is equal, and deferring SHA-256 digest computation
 * until a reader actually asks for `field.digest`.
 *
 * Both `previous.data` and `data` are canonical snapshots created by `snapshotRoot`,
 * so their prototypes identify their kinds without probing each record for internal slots.
 *
 * @param equal What was compared so far. An object may stand in several fields, and a declaration
 *   around this one takes its verdict from here instead of going into it again.
 */
export function reviseFields(
  previous: IMember | undefined,
  data: Readonly<Record<string, unknown>>,
  equal: ReturnType<typeof comparePairs>,
  meter?: ReturnType<typeof measureEdit>,
): ReadonlyMap<string, IField> {
  const fields: Map<string, IField> = new Map();
  let kept: number = 0;
  for (const [name, value] of Object.entries(data)) {
    const prior: IField | undefined = previous?.fields.get(name);
    if (
      prior !== undefined &&
      Object.hasOwn(previous!.data, name) &&
      samePlainValue(previous!.data[name], value, equal, meter)
    ) {
      fields.set(name, prior);
      ++kept;
      continue;
    }
    let token: object | undefined;
    let digest: string | undefined;
    let source: unknown = value;
    fields.set(name, {
      get token(): object {
        token ??= {};
        return token;
      },
      get digest(): string {
        if (digest === undefined) {
          digest = AutoMovieGeometryPlainContentOperations.digestPlainContent(source);
          // An edge can outlive its snapshot. Only the digest and the
          // identity of the field are needed after the first comparison.
          source = undefined;
        }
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
