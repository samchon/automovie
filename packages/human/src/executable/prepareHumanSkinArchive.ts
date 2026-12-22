import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryMath } from "@automovie/geometry";

import { prepareHumanSkinSurface } from "../internal/model/prepareHumanSkinSurface";
import { bindRegisteredHumanSkin } from "../internal/skin-rig/bindRegisteredHumanSkin";
import type { IHumanSkinPreparationSpec } from "../internal/skin-rig/archive/IHumanSkinPreparationSpec";
import { digestHumanSkinSpec } from "../internal/skin-rig/archive/digestHumanSkinSpec";
import { encodeHumanSkin } from "../internal/skin-rig/archive/encodeHumanSkin";

/**
 * Prepare the realistic skin of one captured person for the local cache host.
 *
 * The compiler resolves the person's shape, skeleton and bind from the spec's
 * parameters. The archive carries the identity of the spec, which the host
 * compares with the page's request before it publishes the bytes.
 */
export function prepareHumanSkinArchive(input: unknown): { identity: string; archive: Uint8Array } {
  const spec: IHumanSkinPreparationSpec = input as IHumanSkinPreparationSpec;
  const { revision, skeletonId, parameters, piecesChord, jaw, contact, includeCoordinates } = spec;
  const location = { file: "prepareHumanSkinArchive.ts", line: 1, column: 1 };
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    const preparation = compiler.model.product({
      type: "skin", id: revision, location, piecesChord, detail: contact ? "contact" : "coordinates",
      human: { type: "human", id: revision, location, parameters },
    }, { type: "skinPreparation" });
    if (!preparation.success)
      throw new Error(JSON.stringify(preparation.errors), { cause: preparation.errors });
    const surface = prepareHumanSkinSurface({ ...preparation.value, ...(jaw && { jaw }) });
    if (!surface.success)
      throw new Error(JSON.stringify(surface.errors), { cause: surface.errors });
    const identity: string = digestHumanSkinSpec(spec);
    const { prepared } = bindRegisteredHumanSkin({
      ...surface.value, options: { ...surface.value.options, revision, ...(skeletonId && { skeletonId }) },
    }, identity);
    // The cache host accepts up to one GiB per archive.
    return { identity, archive: encodeHumanSkin(prepared, identity, AutoMovieGeometryMath.pow(1024, 3), { includeCoordinates }) };
  } finally {
    compiler.close();
  }
}
