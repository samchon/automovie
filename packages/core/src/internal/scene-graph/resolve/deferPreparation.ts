export function deferPreparation<Value>(prepare: () => Value): () => Value {
  try {
    const value = prepare();
    return () => value;
  } catch (error) {
    return (): never => {
      throw error;
    };
  }
}
