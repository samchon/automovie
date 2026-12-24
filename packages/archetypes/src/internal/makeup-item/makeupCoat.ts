import type {
  IAutoMovieColor,
  IAutoMovieMaterial,
  IAutoMovieModelOutput,
  IAutoMovieRigChannel,
} from "@automovie/interface";

/**
 * A coat of powder or paint that lies flush on a part, whose channel from 0 to 1 brings
 * it on, or wears it off where it is there at rest.
 *
 * @param coat The id of the channel, that of the material which a part of the coated
 *   one's own shape takes, the colour, and whether it is there at rest.
 */
export function makeupCoat(coat: {
  readonly channel: string;
  readonly material: string;
  readonly color: Pick<IAutoMovieColor, "r" | "g" | "b">;
  readonly worn?: true;
}): {
  readonly materials: readonly IAutoMovieMaterial[];
  readonly outputs: readonly IAutoMovieModelOutput[];
  readonly channels: readonly IAutoMovieRigChannel[];
} {
  const { channel, material, color, worn } = coat;
  const { r, g, b } = color;
  return {
    materials: [
      {
        id: material,
        name: material,
        baseColor: { r, g, b, a: 1, hex: null },
        metallic: 0,
        roughness: 0.9,
        emissive: null,
        opacity: worn === true ? 1 : 0,
        baseColorTexture: null,
        decal: true,
        alphaMode: "blend",
      },
    ],
    outputs: [
      {
        channel,
        factor: worn === true ? -1 : 1,
        to: { type: "material", material, property: "opacity" },
      },
    ],
    channels: [
      { id: channel, unit: "share", range: { least: 0, most: 1 }, rest: 0 },
    ],
  };
}
