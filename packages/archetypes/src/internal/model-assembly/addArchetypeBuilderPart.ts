import { AutoMovieEngineMath } from "@automovie/engine";
import type {
  IAutoMovieGeometry,
  IAutoMovieModelPart,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { IArchetypeBuilderParts } from "./IArchetypeBuilderParts";
import type { IArchetypeBuilderTypesOptions } from "./IArchetypeBuilderTypesOptions";
import { NEUTRAL_ARCHETYPE_COLOR } from "./NEUTRAL_ARCHETYPE_COLOR";

/**
 * Record a primitive, admitted convex cell or visual mesh and its material.
 * Parameter inventory: The builder's parts, extended in place.
 * Parameter id: Unique part id.
 * Parameter geometry: Local geometry; no bounding representation is substituted.
 * Parameter at: Local origin in model metres.
 * Parameter rotation: Unit local-to-model quaternion, or identity when absent.
 * Parameter options: Optical colour, finite opacity from zero to one,
 * relative density or weight, and physical surface.
 * For a repeated part ID or invalid opacity.
 */
export function addArchetypeBuilderPart(
  inventory: IArchetypeBuilderParts,
  id: string,
  geometry: IAutoMovieGeometry,
  at: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion | undefined,
  options: IArchetypeBuilderTypesOptions | undefined,
): void {
  if (
    inventory.parts.some((part: IAutoMovieModelPart): boolean => part.id === id)
  )
    throw new Error(
      `Archetype ${inventory.archetype} already has a part "${id}"`,
    );
  const hex: string = (options?.color ?? NEUTRAL_ARCHETYPE_COLOR).toLowerCase();
  const opacity: number = options?.opacity ?? 1;
  if (opacity < 0 || opacity > 1)
    throw new Error(
      `Archetype ${inventory.archetype} part "${id}" opacity must lie in [0, 1]`,
    );
  const material: string = `flat-${hex.slice(1)}${
    opacity === 1 ? "" : opacity === 0 ? "-clear" : `-alpha${opacity}`
  }`;
  if (!inventory.materials.has(material))
    inventory.materials.set(material, {
      id: material,
      name: null,
      baseColor: AutoMovieEngineMath.srgbHexToLinearColor(hex),
      metallic: 0,
      roughness: 0.8,
      emissive: null,
      opacity,
      ...(opacity < 1 ? { alphaMode: "blend" as const } : {}),
      baseColorTexture: null,
    });
  if (options?.density !== undefined) inventory.density[id] = options.density;
  if (options?.share !== undefined) inventory.shares[id] = options.share;
  if (options?.surface !== undefined) inventory.surfaces[id] = options.surface;
  inventory.parts.push({
    id,
    name: null,
    geometry,
    material,
    attachedBone: null,
    transform: {
      translation: { ...at },
      rotation: rotation ?? { x: 0, y: 0, z: 0, w: 1 },
      scale: { ...AutoMovieArchetypeFrame.UNIT },
    },
  });
}
