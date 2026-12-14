/** Defer a preparation error to every call of the reader it would have made. */
export function prepareOrRefuse<Args extends unknown[], Value>(
  prepare: () => (...args: Args) => Value,
): (...args: Args) => Value {
  try {
    return prepare();
  } catch (error) {
    return (): never => {
      throw error;
    };
  }
}
