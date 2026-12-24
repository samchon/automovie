import { AutoMovieGeometryMeshBuildingOperations as Mesh } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanEyeGlobe,
  IAutoMovieVector2,
} from "@automovie/interface";

import { prepareHumanGlobeRadius } from "../eye-rig/prepareHumanGlobeRadius";
import { humanEyeGlobeDerive } from "../head/eye-globe/humanEyeGlobeDerive";
import { resolveHumanEyeGlobe } from "../head/eye-globe/resolveHumanEyeGlobe";
import { humanEyelidRule } from "../head/eyelid/humanEyelidRule";

/**
 * Seat a globe at the eye joint and look forward.
 *
 * The biometric profile gives the shape. Its size is the largest that leaves
 * the tear film clear at every vertex of the eye pocket. Where the joint has no
 * room in the pocket, the globe takes the size of its profile.
 *
 * @param centre Eye joint in the skin's space, metres.
 * @param pocket Vertices of the eye pocket in the same space.
 * @param notes Takes an entry for a joint without room in its pocket.
 */
export function registerHumanEye(
  centre: AutoMovieVector3Tuple, pocket: readonly AutoMovieVector3Tuple[],
  globe: IAutoMovieHumanEyeGlobe.IDimensions = resolveHumanEyeGlobe(),
  notes: IAutoMovieConstructionDiagnostic[] = [],
): { positions: number[]; indices: number[] } {
  const { radial, limbusRadius, cornealRadius } = globe;
  const { axial, cornealCentre, apex } = humanEyeGlobeDerive(globe);
  const step = (radius: number): number => 4 *
    Math.asin(Math.sqrt(SAG / (2 * radius)));
  const segments: number = 4 * Math.ceil(Math.PI / (2 * step(radial)));
  const sclera: number = Math.PI - Math.asin(limbusRadius / radial);
  const cornea: number = Math.asin(limbusRadius / cornealRadius);
  // An ellipse contracts the circle on its longer semi-axis, which bounds its sag.
  const back: number = Math.ceil(sclera / step(Math.max(axial, radial)));
  const front: number = Math.ceil(cornea / step(cornealRadius));
  // The profile turns about +Y. A quarter turn then lays that axis along the gaze.
  const profile: IAutoMovieVector2[] = [];
  for (let i = 0; i <= back; ++i) {
    const angle: number = sclera * i / back;
    profile.push({
      x: i ? radial * Math.sin(angle) / 1000 : 0,
      y: -axial * Math.cos(angle) / 1000,
    });
  }
  for (let i = 1; i < front; ++i) {
    const angle: number = cornea * (front - i) / front;
    profile.push({
      x: cornealRadius * Math.sin(angle) / 1000,
      y: (cornealCentre + cornealRadius * Math.cos(angle)) / 1000,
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
  let scale: number = Infinity;
  for (const p of pocket) {
    const [x, y, z] = [p[0] - centre[0], p[1] - centre[1], p[2] - centre[2]];
    scale =
      Math.min(scale, (Math.hypot(x, y, z) - humanEyelidRule.gap / 1000) / radius(x, y, z));
  }
  if (!(scale > 0 && scale < Infinity)) {
    scale = 1;
    notes.push({
      node: "eye.pocket",
      contract: "the centre of an eye lies inside its pocket",
      detail: `The pocket of the ${centre[2] > 0 ? "right" : "left"} eye leaves no room round the centre of its globe. The globe is drawn with a radius of ${radial.toFixed(1)} mm and meets the skin.`,
    });
  }
  return {
    indices,
    positions: local.map((value, i) => centre[i % 3]! + scale * value),
  };
}

/** Greatest distance in millimetres between a chord of the globe and its curve. */
const SAG: number = 0.025;
