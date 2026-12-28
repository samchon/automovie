import type { IBrands } from "./IBrands";
import type { InputKinds } from "./InputKinds";
import { inputKind } from "./inputKind";

/**
 * Lists cannot be collections. A record can be one under a replaced prototype,
 * even when it has fields. A host with brand tests can settle that without
 * throwing an exception for every plain record in a declaration.
 */
export function isPlainShape(
  value: object,
  brands: IBrands | undefined,
  known: InputKinds,
  provenPlain?: WeakSet<object>,
): boolean {
  if (Array.isArray(value)) return true;
  const prototype: unknown = Object.getPrototypeOf(value);
  return (prototype === Object.prototype || prototype === null) &&
    !ArrayBuffer.isView(value) && inputKind(value, brands, known, provenPlain) === null;
}
