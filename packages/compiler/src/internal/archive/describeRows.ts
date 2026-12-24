import { digest } from "../content";
import { describeLayout } from "../motion-archive/describeLayout";
import type { ISavedAnswer } from "../records/ISavedAnswer";

/** One row with every field that a row can have. */
const ROW: ISavedAnswer = {
  answer: { success: true, value: null, warnings: [] },
  reads: [{ collection: "", root: undefined, id: undefined, path: [], mode: "value", digest: undefined }],
};

/** The digest of the form of an archive, so that a changed form is never read as the present one. */
export function describeRows(): string {
  return digest(["query-archive", describeLayout(), ROW]);
}
