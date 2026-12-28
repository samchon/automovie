import type {
  AutoMovieCompilerFindingKind,
  IAutoMovieCompilerFinding,
} from "@automovie/interface";

import { finding } from "../../diagnostics/finding";
import type { IBrands } from "./IBrands";
import type { InputKinds } from "./InputKinds";
import { inputKind } from "./inputKind";

/** Only records can own declarations. Check this before looking up a name or publishing a root. */
export function admitRoot(
  item: object,
  path: readonly (string | number)[],
  errors: IAutoMovieCompilerFinding<AutoMovieCompilerFindingKind>[],
  brands: IBrands | undefined,
  known: InputKinds,
  provenPlain?: WeakSet<object>,
): boolean {
  if (item !== null && typeof item === "object" && !Array.isArray(item) &&
      !ArrayBuffer.isView(item) && inputKind(item, brands, known, provenPlain) === null) {
    const prototype: unknown = Object.getPrototypeOf(item);
    if (prototype === null || prototype === Object.prototype ||
        (typeof prototype === "object" && Object.getPrototypeOf(prototype) === null))
      return true;
  }
  errors.push(finding("unsupported", path, [], null, "A declaration record",
    "Only a record can own a declaration.", "Supply a plain record with a declaration type and id."));
  return false;
}
