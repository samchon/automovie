import type { IAutoMovieExportError } from "@automovie/interface";

import { exportError } from "../admission/exportError";
import type { IGltfAsset } from "./IGltfAsset";
import type { IGltfImage } from "./IGltfImage";
import type { IGltfLayout } from "./IGltfLayout";
import type { IGltfPrimitive } from "./IGltfPrimitive";
import type { IGltfStream } from "./IGltfStream";
import type { IGltfView } from "./IGltfView";
import { gltfImageName } from "./gltfImageName";

/**
 * Plan glTF JSON and binary framing, including alignment padding.
 *
 * Every GLB length field is uint32 and every chunk is four-byte aligned.
 * Thus the largest complete file is 2^32 - 4 bytes. The logical buffer
 * length in JSON excludes the final zero padding of the BIN chunk.
 *
 * @see https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html#glb-file-format-specification
 */
export function planGltfLayout(
  asset: IGltfAsset,
  format: "gltf" | "glb",
  maximum: number,
): IGltfLayout | IAutoMovieExportError {
  const glb: boolean = format === "glb";
  const limit: number = glb ? Math.min(maximum, 0xfffffffc) : maximum;
  const { buffer, meshes, materials, nodes, roots, images } = asset;
  const views: IGltfView[] = buffer.views.slice();
  const streams: IGltfStream[] = buffer.streams.slice();
  const imageViews: number[] = [];
  let binary: number = buffer.length;
  let external: number = 0;
  if (binary > limit || !Number.isSafeInteger(binary)) return capacity();
  for (const image of images) {
    const length: number = image.bytes.byteLength;
    if (length === 0)
      return exportError("resource", "images", length, "Encoded image data",
        "The image has no bytes.", "Resolve the image before planning the file set.");
    if (glb) {
      const offset: number = Math.ceil(binary / 4) * 4;
      if (length > limit - offset) return capacity();
      imageViews.push(views.length);
      views.push({ buffer: 0, byteOffset: offset, byteLength: length });
      streams.push({ offset, component: 5121, values: image.bytes });
      binary = offset + length;
    } else {
      if (length > limit - binary - external) return capacity();
      external += length;
    }
  }
  const required: string[] = Array.from(asset.required);
  const used: string[] = required.slice();
  if (asset.lights.length > 0) used.push("KHR_lights_punctual");
  let finite: boolean = true;
  const text: string = JSON.stringify(
    {
      asset: { version: "2.0" },
      scene: 0,
      scenes: [{ nodes: roots.length > 0 ? roots : undefined }],
      nodes: nodes.length > 0 ? nodes : undefined,
      skins: asset.skins.length > 0 ? asset.skins : undefined,
      animations: asset.animations.length > 0 ? asset.animations : undefined,
      cameras: asset.cameras.length > 0 ? asset.cameras : undefined,
      extensionsUsed: used.length > 0 ? used : undefined,
      extensionsRequired: required.length > 0 ? required : undefined,
      extensions: asset.lights.length > 0
        ? { KHR_lights_punctual: { lights: asset.lights } }
        : undefined,
      meshes: meshes.length === 0
        ? undefined
        : meshes.map((primitives: IGltfPrimitive[], index: number) => ({
            name: asset.meshNames[index],
            primitives,
          })),
      materials: materials.length === 0 ? undefined : materials,
      samplers: asset.samplers.length === 0 ? undefined : asset.samplers,
      textures: asset.textures.length === 0 ? undefined : asset.textures,
      images: images.length === 0
        ? undefined
        : images.map((image: IGltfImage, index: number) =>
            glb
              ? { mimeType: image.mimeType, bufferView: imageViews[index] }
              : { mimeType: image.mimeType, uri: gltfImageName(image, index) },
          ),
      accessors: buffer.accessors.length === 0 ? undefined : buffer.accessors,
      bufferViews: views.length === 0 ? undefined : views,
      buffers: binary === 0
        ? undefined
        : [{ byteLength: binary, uri: glb ? undefined : "scene.bin" }],
    },
    (_key: string, value: unknown): unknown => {
      // Reject non-finite numbers before JSON serialization replaces them with null.
      if (typeof value === "number") {
        const validNumber: boolean = value > -Infinity && value < Infinity;
        if (!validNumber) finite = false;
      }
      return value;
    },
  );
  if (!finite)
    return exportError("binding", "metadata", null, "Finite JSON numbers",
      "A non-finite value would be replaced with null.", "Correct the source metadata.");
  // UTF-8 uses at least one byte per UTF-16 code unit in well-formed JSON.
  if (text.length > limit - external - binary) return capacity();
  const json: Uint8Array<ArrayBuffer> = new TextEncoder().encode(text);
  const total: number = glb
    ? 20 + Math.ceil(json.length / 4) * 4 + (binary > 0 ? 8 + Math.ceil(binary / 4) * 4 : 0)
    : json.length + binary + external;
  if (!Number.isSafeInteger(total) || total > limit) return capacity();
  return { format, json, total, binary, streams, images: glb ? [] : images };

  function capacity(): IAutoMovieExportError {
    return exportError(
      "capacity",
      "limits.outputBytes",
      maximum,
      "A representable file set within budget",
      "The encoded resources, framing and padding exceed the output capacity.",
      "Reduce the selection or provide sufficient byte capacity.",
    );
  }
}
