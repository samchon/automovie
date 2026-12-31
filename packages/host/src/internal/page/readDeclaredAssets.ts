import type { IAutoMovieAssetProvenance } from "@automovie/interface";
import { existsSync } from "node:fs";
import * as path from "node:path";
import type { ViteDevServer } from "vite";

import { readProductionLayout } from "../production/layout/readProductionLayout";

/**
 * Read the digest that a production records for each of its asset files, by
 * project path.
 *
 * The records are the `assets` export of the module that `automovie.layout.assets`
 * names. The page server runs that module itself, so nothing that a page sends can
 * add a file, and Vite loads it again once it is edited, where it watches files. A
 * production without the module records no file. Of records with one path, the
 * last counts, as in font admission.
 *
 * @throws When the module fails or exports no list.
 */
export async function readDeclaredAssets(
  root: string,
  server: Pick<ViteDevServer, "ssrLoadModule">,
): Promise<ReadonlyMap<string, string>> {
  const digests: Map<string, string> = new Map();
  const module: string = readProductionLayout(root).assets;
  const file: string = path.resolve(root, module);
  if (!existsSync(file)) return digests;
  // Vite takes the plain path behind this prefix, without URL escapes.
  const { assets }: Readonly<Record<string, unknown>> =
    await server.ssrLoadModule(
      `/@fs/${file.split(path.sep).join("/").replace(/^\//u, "")}`,
    );
  if (!Array.isArray(assets))
    throw new Error(`${module} must export the asset records as the list assets.`);
  for (const { path: asset, digest } of assets as readonly IAutoMovieAssetProvenance[])
    digests.set(asset, digest);
  return digests;
}
