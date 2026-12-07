/**
 * A value prepared once; what its preparation refuses is refused by each read.
 */
export function prepareHeld<Value>(prepare: () => Value): () => Value {
  try {
    const value: Value = prepare();
    return (): Value => value;
  } catch (refusal: unknown) {
    return (): never => {
      throw refusal;
    };
  }
}
