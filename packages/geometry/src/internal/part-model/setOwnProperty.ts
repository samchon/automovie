/**
 * Define a plain enumerable own data property on a plain record without mutating its
 * prototype when `key` is `"__proto__"`.
 */
export function setOwnProperty<T>(
  target: Record<string, T>,
  key: string,
  value: T,
): void {
  if (key === "__proto__") {
    Object.defineProperty(target, key, {
      value,
      writable: true,
      enumerable: true,
      configurable: true,
    });
  } else {
    target[key] = value;
  }
}
