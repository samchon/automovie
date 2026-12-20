import { AutoMovieGeometryMeshBuildingOperations as Mesh } from "@automovie/geometry";
import type {
  IAutoMovieHumanEyelid,
  IAutoMovieProfilePoint,
} from "@automovie/interface";

import { humanEyeGlobeDerive } from "../head/eye-globe/humanEyeGlobeDerive";
import { humanEyeGlobeDimensions } from "../head/eye-globe/humanEyeGlobeDimensions";
import type { IPrepareHumanSkinOptions } from "./IPrepareHumanSkinOptions";

/** Revolve one biometric profile and seat it in each lid's own gaze frame. */
export function registerHumanBodyEyes(
  lids: readonly IAutoMovieHumanEyelid.IColumns[],
  detail: "reference" | "master",
  maximumSagMm?: number,
): NonNullable<IPrepareHumanSkinOptions["eyePieces"]> {
  const { radial, limbusRadius, cornealRadius } = humanEyeGlobeDimensions;
  const { axial, cornealCentre, apex } = humanEyeGlobeDerive();
  // Bound each circular chord's sag in mm. An ellipse is a contraction
  // of the circle on its larger semi-axis. Preserve the exact limbus.
  const sag: number = Math.min(detail === "master" ? 0.1 : 0.025, maximumSagMm ?? Infinity);
  // The half-angle identity avoids subtracting a tiny sag from one.
  const step = (radius: number): number => maximumSagMm === undefined
    ? 2 * Math.acos(1 - sag / radius)
    : 4 * Math.asin(Math.sqrt(sag / (2 * radius)));
  const segments: number = 4 * Math.ceil(Math.PI / (2 * step(radial)));
  const sclera: number = Math.PI - Math.asin(limbusRadius / radial);
  const cornea: number = Math.asin(limbusRadius / cornealRadius);
  const back: number = Math.ceil(sclera / step(Math.max(axial, radial)));
  const front: number = Math.ceil(cornea / step(cornealRadius));
  // revolveMeridians emits six indices per quad into one ECMAScript array.
  if (!(6 * segments * (back + front) <= 0xffff_ffff))
    throw new RangeError("The requested eye chord exceeds the index array capacity.");
  const profile: IAutoMovieProfilePoint[] = [];
  for (let i = 0; i <= back; ++i) {
    const angle = sclera * i / back;
    profile.push({
      x: radial * Math.sin(angle) / 1000,
      y: -axial * Math.cos(angle) / 1000,
    });
  }
  for (let i = 1; i < front; ++i) {
    const angle = cornea * (front - i) / front;
    profile.push({
      x: cornealRadius * Math.sin(angle) / 1000,
      y: (cornealCentre + cornealRadius * Math.cos(angle)) / 1000,
    });
  }
  profile.push({ x: 0, y: apex / 1000 });
  const mesh = Mesh.revolveMeridians({ profile, segments });
  // Rigid pieces carry no UV seam. Share the first meridian and both
  // poles, dropping only the collapsed half of each pole quad.
  const map: number[] = [];
  const vertices: number[] = [];
  for (let i = 0; i < mesh.positions.length / 3; ++i) {
    const row = i % profile.length;
    if (i >= profile.length && (row === 0 || row === profile.length - 1 ||
        i >= segments * profile.length)) map.push(map[row]!);
    else map.push(vertices.push(i) - 1);
  }
  const indices: number[] = [];
  const source = mesh.indices!;
  for (let i = 0; i < source.length; i += 3) {
    const a = map[source[i]!]!;
    const b = map[source[i + 1]!]!;
    const c = map[source[i + 2]!]!;
    if (a !== b && b !== c && c !== a) indices.push(a, b, c);
  }
  return lids.map(({ name, globe }) => {
    const positions: number[] = [];
    for (const i of vertices)
      for (let j = 0; j < 3; ++j) {
        // Local Y is gaze, X is up. Reflect +Z left into +Z right once.
        const point = globe.centre[j]! / 1000 +
          mesh.positions[3 * i]! * globe.up[j]! +
          mesh.positions[3 * i + 1]! * globe.forward[j]! +
          mesh.positions[3 * i + 2]! * globe.lateral[j]!;
        positions.push(j === 2 ? -point : point);
      }
    return { name: name === "eye.left" ? "eye.globe.mirror" : "eye.globe", positions, indices };
  });
}
