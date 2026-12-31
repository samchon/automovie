/** Copy a plain field without invoking an inherited setter or changing the prototype. */
export function setOwnProperty(
  target: Record<string, unknown>,
  name: string,
  value: unknown,
): void {
  if (Object.hasOwn(Object.prototype, name))
    Object.defineProperty(target, name, {
      value,
      enumerable: true,
      writable: true,
      configurable: true,
    });
  else target[name] = value;
}
