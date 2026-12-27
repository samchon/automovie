import { AutoMovieGeometryPlainContentOperations as Plain } from "@automovie/geometry";

import { comparePairs } from "../comparePairs";
import type { IField } from "./IField";
import type { IMember } from "./IMember";
import { samePlainValue } from "./samePlainValue";

/**
 * Give each field its object, keeping the previous version's `IField` identity
 * when structural content is equal, and deferring SHA-256 digest computation
 * until a reader actually asks for `field.digest`.
 */
export function reviseFields(
  previous: IMember | undefined,
  data: Readonly<Record<string, unknown>>,
): ReadonlyMap<string, IField> {
  const fields: Map<string, IField> = new Map();
  // An object may stand in several fields.
  const equal = comparePairs();
  for (const [name, value] of Object.entries(data)) {
    const prior: IField | undefined = previous?.fields.get(name);
    if (
      prior !== undefined &&
      Object.hasOwn(previous!.data, name) &&
      samePlainValue(previous!.data[name], value, equal)
    ) {
      fields.set(name, prior);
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
  return fields;
}
