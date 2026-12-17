import type { IArchetypeFamily } from "./IArchetypeFamily";

/** Whether an export of the package is a family that builds models. */
export function isArchetypeFamily(value: unknown): value is IArchetypeFamily {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as Partial<IArchetypeFamily>).create === "function" &&
    typeof (value as Partial<IArchetypeFamily>).BANDS === "object"
  );
}
