import type {
  AutoMovieViseme,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanSkinInstance,
  IAutoMovieHumanSkinInstanceUpdateResult,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieMesh,
  IAutoMovieSignedMeshQueryHit,
} from "@automovie/interface";
import * as THREE from "three";

import { HUMAN_MOUTH_CLOSED } from "../../../internal/head/mouth/HUMAN_MOUTH_CLOSED";
import { viewPreparedMesh } from "../../../internal/skin-rig/archive/viewPreparedMesh";
import { prepareHumanMouthLiningQuery } from "../../../internal/skin-rig/prepareHumanMouthLiningQuery";
import { readHumanMouthRimSides } from "../../../internal/skin-rig/readHumanMouthRimSides";
import { AutoMovieHumanSounds } from "../../../skeleton/rig/AutoMovieHumanSounds";
import type { IHumanVisemeInspection } from "./IHumanVisemeInspection";

/**
 * Measure each isolated viseme on the posed mouth in body coordinates.
 *
 * The lining faces the air, so a negative signed distance places a tongue
 * vertex in flesh. The sign is undefined at an open boundary. Count those
 * queries separately so a missing surface cannot pass as containment.
 * For PP, measure each rim vertex against the opposite lip's segments.
 * A survey of other oral parts can reuse its prepared lining for speech.
 */
export function prepareHumanVisemeInspection(
  prepared: IAutoMovieHumanPreparedSkin,
  lining: ReturnType<typeof prepareHumanMouthLiningQuery> = prepareHumanMouthLiningQuery(
    prepared,
  ),
): IHumanVisemeInspection {
  const body: IAutoMovieMesh = viewPreparedMesh(prepared.bodyMesh);
  const triangles: ArrayLike<number> = body.indices!;
  const sides: Int8Array = readHumanMouthRimSides(
    triangles,
    prepared.coordinates,
    prepared.owners,
    undefined,
    body.positions,
  );
  const upper: number[] = [];
  const lower: number[] = [];
  for (let v: number = 0; v < sides.length; ++v)
    if (sides[v] !== 0) (sides[v] === 1 ? upper : lower).push(v);
  for (const edge of [upper, lower])
    edge.sort((a: number, b: number): number =>
      body.positions[3 * a + 2]! - body.positions[3 * b + 2]!,
    );

  // Each commissure closes both sides even when the incident band triangles
  // assign it a side. Include the shared endpoints in both polylines.
  for (const [from, to] of [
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
  /** Every channel of the sounds at rest, so that no sound keeps the last one's. */
  const rest: Record<string, number> = Object.fromEntries(
    Object.values(AutoMovieHumanSounds).flat().map(({ of }) => [of, 0]),
  );
  const probe: IAutoMovieHumanSkinInstance = prepared.instantiate();
  return {
    measure: (
      viseme: AutoMovieViseme,
      beside: Readonly<Record<string, number>> = {},
    ): IAutoMovieInspectionDiagnostics.IFinding[] => {
      const expressionWeights: Record<string, number> = { ...rest };
      for (const { of, value } of AutoMovieHumanSounds[viseme]) expressionWeights[of] = value;
      Object.assign(expressionWeights, beside);
      const update: IAutoMovieHumanSkinInstanceUpdateResult = probe.patch({ expressionWeights });
      if (!update.success)
        throw new Error(update.errors.map((e) => e.reason).join("; "));
      const posed: Float64Array = probe.positions();
      const tongue: Float64Array = probe.partPositions("mouth.tongue");
      const query: ReturnType<typeof lining> = lining(posed);
      let outside: number = 0;
      let boundary: number = 0;
      let penetration: number = 0;
      for (let i: number = 0; i < tongue.length; i += 3) {
        const hit: IAutoMovieSignedMeshQueryHit =
          query([tongue[i]!, tongue[i + 1]!, tongue[i + 2]!]);
        if (hit.boundary) ++boundary;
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
      if (viseme === "PP") {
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
      }];
    },
    dispose: (): void => probe.dispose(),
  };
}
