import * as THREE from "three";

import { AutoMovieHumanJawPose } from "../../skeleton/pose/AutoMovieHumanJawPose";
import type { IHumanCaptureFraming } from "./IHumanCaptureFraming";
import type { IHumanVisemeScene } from "./viseme/IHumanVisemeScene";

/** Centre the shared mouth and speech cameras halfway down the incisor chord. */
export function humanMouthFraming(
  input: Pick<IHumanVisemeScene, "prepared" | "mouth" | "root" | "camera">,
  limit: number,
): IHumanCaptureFraming {
  const { mouth, prepared, root, camera }: typeof input = input;
  const half: number = AutoMovieHumanJawPose.opening(prepared, limit) / 2;
  return {
    centre: root.localToWorld(
      new THREE.Vector3(mouth.front / 1000, (mouth.stomion - half) / 1000, 0),
    ),
    // Four half-widths across the square leave a half-width on either side.
    distance: (2 * mouth.width) / (1000 * Math.tan(camera.fov * Math.PI / 360)),
  };
}
