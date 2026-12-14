/**
 * The values that are present, as the checkpoint's record by body id or bone.
 */
export function byPhysicalSimulationCheckpointName<Value>(
  ids: readonly string[],
  values: readonly (Value | undefined)[],
): Record<string, Value> {
  return Object.fromEntries(
    ids.flatMap((id: string, body: number): [string, Value][] => {
      const value: Value | undefined = values[body];
      return value === undefined ? [] : [[id, value]];
    }),
  );
}
