/**
 * Prepare once and replay the value, or keep a failure for the checkpoint
 * that first reads it.
 */
export function deferPhysicalContactPreparation<Value>(
  prepare: () => Value,
): () => Value {
  try {
    const value: Value = prepare();
    return (): Value => value;
  } catch (error) {
    return (): never => {
      throw error;
    };
  }
}
