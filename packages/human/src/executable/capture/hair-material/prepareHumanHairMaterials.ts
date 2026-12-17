import type {
  AutoMovieHumanHairColor,
  IAutoMovieColor,
  IAutoMovieEncodePng,
  IAutoMovieMaterial,
  IAutoMovieTextureReference,
} from "@automovie/interface";
import { AutoMovieRenderMaterial } from "@automovie/render";
import * as THREE from "three";

import { HUMAN_HAIR_MIXTURES } from "../../../internal/hair-material/HUMAN_HAIR_MIXTURES";
import { bakeHumanHairCard } from "../../../internal/hair-material/bakeHumanHairCard";
import { humanHairMaterial } from "../../../internal/hair-material/humanHairMaterial";
import { humanHairTint } from "../../../internal/hair-material/humanHairTint";
import type { IHumanHairMaterials } from "./IHumanHairMaterials";

/**
 * Borrow one immutable surface per requested colour, for cards or for shafts.
 *
 * Render configures each texture binding once, and tint clones share the
 * configured maps. The white card serves every single colour and the normal
 * image every card. A mixture owns a colour image per seed. Shaved and
 * shaft-only captures bake nothing. A new capture creates a new owner.
 */
export function prepareHumanHairMaterials(): IHumanHairMaterials {
  // Each mixture and seed by its image, and every single colour by its name.
  const cards: Map<string, THREE.MeshPhysicalMaterial> = new Map();
  const shafts: Map<string, THREE.MeshPhysicalMaterial> = new Map();
  const textures: Map<string, THREE.DataTexture> = new Map();
  let white: THREE.MeshPhysicalMaterial | undefined;
  let builds: number = 0;
  let disposed: boolean = false;

  /** Build one card surface and bake the images it is the first to bind. */
  function build(color: AutoMovieHumanHairColor, seed: number): THREE.MeshPhysicalMaterial {
    const material: IAutoMovieMaterial = humanHairMaterial(color, true, seed);
    const baked: ReturnType<typeof bakeHumanHairCard> = bakeHumanHairCard(color, seed);
    ++builds;
    return AutoMovieRenderMaterial.build(
      material,
      (reference: IAutoMovieTextureReference): THREE.DataTexture => {
        let texture: THREE.DataTexture | undefined = textures.get(reference.asset);
        if (texture === undefined) {
          texture = upload(reference.colorSpace === "srgb" ? baked.color : baked.normal);
          textures.set(reference.asset, texture);
        }
        return texture;
      },
    );
  }

  function borrow(
    surfaces: typeof cards,
    key: string,
    make: () => THREE.MeshPhysicalMaterial,
  ): THREE.MeshPhysicalMaterial {
    if (disposed) throw new Error("The hair materials have been disposed.");
    let material: THREE.MeshPhysicalMaterial | undefined = surfaces.get(key);
    if (material === undefined) {
      material = make();
      surfaces.set(key, material);
    }
    return material;
  }

  return {
    card(color: AutoMovieHumanHairColor, seed: number = 0): THREE.MeshPhysicalMaterial {
      if (HUMAN_HAIR_MIXTURES[color] !== undefined)
        return borrow(cards, `${color} ${seed}`, (): THREE.MeshPhysicalMaterial => build(color, seed));
      return borrow(cards, color, (): THREE.MeshPhysicalMaterial => {
        if (white === undefined) return white = build(color, seed);
        const tint: IAutoMovieColor = humanHairTint(color);
        const material: THREE.MeshPhysicalMaterial = white.clone();
        material.color.setRGB(tint.r, tint.g, tint.b);
        return material;
      });
    },
    shaft(color: AutoMovieHumanHairColor): THREE.MeshPhysicalMaterial {
      return borrow(shafts, color, (): THREE.MeshPhysicalMaterial =>
        AutoMovieRenderMaterial.build(humanHairMaterial(color, false)));
    },
    get textureBytes(): number {
      let bytes: number = 0;
      for (const texture of textures.values())
        bytes += texture.image.data?.byteLength ?? 0;
      return bytes;
    },
    get materialCount(): number { return cards.size + shafts.size; },
    get coverageBuilds(): number { return builds; },
    dispose(): void {
      if (disposed) return;
      disposed = true;
      const failures: unknown[] = [];
      for (const resources of [cards, shafts, textures]) {
        for (const resource of resources.values()) {
          try { resource.dispose(); } catch (error) { failures.push(error); }
        }
        resources.clear();
      }
      if (failures.length)
        throw new AggregateError(failures, "Hair resource disposal failed.");
    },
  };
}

/** Widen one baked image to the RGBA texture a decoded model image becomes. */
function upload(image: IAutoMovieEncodePng.IProps): THREE.DataTexture {
  const { width, height, pixels }: IAutoMovieEncodePng.IProps = image;
  const channels: number = pixels.length / (width * height);
  const rgba: Uint8Array = new Uint8Array(4 * width * height).fill(255);
  for (let i: number = 0; i < width * height; ++i)
    for (let c: number = 0; c < channels; ++c)
      rgba[4 * i + c] = pixels[channels * i + c]!;
  const texture: THREE.DataTexture = new THREE.DataTexture(rgba, width, height);
  texture.generateMipmaps = true;
  return texture;
}
