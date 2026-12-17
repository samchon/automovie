import { prepareHumanSkinTableDigests } from "./prepareHumanSkinTableDigests";

/** Share one lazy reader for the immutable preparation tables in this process. */
export const digestHumanSkinTables: ReturnType<typeof prepareHumanSkinTableDigests> =
  prepareHumanSkinTableDigests();
