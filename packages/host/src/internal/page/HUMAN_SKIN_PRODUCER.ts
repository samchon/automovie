import { AutoMovieCompiler } from "@automovie/compiler";

import type { IPageArchiveProducer } from "./IPageArchiveProducer";

/**
 * The prepared skin of `human`, whose archives and entries keep the names they
 * had before the producer was a record.
 */
export const HUMAN_SKIN_PRODUCER: IPageArchiveProducer = {
  name: "human-skin",
  prepares: "prepareHumanSkinArchive",
  entry: "prepareHumanSkinArchive",
  signed: false,
  fields: ["skin"],
  folder: ["human-skin"],
  address: (identity: string, sdkIdentity: string): string =>
    AutoMovieCompiler.jobAddress("human-skin", identity, sdkIdentity),
};
