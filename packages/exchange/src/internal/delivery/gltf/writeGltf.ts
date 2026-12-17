import type {
  IAutoMovieExportError,
  IAutoMovieExportFile,
} from "@automovie/interface";

import { exportError } from "../admission/exportError";
import type { IGltfLayout } from "./IGltfLayout";
import { gltfImageName } from "./gltfImageName";
import { writeGltfStreams } from "./writeGltfStreams";

/** Allocate each deliverable once and expose no partial set on capacity failure. */
export function writeGltf(
  layout: IGltfLayout,
): IAutoMovieExportFile[] | IAutoMovieExportError {
  const { format, json, total, binary, streams, images } = layout;
  try {
    if (format === "gltf") {
      const files: IAutoMovieExportFile[] = [
        { name: "scene.gltf", mimeType: "model/gltf+json", bytes: json },
      ];
      if (binary > 0) {
        const bytes: Uint8Array<ArrayBuffer> = new Uint8Array(binary);
        writeGltfStreams(bytes, streams);
        files.push({
          name: "scene.bin",
          mimeType: "application/octet-stream",
          bytes,
        });
      }
      for (const [index, image] of images.entries())
        files.push({ name: gltfImageName(image, index), mimeType: image.mimeType, bytes: image.bytes });
      return files;
    }
    const bytes: Uint8Array<ArrayBuffer> = new Uint8Array(total);
    const view: DataView = new DataView(bytes.buffer);
    const padded: number = Math.ceil(json.length / 4) * 4;
    view.setUint32(0, 0x46546c67, true);
    view.setUint32(4, 2, true);
    view.setUint32(8, total, true);
    view.setUint32(12, padded, true);
    view.setUint32(16, 0x4e4f534a, true);
    bytes.set(json, 20);
    bytes.fill(0x20, 20 + json.length, 20 + padded);
    if (binary > 0) {
      view.setUint32(20 + padded, total - 28 - padded, true);
      view.setUint32(24 + padded, 0x004e4942, true);
      writeGltfStreams(
        bytes.subarray(28 + padded, 28 + padded + binary),
        streams,
      );
    }
    return [{ name: "scene.glb", mimeType: "model/gltf-binary", bytes }];
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    return exportError(
      "capacity",
      "output",
      total,
      "An allocatable file set",
      "The host cannot allocate the planned byte ranges.",
      "Reduce the selection or free host memory.",
    );
  }
}
