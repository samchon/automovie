import { sessionRigReaders } from "../rig-reading/sessionRigReaders";
import { registerPartModelQueries } from "../session/part-model/registerPartModelQueries";
import type { IDatabase } from "../records/IDatabase";

/** Bind the same owners as a standalone staging request. */
export function rigBindings(database: IDatabase): ReturnType<typeof sessionRigReaders> {
  let parts: ReturnType<typeof registerPartModelQueries> | undefined;
  return sessionRigReaders(database.snapshot("")!.kinds, () => parts ??= registerPartModelQueries(database));
}
