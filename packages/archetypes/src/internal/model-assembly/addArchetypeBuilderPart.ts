import { AutoMovieCoreMath } from "@automovie/core";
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
 *
 * @param inventory The builder's parts, extended in place.
 * @param id Unique part id.
 * @param geometry Local geometry; no bounding representation is substituted.
 * @param at Local origin in model metres.
 * @param rotation Unit local-to-model quaternion, or identity when absent.
 * @param options Optical colour, finite opacity from zero to one, relative
 *   density or weight, and physical surface.
 * @throws {Error} For a repeated part ID or invalid opacity.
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
      baseColor: AutoMovieCoreMath.srgbHexToLinearColor(hex),
      metallic: 0,
      roughness: 0.8,
      emissive: null,
      opacity,
      ...(opacity < 1 ? { alphaMode: "blend" as const } : {}),
      baseColorTexture: null,
    });
  // Define own data properties even for a part named "__proto__".
  function record<T>(table: Record<string, T>, value: T): void {
    Object.defineProperty(table, id, {
      value,
      enumerable: true,
      configurable: true,
      writable: true,
    });
  }
  if (options?.density !== undefined)
    record(inventory.density, options.density);
  if (options?.share !== undefined) record(inventory.shares, options.share);
  if (options?.surface !== undefined)
    record(inventory.surfaces, options.surface);
  inventory.parts.push({
    id,
    name: null,
    geometry,
    material,
    attachedBone: null,
    transform: {
      translation: { ...at },
      rotation: rotation === undefined
        ? { x: 0, y: 0, z: 0, w: 1 }
        : { ...rotation },
      scale: { ...AutoMovieArchetypeFrame.UNIT },
    },
  });
}
