import type { IField } from "./IField";
import type { IMember } from "./IMember";

/** Give each field its object, the one of the version before where the content is equal. */
export function reviseFields(
  previous: IMember | undefined,
  digests: ReadonlyMap<string, string>,
): ReadonlyMap<string, IField> {
  const fields: Map<string, IField> = new Map();
  for (const [name, digest] of digests) {
    const prior: IField | undefined = previous?.fields.get(name);
    fields.set(name, prior?.digest === digest ? prior : { digest });
  }
  return fields;
}
