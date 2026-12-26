import {
  AutoMovieGeometryMath,
  AutoMovieGeometryMeshInspectionOperations,
} from "@automovie/geometry";
import type {
  AutoMovieViseme,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanSkinInstance,
  IAutoMovieHumanSkinInstanceUpdateResult,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieMesh,
  IAutoMovieSignedMeshQuery,
  IAutoMovieSignedMeshQueryHit,
} from "@automovie/interface";
import * as THREE from "three";

import { HUMAN_MOUTH_CLOSED } from "../../../internal/head/mouth/HUMAN_MOUTH_CLOSED";
import type { IHumanMouthLining } from "../../../internal/skin-rig/IHumanMouthLining";
import { pickHumanMouthLining } from "../../../internal/skin-rig/pickHumanMouthLining";
import { readHumanMouthRimSides } from "../../../internal/skin-rig/readHumanMouthRimSides";
import { faceHumanCaptureAction } from "../faceHumanCaptureAction";
import type { IHumanVisemeInspection } from "./IHumanVisemeInspection";
import { expressHumanCaptureSounds } from "./expressHumanCaptureSounds";

/**
 * Measure each isolated viseme on the posed mouth in body coordinates.
 *
 * The lining faces the air, so a negative signed distance places a tongue
 * vertex in flesh. The sign is undefined at an open boundary. Count those
 * queries separately so a missing surface cannot pass as containment.
 * For PP, measure each rim vertex against the opposite lip's segments. Where the
 * skin has no two lips, a finding of its own says that they were not measured.
 */
export function prepareHumanVisemeInspection(
  prepared: IAutoMovieHumanPreparedSkin,
): IHumanVisemeInspection {
  const body: IAutoMovieMesh = prepared.bodyMesh;
  const lining: IHumanMouthLining = pickHumanMouthLining(prepared);
  // The copies along a seam are one place at rest and stay one in every pose.
  const places: number[] = [];
  const at: readonly number[] = AutoMovieGeometryMath.weldMeshVertices(
    lining.vertices.flatMap((v: number): number[] =>
      Array.from(body.positions.slice(3 * v, 3 * v + 3)),
    ),
  ).vertices.map((place: number, i: number): number => {
    places[place] ??= lining.vertices[i]!;
    return place;
  });
  const oral: number[] = lining.indices.map((i: number): number => at[i]!);
  const triangles: ArrayLike<number> = body.indices!;
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  const sides: Int8Array = readHumanMouthRimSides(
    triangles,
    prepared.coordinates,
    prepared.owners,
    body.positions,
    notes,
  );
  const upper: number[] = [];
  const lower: number[] = [];
  for (let v: number = 0; v < sides.length; ++v)
    if (sides[v] !== 0) (sides[v] === 1 ? upper : lower).push(v);
  const lips: boolean = upper.length > 0 && lower.length > 0;
  for (const edge of [upper, lower])
    edge.sort((a: number, b: number): number =>
      body.positions[3 * a + 2]! - body.positions[3 * b + 2]!,
    );

  // Each commissure closes both sides though the rim's two paths
  // give it to one. Include the shared endpoints in both polylines.
  if (lips) for (const [from, to] of [
    [upper, lower],
    [lower, upper],
  ] as const) {
    if (body.positions[3 * from[0]! + 2]! < body.positions[3 * to[0]! + 2]!)
      to.unshift(from[0]!);
    if (
      body.positions[3 * from.at(-1)! +
      2]! >
      body.positions[3 * to.at(-1)! +
      2]!
    )
      to.push(from.at(-1)!);
  }
  const probe: IAutoMovieHumanSkinInstance = prepared.instantiate();
  return {
    measure: (
      viseme: AutoMovieViseme,
      beside: Readonly<Record<string, number>> = {},
    ): IAutoMovieInspectionDiagnostics.IFinding[] => {
      const update: IAutoMovieHumanSkinInstanceUpdateResult = probe.applyPose(
        faceHumanCaptureAction(viseme, { ...expressHumanCaptureSounds({ [viseme]: 1 }), ...beside }).pose,
      );
      if (!update.success)
        throw new Error(update.errors.map((e) => e.reason).join("; "));
      const posed: Float64Array = probe.positions();
      const tongue: Float64Array = probe.partPositions("mouth.tongue");
      // A skin without a lining holds no tongue vertex, so each of them counts as one at an open boundary.
      const query: IAutoMovieSignedMeshQuery | null = oral.length === 0 ? null
        : AutoMovieGeometryMeshInspectionOperations.createSignedMeshQuery(
          {
            positions: places.flatMap((v: number): number[] =>
              Array.from(posed.subarray(3 * v, 3 * v + 3)),
            ),
            normals: null,
            uvs: null,
            indices: oral,
            skin: null,
          },
          { boundary: "open" },
        );
      let outside: number = 0;
      let boundary: number = 0;
      let penetration: number = 0;
      for (let i: number = 0; i < tongue.length; i += 3) {
        const hit: IAutoMovieSignedMeshQueryHit | undefined =
          query?.([tongue[i]!, tongue[i + 1]!, tongue[i + 2]!]);
        if (hit === undefined || hit.boundary) ++boundary;
        else if (hit.signedDistance < 0) {
          ++outside;
          penetration = Math.max(penetration, -1000 * hit.signedDistance);
        }
      }
      const measurements: IAutoMovieInspectionDiagnostics.IMeasurement[] = [
        { name: "outside", value: outside, unit: "vertices", limit: 0 },
        { name: "boundary", value: boundary, unit: "vertices", limit: 0 },
        { name: "penetration", value: penetration, unit: "mm", limit: 0 },
      ];
      if (viseme === "PP" && lips) {
        const line: THREE.Line3 = new THREE.Line3();
        const sample: THREE.Vector3 = new THREE.Vector3();
        const closest: THREE.Vector3 = new THREE.Vector3();
        function gap(from: number[], to: number[]): number {
          let worst: number = 0;
          for (const v of from) {
            sample.fromArray(posed, 3 * v);
            let distance: number = Infinity;
            for (let j: number = 1; j < to.length; ++j) {
              line.start.fromArray(posed, 3 * to[j - 1]!);
              line.end.fromArray(posed, 3 * to[j]!);
              line.closestPointToPoint(sample, true, closest);
              distance = Math.min(distance, sample.distanceTo(closest));
            }
            worst = Math.max(worst, distance);
          }
          return worst;
        }
        // Use the skin's nanometre seam resolution. The two reconstructed
        // rim heights can differ by subnanometre round-off at closure.
        const separation: number = Math.max(gap(upper, lower), gap(lower, upper));
        measurements.push({
          name: "lip separation",
          value: Math.round(1e9 * separation) / 1e6,
          unit: "mm",
          limit: 2 * HUMAN_MOUTH_CLOSED,
        });
      }
      const defect: boolean = measurements.some(
        (m: IAutoMovieInspectionDiagnostics.IMeasurement): boolean =>
          Number(m.value) > Number(m.limit),
      );
      return [{
        check: "human.viseme",
        key: viseme,
        code: defect ? "viseme.contact.failed" : "viseme.contact.measured",
        paths: [],
        category: defect ? "error" : "warning",
        confidence: "confirmed",
        message: `${viseme} tongue containment and lip contact`,
        witness: { measurements },
      }, ...(viseme !== "PP" || lips ? [] : [{
        check: "human.viseme",
        key: `${viseme}.lips`,
        code: "viseme.lips.unavailable",
        paths: ["mouth"],
        category: "error",
        confidence: "confirmed",
        message: `The distance between the lips cannot be measured. ${notes[0]?.detail ?? "The skin has no rim of a mouth."}`,
        witness: {},
      } satisfies IAutoMovieInspectionDiagnostics.IFinding])];
    },
    dispose: (): void => probe.dispose(),
  };
}
