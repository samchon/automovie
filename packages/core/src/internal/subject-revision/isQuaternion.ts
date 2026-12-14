export function isQuaternion(
  value: unknown,
): value is { x: number; y: number; z: number; w: number } {
  if (value === null || typeof value !== "object" || Array.isArray(value))
    return false;
  const record: Record<string, unknown> = value as Record<string, unknown>;
  return (
    Object.keys(record).length === 4 &&
    typeof record.x === "number" &&
    typeof record.y === "number" &&
    typeof record.z === "number" &&
    typeof record.w === "number"
  );
}
