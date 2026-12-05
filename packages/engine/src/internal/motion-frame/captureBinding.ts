export function captureBinding<Value>(bind: () => Value): () => Value {
  try {
    const bound = bind();
    return () => bound;
  } catch (error) {
    return (): never => {
      throw error;
    };
  }
}
