import type { IAutoMovieColor } from "../color/IAutoMovieColor";
import type { IAutoMovieRenderStyleBands } from "../render/material/IAutoMovieRenderStyleBands";
import type { IAutoMovieRenderStyleIllustration } from "../render/material/IAutoMovieRenderStyleIllustration";
import type { IAutoMovieRenderStyleInk } from "../render/material/IAutoMovieRenderStyleInk";
import type { AutoMovieTextureBinding } from "./AutoMovieTextureBinding";
import type { IAutoMovieMaterialOverlay } from "./IAutoMovieMaterialOverlay";
import type { IAutoMovieMaterialWear } from "./IAutoMovieMaterialWear";
import type { IAutoMovieProceduralSurface } from "./IAutoMovieProceduralSurface";

/**
 * A physically-based (PBR) surface material: the "what it's made of and how it
 * catches light" of a character or object surface.
 *
 * The base fields follow glTF's metallic-roughness model. The optional
 * transmission, volume, clearcoat, anisotropy, sheen and specular fields follow
 * the matching glTF `KHR_materials_*` extensions. The viewer builds a
 * `MeshPhysicalMaterial` from them. Subsurface, detail-normal and overlay
 * shader approximations have no glTF counterpart. Engine model admission owns
 * coefficient domains, while direct viewer callers must supply admitted values.
 *
 * Texture images are referenced by id: an image the enclosing model carries,
 * else a project asset. Their decoding and GPU lifetime belong to the
 * renderer's texture resolver, rather than this authoring record.
 *
 * Reference: glTF 2.0 `pbrMetallicRoughness`
 * (https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html#materials);
 * Khronos `KHR_materials_anisotropy`, `KHR_materials_sheen`,
 * `KHR_materials_specular` and `KHR_materials_volume`.
 */
export interface IAutoMovieMaterial {
  /** Stable id so meshes / scene nodes can cite this material. */
  id: string;

  /** Human / LLM readable label (e.g. `"glossy red plastic"`). Null if unnamed. */
  name: string | null;

  /** Diffuse / albedo base color (linear). */
  baseColor: IAutoMovieColor;

  /**
   * Metalness, `[0, 1]`. `0` = dielectric, `1` = metal.
   *
   * @minimum 0
   * @maximum 1
   */
  metallic: number;

  /**
   * PBR microfacet roughness in `[0, 1]`, from smooth to maximally rough; one
   * does not remove the specular lobe.
   *
   * @minimum 0
   * @maximum 1
   */
  roughness: number;

  /**
   * Cartoon beauty overrides for this material alone. Each omitted field
   * follows the scene. Physical beauty, guide passes and glTF ignore them.
   */
  bands?: IAutoMovieRenderStyleBands;

  /** Additional cartoon paint for this material only. Omission keeps the scene's look. */
  illustration?: IAutoMovieRenderStyleIllustration;

  /** Cartoon beauty lines on this material. Omit to follow the scene. */
  ink?: IAutoMovieRenderStyleInk;

  /**
   * Emissive RGB multiplier, or `null`. The viewer uses white when null and an
   * emissive image resolves, otherwise its non-emitting default; this adds
   * surface radiance without creating a scene light.
   */
  emissive: IAutoMovieColor | null;

  /**
   * Surface alpha in `[0, 1]`, independent of `baseColor.a` in the viewer.
   * Without `alphaMode`, values below one select alpha blending.
   *
   * @minimum 0
   * @maximum 1
   */
  opacity: number;

  /**
   * Id of an optional base-color texture map. `null` = flat `baseColor` only.
   * The image is an engine-resolved asset, never LLM-emitted pixels.
   */
  baseColorTexture: AutoMovieTextureBinding | null;

  /** GlTF-style combined metallic (B) and roughness (G) texture id. */
  metallicRoughnessTexture?: AutoMovieTextureBinding | null;

  /** Tangent-space normal-map texture id. */
  normalTexture?: AutoMovieTextureBinding | null;

  /**
   * Finite multiplier applied to the normal map's XY channels; negative flips
   * them.
   */
  normalScale?: number;

  /** Ambient-occlusion texture id. */
  occlusionTexture?: AutoMovieTextureBinding | null;

  /**
   * Occlusion strength in `[0, 1]`.
   *
   * @minimum 0
   * @maximum 1
   */
  occlusionStrength?: number;

  /**
   * Emissive texture multiplied by authored emissive RGB, or white when that
   * field is null.
   */
  emissiveTexture?: AutoMovieTextureBinding | null;

  /** Whether both sides of the surface are visible. */
  doubleSided?: boolean;

  /**
   * Whether it is a marking drawn over a surface it lies flush on, such as a
   * hob's printed zone on its glass. Its depth is biased toward the camera so
   * the surface beneath never shows through; glTF has no counterpart. Absent,
   * it is not.
   */
  decal?: boolean;

  /**
   * Alpha handling. Omitted, it is `blend` below opacity one and `opaque`
   * otherwise.
   */
  alphaMode?: "opaque" | "mask" | "blend";

  /** Alpha threshold used only by `mask`; defaults to 0.5. */
  alphaCutoff?: number;

  /**
   * Fraction of light transmitted through a physical dielectric, `[0, 1]`.
   *
   * @minimum 0
   * @maximum 1
   */
  transmission?: number;

  /** Index of refraction, finite and `>= 1`. */
  ior?: number;

  /**
   * Non-negative thickness of the body behind the surface, in metres. It
   * changes the render where `transmission` is above zero, and with
   * {@link subsurfaceRadius}.
   *
   * @minimum 0
   */
  thickness?: number;

  /**
   * Absorption along the rasterizer's estimated path through a transmissive
   * volume. Requires positive transmission and thickness. Omit for a clear
   * medium. This does not trace arbitrary refracted paths.
   */
  volumeAttenuation?: IAutoMovieMaterial.IVolumeAttenuation;

  /**
   * Linear texture whose green channel, `[0, 1]`, multiplies {@link thickness}
   * per texel, so one surface can vary in thickness.
   */
  thicknessTexture?: AutoMovieTextureBinding | null;

  /**
   * Fractional clear-coat lobe strength, `[0, 1]`.
   *
   * @minimum 0
   * @maximum 1
   */
  clearcoat?: number;

  /**
   * PBR microfacet roughness of the clear coat, `[0, 1]`: 0 for fresh lacquer, more for a
   * satin varnish or a coat that is worn. It blurs the reflection of the coat alone and
   * leaves that of the surface below. Omitted, 0; without {@link clearcoat} it does nothing.
   *
   * @minimum 0
   * @maximum 1
   */
  clearcoatRoughness?: number;

  /**
   * Anisotropic specular lobe, which stretches highlights along one surface
   * direction. The direction lies in the tangent frame of texture coordinates
   * UV0. Every part citing the material must therefore be a mesh with UV0,
   * which tessellated primitives do not emit. When a normal map is bound, the
   * viewer derives that frame from the normal map's transformed coordinates.
   * Omitted, the specular lobe is isotropic.
   */
  anisotropy?: IAutoMovieMaterial.IAnisotropy;

  /**
   * How thin round fibres that lie along the surface answer light: hair, silk, spun
   * glass. The surface then shows many of them side by side. They run along the
   * direction of {@link anisotropy}, which has to be stated beside it, from root to tip.
   * The base colour is that of the mass of fibres, and {@link specularIntensity} the share
   * of the light that other fibres leave at a place. It stands in place of the diffuse
   * light and the one stretched highlight of the lamps. Omitted, the surface has no
   * fibres; glTF has no counterpart.
   */
  fibre?: IAutoMovieMaterial.IFibre;

  /**
   * Sheen lobe: a microfibre layer that adds back-scattered light at grazing
   * angles. Omitted, there is no sheen.
   */
  sheen?: IAutoMovieMaterial.ISheen;

  /**
   * Strength of the dielectric specular reflection in `[0, 1]`, scaling the
   * Fresnel reflectance that {@link ior} implies; omitted, one. Metals ignore
   * it.
   *
   * @minimum 0
   * @maximum 1
   */
  specularIntensity?: number;

  /**
   * Linear texture whose alpha channel, `[0, 1]`, multiplies
   * {@link specularIntensity} per texel, so parts of one surface can reflect
   * more than others. It never raises the strength above `specularIntensity`.
   */
  specularIntensityTexture?: AutoMovieTextureBinding | null;

  /**
   * How far light spreads under the surface before it leaves again, for each
   * colour: the standard deviation along one axis of where it leaves around
   * where it entered, in metres. A beauty picture spreads the diffuse light by
   * a diffusion profile of that deviation across the surface seen, so shadows
   * and creases soften by the same width at every distance and picture size.
   *
   * Light also passes through a thin part to its far side, less by the same
   * profile the thicker the part is. Under `"soft"` scene shadows a lamp's shadow
   * map gives that thickness, so another body in between stops the light. A lamp
   * without a shadow and the light of the surroundings pass by the declared
   * {@link thickness}, or not at all without one. Behind a `"pcf"` or `"vsm"`
   * shadow map nothing passes.
   *
   * Omission keeps the ordinary physical response; glTF has no counterpart.
   */
  subsurfaceRadius?: IAutoMovieMaterial.ISubsurfaceRadius;

  /**
   * Optional second tangent-space normal map, blended over `normalTexture` by
   * whiteout blending, which adds the two maps' slopes. Use it for a fine
   * relief tiled with its own transform over a coarser map. glTF has one normal
   * slot, so this map has no glTF counterpart. Without a `normalTexture` it
   * stands in as the normal map.
   */
  detailNormalTexture?: AutoMovieTextureBinding | null;

  /**
   * Strength of `detailNormalTexture`'s slopes, a nonnegative finite factor;
   * omitted, one.
   *
   * @minimum 0
   */
  detailNormalScale?: number;

  /**
   * At most four ordered surface layers, each sampling a colour image and
   * optionally a normal image. Colour/roughness and replacement normals use
   * image coverage; multiply normals follow the separate formula on
   * `IAutoMovieMaterialOverlay`. glTF has no counterpart. Omitted or empty, no
   * overlay shader is installed.
   *
   * @maxItems 4
   */
  overlays?: IAutoMovieMaterialOverlay[];

  /**
   * Seeded solid-texture colour, roughness and relief generated in code, for a
   * surface with no sourced image. It replaces `baseColor` and `roughness`
   * wherever it applies, and engine model admission refuses it together with
   * `baseColorTexture` or `metallicRoughnessTexture`. Omitted, the surface is
   * uniform.
   */
  procedural?: IAutoMovieProceduralSurface;

  /**
   * Layers of wear, dirt, dust or growth, each placed per fragment by the
   * feature edges, the normal or a noise at bind pose. Omitted, the surface is
   * uniform.
   */
  wear?: IAutoMovieMaterialWear;

  /**
   * Planar specular reflection evaluated from a reflected camera clipped at a
   * flat surface plane (one level deep). Curved surfaces report an unsupported
   * finding instead of drawing a flat reflection. Omitted, no reflected camera
   * pass is rendered for this material.
   */
  reflection?: IAutoMovieMaterial.IReflection;
}

/** Specular, sheen and subsurface lobes of a material. */
export namespace IAutoMovieMaterial {
  /** Beer-Lambert transmittance of white light at a reference distance. */
  export interface IVolumeAttenuation {
    /** Linear RGB fractions in [0, 1]. Alpha has no effect. */
    color: IAutoMovieColor;

    /**
     * Positive reference distance in world metres.
     *
     * @exclusiveMinimum 0
     */
    distance: number;
  }

  /**
   * Anisotropic specular lobe: strength, direction and an optional direction
   * map.
   */
  export interface IAnisotropy {
    /**
     * Strength in `[0, 1]`; zero is isotropic.
     *
     * @minimum 0
     * @maximum 1
     */
    strength: number;

    /**
     * Finite direction in degrees, counterclockwise from the +u texture
     * direction toward +v; 90 runs the highlight streak along +v.
     */
    rotationDeg: number;

    /**
     * Linear texture whose red and green channels encode a tangent-space
     * direction, mapped from `[0, 1]` to `[-1, 1]` and rotated by
     * `rotationDeg`. Its blue channel multiplies `strength`. Null makes the
     * direction `rotationDeg` everywhere.
     */
    texture: AutoMovieTextureBinding | null;
  }

  /**
   * The light that one round fibre sends back, in three ways: off its near side, through
   * it, and back from its far side. Angles are those of the fibre in air.
   */
  export interface IFibre {
    /**
     * Standard deviation, along the fibre, of the highlight off its near side, degrees,
     * above zero. It is counted over half the sum of the angles that light and view make
     * with the plane across the fibre. A narrower highlight is also a brighter one. Light
     * that goes through or comes back from the far side spreads wider.
     *
     * @exclusiveMinimum 0
     */
    spreadAlongDeg: number;

    /**
     * How far the scales on it stand off toward the tip, degrees. The highlight off the
     * near side is moved by this angle toward the root and the others the other way.
     * Zero is a smooth fibre, and a negative number has the scales toward the root.
     */
    tiltDeg: number;
  }

  /** Microfibre sheen lobe: tint and roughness. */
  export interface ISheen {
    /** Linear sheen tint at full intensity; alpha is ignored. Black is no sheen. */
    color: IAutoMovieColor;

    /**
     * Sheen roughness in `[0, 1]`, from a narrow grazing rim to a broad soft
     * glow.
     *
     * @minimum 0
     * @maximum 1
     */
    roughness: number;
  }

  /** Deviations of the light spread under a surface, metres. */
  export interface ISubsurfaceRadius {
    /**
     * Deviation of red light, nonnegative metres.
     *
     * @minimum 0
     */
    r: number;

    /**
     * Deviation of green light, nonnegative metres.
     *
     * @minimum 0
     */
    g: number;

    /**
     * Deviation of blue light, nonnegative metres.
     *
     * @minimum 0
     */
    b: number;
  }

  /** Planar reflection parameters for flat reflective surfaces. */
  export interface IReflection {
    /**
     * Share of reflected radiance in `[0, 1]`.
     *
     * @minimum 0
     * @maximum 1
     */
    readonly reflectance: number;

    /**
     * Greatest surface roughness in `[0, 1]` at which planar reflection applies.
     *
     * @minimum 0
     * @maximum 1
     */
    readonly maxRoughness: number;

    /**
     * Modulates reflected share by Fresnel angle dependence when `true`.
     * Absent or `false` applies {@link reflectance} uniformly across viewing
     * angles.
     */
    readonly fresnel?: boolean;
  }
}
