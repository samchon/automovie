import { AutoMovieHumanModel } from "@automovie/human";
import type { IAutoMovieModelProducts } from "@automovie/interface";

import type { IAutoMovieCompilerSkinRequest } from "../../session";
import { digest } from "../content";
import type { IDatabase } from "../records/IDatabase";
import type { ISession } from "../session/ISession";
import { createSkinQueue } from "./createSkinQueue";

export function prepareSkin(database: IDatabase): ISession["prepareSkin"] {
  const enqueue: ReturnType<typeof createSkinQueue> = createSkinQueue(database);
  return (entry: string, request: IAutoMovieCompilerSkinRequest): ReturnType<ISession["prepareSkin"]> => {
    const preparation: IAutoMovieModelProducts.ISkinPreparation = structuredClone(request.preparation);
    const { storage, maximumBytes, replace, run }: IAutoMovieCompilerSkinRequest = request;
    return enqueue(entry, {
      sdkIdentity: request.sdkIdentity, storage, maximumBytes, replace, identity: preparation.identity,
      verifyInput: (): boolean => AutoMovieHumanModel.verifyPreparation(preparation, digest),
      verifyOutput: (bytes: Uint8Array): boolean => AutoMovieHumanModel.verifyArchive(preparation, bytes),
      run: (signal: AbortSignal): ReturnType<typeof run> => run(structuredClone(preparation), signal),
    });
  };
}
