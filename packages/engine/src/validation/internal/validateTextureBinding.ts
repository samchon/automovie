import type {
  AutoMovieTextureBinding,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

import { materialTextureBinding } from "../../render/internal/materialTextureBinding";
import { validateTextureReference } from "./validateTextureReference";

/*
 * Admit an authored texture binding against the slot's expected decoding. A
 * bare asset id normalizes to UV set 0 in that decoding, so it always passes;
 * the reference checks therefore only ever report structured bindings.
 */
export function validateTextureBinding(
  binding: AutoMovieTextureBinding | null | undefined,
  path: string,
  expectedColorSpace: "srgb" | "linear",
  collector: IAutoMovieViolationAppendSink,
): void {
  if (binding === undefined || binding === null) return;
  validateTextureReference(
    materialTextureBinding.normalize(binding, expectedColorSpace),
    path,
    expectedColorSpace,
    collector,
  );
}
