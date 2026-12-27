import { AutoMovieGeometryMath, AutoMovieGeometryMeshBuildingOperations as Mesh } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieVector2,
} from "@automovie/interface";

import { prepareHumanGlobeRadius } from "../eye-rig/prepareHumanGlobeRadius";
import { humanEyeGlobeDerive } from "../head/eye-globe/humanEyeGlobeDerive";
import { resolveHumanEyeGlobe } from "../head/eye-globe/resolveHumanEyeGlobe";
import type { IHumanEyeGlobe } from "../skin-appearance/IHumanEyeGlobe";

/**
 * Seat a globe at the eye joint and look forward.
 *
 * The globe has the person's own measures. The pocket is drawn round them, so a
 * globe that does not fit into it comes through the skin and is named.
 *
 * @param centre Eye joint in the skin's space, metres.
 * @param pocket Vertices of the eye pocket in the same space.
 * @param accuracy Greatest error of a point of the drawn skin that is allowed, metres. A chord of the
 *   globe misses its curve by a quarter of it, so that the lids that rest on it keep the rest.
 * @param globe The person's eyeball, millimetres.
 * @param notes Takes an entry for a globe that comes through its pocket.
 */
export function registerHumanEye(
  centre: AutoMovieVector3Tuple, pocket: readonly AutoMovieVector3Tuple[],
  accuracy: number,
  globe: IHumanEyeGlobe.IDimensions = resolveHumanEyeGlobe(),
  notes: IAutoMovieConstructionDiagnostic[] = [],
): { positions: number[]; indices: number[] } {
  const { radial, limbusRadius, cornealRadius } = globe;
  const { axial, cornealCentre, apex } = humanEyeGlobeDerive(globe);
  const sag: number = accuracy / 4;
  const step = (radius: number): number => 4 *
    AutoMovieGeometryMath.asin(Math.sqrt(1000 * sag / (2 * radius)));
  const segments: number = 4 * Math.ceil(Math.PI / (2 * step(radial)));
  const sclera: number = Math.PI - AutoMovieGeometryMath.asin(limbusRadius / radial);
  const cornea: number = AutoMovieGeometryMath.asin(limbusRadius / cornealRadius);
  // An ellipse contracts the circle on its longer semi-axis, which bounds its sag.
  const back: number = Math.ceil(sclera / step(Math.max(axial, radial)));
  const front: number = Math.ceil(cornea / step(cornealRadius));
  // The profile turns about +Y. A quarter turn then lays that axis along the gaze.
  const profile: IAutoMovieVector2[] = [];
  for (let i = 0; i <= back; ++i) {
    const angle: number = sclera * i / back;
    profile.push({
      x: i ? radial * AutoMovieGeometryMath.sin(angle) / 1000 : 0,
      y: -axial * AutoMovieGeometryMath.cos(angle) / 1000,
    });
  }
  for (let i = 1; i < front; ++i) {
    const angle: number = cornea * (front - i) / front;
    profile.push({
      x: cornealRadius * AutoMovieGeometryMath.sin(angle) / 1000,
      y: (cornealCentre + cornealRadius * AutoMovieGeometryMath.cos(angle)) / 1000,
    });
  }
  profile.push({ x: 0, y: apex / 1000 });
  const mesh: ReturnType<typeof Mesh.revolveMeridians> = Mesh.revolveMeridians({
    profile,
    segments,
  });

  // Join the first and last meridian and both poles.
  const local: number[] = [];
  const map: number[] = [];
  for (let i = 0; i < mesh.positions.length / 3; ++i) {
    const row: number = i % profile.length;
    if (
      i >= profile.length &&
      (row === 0 ||
      row === profile.length - 1 ||
      i >= segments * profile.length)
    ) {
      map.push(map[row]!);
      continue;
    }
    map.push(local.length / 3);
    local.push(
      mesh.positions[3 * i + 1]!,
      mesh.positions[3 * i]!,
      -mesh.positions[3 * i + 2]!,
    );
  }
  const indices: number[] = [];
  for (let t = 0; t < mesh.indices!.length; t += 3) {
    const [a, b, c] = [
      map[mesh.indices![t]!]!,
      map[mesh.indices![t + 1]!]!,
      map[mesh.indices![t + 2]!]!,
    ];
    if (a !== b && b !== c && c !== a) indices.push(a, b, c);
  }

  const radius: ReturnType<typeof prepareHumanGlobeRadius> = prepareHumanGlobeRadius(
    local,
  );
  let room: number = Infinity;
  for (const p of pocket) {
    const [x, y, z] = [p[0] - centre[0], p[1] - centre[1], p[2] - centre[2]];
    room = Math.min(room, AutoMovieGeometryMath.hypot(x, y, z) - radius(x, y, z));
  }
  if (room < -sag)
    notes.push({
      node: "eye.pocket",
      contract: "the eyeball lies inside its pocket",
      detail: `The globe of the ${centre[2] > 0 ? "right" : "left"} eye reaches up to ${(-1000 * room).toFixed(2)} mm through its pocket. It is drawn in its own size.`,
    });
  return {
    indices,
    positions: local.map((value, i) => centre[i % 3]! + value),
  };
}
