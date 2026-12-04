import type { IAutoMovieExternalModelInspection } from "@automovie/interface";

import { throwsError } from "../../../../../test/src/features/internal/predicates";
import type { ITest12MotionDocument } from "./ITest12MotionDocument";
import { test12MotionFixture } from "./test12MotionFixture";
import { test12MotionInspect } from "./test12MotionInspect";

/**
 * Observe the inspector's named refusal for an authored malformed document using fresh fixture bytes.
 */
export function test12MotionRejectsDocument(
  document: ITest12MotionDocument,
  message: string,
): boolean {
  const fixture: {
    document: ITest12MotionDocument;
    bytes: Buffer<ArrayBuffer>;
    payload: Buffer<ArrayBuffer>;
    cubicRotation: number[];
  } = test12MotionFixture(document);
  return throwsError(
    (): IAutoMovieExternalModelInspection => test12MotionInspect(fixture),
    message,
  );
}
