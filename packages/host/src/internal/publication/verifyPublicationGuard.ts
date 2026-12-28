import type { BigIntStats } from "node:fs";
import * as fs from "node:fs/promises";

import type { IPublicationGuard } from "./IPublicationGuard";
import type { IPublicationTargetStat } from "./IPublicationTargetStat";
import { assertUnlinkedDirectory } from "./assertUnlinkedDirectory";
import { readPublicationTargetStat } from "./readPublicationTargetStat";

/**
 * Re-verify immediately before committing renames that the publication parent
 * is still the same link-free directory and no destination target appeared,
 * disappeared, became linked, or changed since staging began.
 */
export async function verifyPublicationGuard(
  guard: IPublicationGuard,
): Promise<void> {
  const parentRealpath: string = await assertUnlinkedDirectory(guard.parent, {
    root: guard.root,
  });
  const parentStat: BigIntStats = await fs.lstat(guard.parent, { bigint: true });
  if (parentStat.isSymbolicLink() || !parentStat.isDirectory())
    throw new Error(
      `Publication parent ${guard.parent} is linked or is not a directory.`,
    );
  if (
    parentRealpath !== guard.parentRealpath ||
    parentStat.dev !== guard.parentDev ||
    parentStat.ino !== guard.parentIno
  )
    throw new Error(`Publication parent ${guard.parent} changed since staging.`);
  for (const target of guard.targets) {
    const current: IPublicationTargetStat | null =
      await readPublicationTargetStat(target.path);
    if (!sameTargetStat(target.stat, current))
      throw new Error(
        `Publication destination ${target.path} changed since staging.`,
      );
  }
}

/** Whether two target snapshots represent the same unmodified entry. */
function sameTargetStat(
  before: IPublicationTargetStat | null,
  after: IPublicationTargetStat | null,
): boolean {
  if (before === null || after === null) return before === after;
  return (
    before.isDirectory === after.isDirectory &&
    before.isFile === after.isFile &&
    before.dev === after.dev &&
    before.ino === after.ino &&
    before.size === after.size &&
    before.mtimeNs === after.mtimeNs &&
    before.ctimeNs === after.ctimeNs
  );
}
