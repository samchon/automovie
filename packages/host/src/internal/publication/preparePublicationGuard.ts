import type { BigIntStats } from "node:fs";
import * as fs from "node:fs/promises";
import * as path from "node:path";

import type { IPublicationGuard } from "./IPublicationGuard";
import type { IPublicationTargetSnapshot } from "./IPublicationTargetSnapshot";
import { assertUnlinkedDirectory } from "./assertUnlinkedDirectory";
import { readPublicationTargetStat } from "./readPublicationTargetStat";

/**
 * Verify the publication parent is link-free (creating missing unlinked
 * directories when requested) and snapshot the parent and every target path
 * before staging writes begin.
 */
export async function preparePublicationGuard(props: {
  readonly root?: string;
  readonly parent: string;
  readonly targets: readonly string[];
  readonly create?: boolean;
}): Promise<IPublicationGuard> {
  const parentRealpath: string = await assertUnlinkedDirectory(props.parent, {
    root: props.root,
    create: props.create,
  });
  const parentStat: BigIntStats = await fs.lstat(props.parent, { bigint: true });
  if (parentStat.isSymbolicLink() || !parentStat.isDirectory())
    throw new Error(
      `Publication parent ${props.parent} is linked or is not a directory.`,
    );
  const targets: IPublicationTargetSnapshot[] = [];
  for (const target of props.targets)
    targets.push({
      path: path.resolve(target),
      stat: await readPublicationTargetStat(target),
    });
  return {
    ...(props.root === undefined ? {} : { root: props.root }),
    parent: path.resolve(props.parent),
    parentRealpath,
    parentDev: parentStat.dev,
    parentIno: parentStat.ino,
    targets,
  };
}
