/**
 * A value computed now, its refusal thrown where the value is read.
 */
export function hold<T>(compute: () => T): () => T {
  try {
    const value: T = compute();
    return (): T => value;
  } catch (refused) {
    return (): T => {
      throw refused;
    };
  }
}
