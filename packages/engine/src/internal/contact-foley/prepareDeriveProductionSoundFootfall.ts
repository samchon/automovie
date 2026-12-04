import type {
  IAutoMovieCompiledShotSource,
  IAutoMovieFootfall,
  IAutoMovieModel,
  IAutoMoviePreparedSpace,
  IAutoMovieProductionSoundEvent,
  IAutoMovieSceneNode,
  IAutoMovieSurface,
} from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { AutoMovieEngineSpace } from "../../space/AutoMovieEngineSpace";
import { AUTOMOVIE_CONTACT_MODES } from "../../sound/constants/AUTOMOVIE_CONTACT_MODES";

/*
 * The contact of one recorded footfall: the performer's foot striking the
 * surface under it at the foot's touchdown speed.
 *
 * The foot sounds as its model's `footwear` class and the surface as its own
 * `acoustic` class, each `soft` when undeclared. The surface is the topmost
 * patch over the contact point, the same one whose height the stance planting
 * snapped the foot to (spaceGround); off every patch, or in a scene without a
 * space (`prepared` null), the foot meets the undeclared `ground`. Both
 * participants stand at the reference size: a shoe is about that long, and a
 * floor rings only over the patch a foot excites, never as one body of its
 * whole footprint. The surface is still, so the impact speed is the foot's own
 * touchdown speed.
 */
export function prepareDeriveProductionSoundFootfall(
  compiled: IAutoMovieCompiledShotSource,
  prepared: IAutoMoviePreparedSpace | null,
): (footfall: IAutoMovieFootfall) => IAutoMovieProductionSoundEvent.IContact {
  const models = new Map<string, IAutoMovieModel>();
  for (const model of compiled.models)
    if (!models.has(model.id)) models.set(model.id, model);
  const nodes = new Map<string, IAutoMovieSceneNode>();
  for (const node of compiled.scene.nodes)
    if (!nodes.has(node.id)) nodes.set(node.id, node);
  const surfaceAt = prepared === null
    ? undefined
    : AutoMovieEngineSpace.prepareSurfaceAt(prepared.space, prepared);
  return (footfall) => {
    const node = nodes.get(footfall.node);
    const model = node === undefined ? undefined : models.get(node.model);
    const surface: IAutoMovieSurface | null =
      surfaceAt?.(footfall.point.x, footfall.point.z) ?? null;
    return {
      participants: [
        {
          subject: footfall.node,
          material: model?.footwear ?? "soft",
          sizeMeters: AUTOMOVIE_CONTACT_MODES.referenceSizeMeters,
        },
        {
          subject: surface?.id ?? "ground",
          material: surface?.acoustic ?? "soft",
          sizeMeters: AUTOMOVIE_CONTACT_MODES.referenceSizeMeters,
        },
      ],
      impactSpeed: AutoMovieEngineVector3.length(footfall.velocity),
    };
  };
}
