export function designLineageRecord(...fields: readonly string[]): string {
  return fields
    .map((field: string): string => `${field.length}:${field}`)
    .join("|");
}
