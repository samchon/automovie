import {
  AutoMovieGeometryMath,
  AutoMovieGeometryMeshBuildingOperations,
  AutoMovieGeometryTriangleGeometryOperations,
} from "@automovie/geometry";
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
 * @param accuracy Greatest error of a point of the drawn skin that is allowed, metres. A chord of the
 *   globe misses its curve by a quarter of it, so that the lids that rest on it keep the rest.
 * @param globe The person's eyeball, millimetres.
 * @returns A placement for each eye with these dimensions. The pocket and
 *   centre are in metres. Each face indexes three points in the pocket.
 */
export function registerHumanEye(
  accuracy: number,
  globe: IHumanEyeGlobe.IDimensions = resolveHumanEyeGlobe(),
): (
  centre: AutoMovieVector3Tuple,
  pocket: readonly AutoMovieVector3Tuple[],
  notes?: IAutoMovieConstructionDiagnostic[],
  faces?: readonly number[],
) => { positions: number[]; indices: number[] } {
  const { radial, limbusRadius, cornealRadius } = globe;
  const { axial, cornealCentre, apex } = humanEyeGlobeDerive(globe);
  const sag: number = accuracy / 4;
  const step = (radius: number): number => 4 *
    AutoMovieGeometryMath.asin(Math.sqrt(1000 * sag / (2 * radius)));
  const segments: number = 4 * Math.ceil(Math.PI / (2 * step(radial)));
  const sclera: number = Math.PI -
    AutoMovieGeometryMath.asin(limbusRadius / radial);
  const cornea: number = AutoMovieGeometryMath.asin(
    limbusRadius / cornealRadius,
  );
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
  const mesh: ReturnType<typeof AutoMovieGeometryMeshBuildingOperations.revolveMeridians> = AutoMovieGeometryMeshBuildingOperations.revolveMeridians({
    profile,
    segments,
  });

  // Join the first and last meridian and both poles.
  const rows = profile.length;
  const local = new Float64Array(3 * (2 + segments * (rows - 2)));
  const map = new Uint32Array(mesh.positions.length / 3);
  let vertex = 0;
  for (let sector = 0; sector < segments; ++sector) {
    const first = sector * rows;
    map[first] = 0;
    map[first + rows - 1] = rows - 1;
    for (let row = sector ? 1 : 0; row < (sector ? rows - 1 : rows); ++row) {
      const i = 3 * (first + row);
      map[first + row] = vertex;
      local[3 * vertex] = mesh.positions[i + 1]!;
      local[3 * vertex + 1] = mesh.positions[i]!;
      local[3 * vertex + 2] = -mesh.positions[i + 2]!;
      ++vertex;
    }
  }
  map.copyWithin(segments * rows, 0, rows);
  const indices: number[] = [];
  for (let t = 0; t < mesh.indices!.length; t += 3) {
    const a = map[mesh.indices![t]!]!;
    const b = map[mesh.indices![t + 1]!]!;
    const c = map[mesh.indices![t + 2]!]!;
    if (a !== b && b !== c && c !== a) indices.push(a, b, c);
  }

  const radius: ReturnType<typeof prepareHumanGlobeRadius> = prepareHumanGlobeRadius(
    local,
  );
  return (centre, pocket, notes = [], faces = []) => {
    let room: number = Infinity;
    let throughCentre: boolean = false;
    const measure = (x: number, y: number, z: number): void => {
      const length: number = AutoMovieGeometryMath.hypot(x, y, z);
      if (length === 0) throughCentre = true;
      else room = Math.min(room, length - radius(x, y, z));
    };
    // A centre hit takes precedence over every finite depth in the
    // diagnostic. It changes neither the size nor the seat of the globe.
    for (const p of pocket) {
      measure(p[0] - centre[0], p[1] - centre[1], p[2] - centre[2]);
      if (throughCentre) break;
    }

    if (!throughCentre && faces.length) {
      // An edge or a face can pass inside even when all corners clear the eye.
      // Test the nearest points in scleral and corneal coordinates against
      // the actual meridian, including where the two surfaces meet.
      const weights: Float64Array = new Float64Array(3);
      const sample = (
        a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple, c: AutoMovieVector3Tuple,
        x: number, scale: number,
      ): void => {
        AutoMovieGeometryTriangleGeometryOperations.closestPointOnTriangle(
          0,
          centre[1],
          centre[2],
          (a[0] - x) * scale,
          a[1],
          a[2],
          (b[0] - x) * scale,
          b[1],
          b[2],
          (c[0] - x) * scale,
          c[1],
          c[2],
          weights,
        );
        const at = (i: number): number =>
          weights[0]! * (a[i]! - centre[i]!) +
          weights[1]! * (b[i]! - centre[i]!) +
          weights[2]! * (c[i]! - centre[i]!);
        measure(at(0), at(1), at(2));
      };
      for (let t = 0; t < faces.length; t += 3) {
        const a = pocket[faces[t]!]!;
        const b = pocket[faces[t + 1]!]!;
        const c = pocket[faces[t + 2]!]!;
        sample(a, b, c, centre[0], radial / axial);
        if (throughCentre) break;
        if (Math.max(a[0], b[0], c[0]) >= centre[0] + profile[back]!.y) {
          sample(a, b, c, centre[0] + cornealCentre / 1000, 1);
          if (throughCentre) break;
        }
      }
    }
    const side = centre[2] > 0 ? "right" : "left";
    // settleHumanOpenings reports a missing patch independently of fit.
    if (throughCentre || room < -sag)
      notes.push({
        node: "eye.pocket",
        contract: "the eyeball lies inside its pocket",
        detail: throughCentre
          ? `The pocket passes through the centre of the ${side} eye.`
          : `The globe of the ${side} eye reaches up to ${(-1000 * room).toFixed(2)} mm through its pocket. It is drawn in its own size.`,
      });
    const positions = new Array<number>(local.length);
    for (let i = 0; i < local.length; i += 3) {
      positions[i] = centre[0] + local[i]!;
      positions[i + 1] = centre[1] + local[i + 1]!;
      positions[i + 2] = centre[2] + local[i + 2]!;
    }
    return { indices: indices.slice(), positions };
  };
}
