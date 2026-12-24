import type { IOtioVersion } from "./IOtioVersion";
import { OTIO_SCHEMAS } from "./OTIO_SCHEMAS";

/**
 * Restate a document in the older schema versions that a recipient reads.
 *
 * @param schemas Version of each schema that differs from the newest, settled before.
 */
export function lowerOtio(
  value: unknown,
  schemas: Readonly<Record<string, number>>,
): unknown {
  if (Array.isArray(value))
    return value.map((item: unknown): unknown => lowerOtio(item, schemas));
  if (value === null || typeof value !== "object") return value;
  let fields: Record<string, unknown> = Object.fromEntries(
    Object.entries(value).map(
      ([key, item]: [string, unknown]): [string, unknown] => [
        key,
        lowerOtio(item, schemas),
      ],
    ),
  );
  const schema: unknown = fields.OTIO_SCHEMA;
  if (typeof schema !== "string") return fields;
  const name: string = schema.slice(0, schema.lastIndexOf("."));
  const target: number | undefined = Object.hasOwn(schemas, name)
    ? schemas[name]
    : undefined;
  if (target === undefined) return fields;
  const versions: readonly IOtioVersion[] = OTIO_SCHEMAS[name]!;
  for (const { version, lower } of versions)
    if (version >= target && lower !== undefined) fields = lower(fields);
  return { ...fields, OTIO_SCHEMA: `${name}.${target}` };
}
