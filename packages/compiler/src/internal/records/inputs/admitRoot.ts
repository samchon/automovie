import type {
  AutoMovieCompilerFindingKind,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerOwner,
} from "@automovie/interface";

import { finding } from "../../diagnostics/finding";
import type { IBrands } from "./IBrands";
import type { InputKinds } from "./InputKinds";
import { inputKind } from "./inputKind";

/** Check the record before reading its name. Use that one name for admission, lookup and publication. */
export function admitRoot(
  item: IAutoMovieCompilerOwner,
  path: readonly (string | number)[],
  errors: IAutoMovieCompilerFinding<AutoMovieCompilerFindingKind>[],
  brands: IBrands | undefined,
  known: InputKinds,
): IAutoMovieCompilerOwner | undefined {
  if (item !== null && typeof item === "object" && !Array.isArray(item) &&
      !ArrayBuffer.isView(item) && inputKind(item, brands, known) === null) {
    const prototype: unknown = Object.getPrototypeOf(item);
    if (prototype === null || prototype === Object.prototype ||
        (typeof prototype === "object" && Object.getPrototypeOf(prototype) === null))
      return { type: item.type, id: item.id };
  }
  errors.push(finding("unsupported", path, [], null, "A declaration record",
    "Only a record can own a declaration.", "Supply a plain record with a declaration type and id."));
  return undefined;
}
