/**
 * A reader prepared once; what its preparation refuses is refused by each read.
 */
export function prepareHeldHumanBalanceRead<Value>(
  prepare: () => (t: number) => Value,
): (t: number) => Value {
  try {
    return prepare();
  } catch (refusal: unknown) {
    return (): never => {
      throw refusal;
    };
  }
}
