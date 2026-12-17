import type { ICaptureRecordFields } from "../capture-journal/ICaptureRecordFields";
import { readCaptureRecordFields } from "../capture-journal/readCaptureRecordFields";

/** Validate optional retained placement identities before joining by path. */
export function isCaptureInspection(value: unknown): boolean {
  const inspection: ICaptureRecordFields | null = readCaptureRecordFields(
    value,
  );
  if (inspection === null || typeof inspection.scope !== "string") return false;
  if (inspection.model === undefined) return true;
  const model: ICaptureRecordFields | null = readCaptureRecordFields(
    inspection.model,
  );
  function identity(value: unknown): value is string {
    return typeof value === "string" && value.length !== 0;
  }
  if (
    model === null ||
    !identity(model.pose) ||
    (model.lighting !== undefined && !identity(model.lighting)) ||
    !Array.isArray(model.parts)
  )
    return false;
  const paths: Set<string> = new Set();
  for (const value of model.parts) {
    const part: ICaptureRecordFields | null = readCaptureRecordFields(value);
    if (part === null || !identity(part.path) || paths.has(part.path))
      return false;
    paths.add(part.path);
    const inputs: ICaptureRecordFields | null = readCaptureRecordFields(
      part.inputs,
    );
    if (inputs === null) return false;
    for (const [key, input] of Object.entries(inputs))
      if (!identity(key) || (input !== null && !identity(input))) return false;
  }
  return true;
}
