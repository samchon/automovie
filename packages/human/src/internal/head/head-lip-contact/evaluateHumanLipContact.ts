import { AutoMovieGeometryMeshInspectionOperations } from "@automovie/geometry";

import type {
  IHumanLipContactColumn,
  IHumanLipContactGrid,
  IHumanLipContactInput,
  IHumanLipContactResult,
} from "./IHumanLipContactGrid";

/** Default lip-contact ramp ceiling in metres (`1.5 mm`). */
const DEFAULT_LIP_CONTACT_GAP_M: number = 0.0015;

/**
 * Evaluate bidirectional column-peak point-to-plane lip contact and its C1
 * flat-top cosine ramp over procedural upper and lower oral quad-loop grids.
 *
 * Source: `google/GNM@786bc242b0c3` (Apache-2.0),
 * `gnm/prediction/fitter/losses/sticky_lips.py:114-243,373-439` and
 * `gnm/prediction/fitter/math.py:264-320` (`point_to_plane_distance`,
 * `smooth_ramp`). Every grid vertex index comes from AutoMovie's procedural
 * oral topology rather than any fixed template index table.
 */
export function evaluateHumanLipContact(
  input: IHumanLipContactInput,
): IHumanLipContactResult {
  const { vertices, triangles, upper, lower }: IHumanLipContactInput = input;
  const gapSizeM: number = input.gapSizeM ?? DEFAULT_LIP_CONTACT_GAP_M;
  if (gapSizeM <= 0)
    throw new RangeError("Lip contact gapSizeM must be positive.");
  if (vertices.length % 3 !== 0)
    throw new RangeError("Lip contact vertices must pack xyz triples.");
  const vertexCount: number = vertices.length / 3;
  validateGrid(upper, vertexCount, "upper");
  validateGrid(lower, vertexCount, "lower");

  const normals: Float64Array =
    input.normals !== undefined
      ? input.normals
      : AutoMovieGeometryMeshInspectionOperations.computeAngleWeightedVertexNormals(
          {
            vertices,
            triangles,
          },
        ).normals;
  if (normals.length !== vertices.length)
    throw new RangeError(
      "Lip contact normals length must match vertices length.",
    );

  const upperColumns: IHumanLipContactColumn[] = evaluateDirection(
    vertices,
    normals,
    upper,
    lower,
    gapSizeM,
  );
  const lowerColumns: IHumanLipContactColumn[] = evaluateDirection(
    vertices,
    normals,
    lower,
    upper,
    gapSizeM,
  );

  let maxSignedGapM: number = -Infinity;
  let minSignedGapM: number = Infinity;
  let rampSum: number = 0;
  let penetrationCount: number = 0;
  const totalCount: number = upperColumns.length + lowerColumns.length;

  for (const col of upperColumns) {
    if (col.signedGapM > maxSignedGapM) maxSignedGapM = col.signedGapM;
    if (col.signedGapM < minSignedGapM) minSignedGapM = col.signedGapM;
    if (col.signedGapM < 0) penetrationCount += 1;
    rampSum += col.rampValue;
  }
  for (const col of lowerColumns) {
    if (col.signedGapM > maxSignedGapM) maxSignedGapM = col.signedGapM;
    if (col.signedGapM < minSignedGapM) minSignedGapM = col.signedGapM;
    if (col.signedGapM < 0) penetrationCount += 1;
    rampSum += col.rampValue;
  }

  return {
    upperColumns,
    lowerColumns,
    maxSignedGapM: totalCount === 0 ? 0 : maxSignedGapM,
    minSignedGapM: totalCount === 0 ? 0 : minSignedGapM,
    meanRamp: totalCount === 0 ? 0 : rampSum / totalCount,
    penetrationCount,
  };
}

/**
 * Evaluate the C1 flat-top cosine ramp `0.5 * (1 - cos(pi * clamp(d / g, 0, 1)))`.
 *
 * Source: `google/GNM@786bc242b0c3` (Apache-2.0), `math.py:306-309`.
 */
export function evaluateHumanLipCosineRamp(
  signedGapM: number,
  gapSizeM: number = DEFAULT_LIP_CONTACT_GAP_M,
): number {
  if (signedGapM <= 0) return 0;
  if (signedGapM >= gapSizeM) return 1;
  const t: number = signedGapM / gapSizeM;
  return 0.5 * (1 - Math.cos(Math.PI * t));
}

function validateGrid(
  grid: IHumanLipContactGrid,
  vertexCount: number,
  label: string,
): void {
  if (grid.rows < 0 || grid.cols < 0)
    throw new RangeError(`Lip contact ${label} grid dimensions must be >= 0.`);
  const expected: number = grid.rows * grid.cols;
  if (grid.indices.length !== expected)
    throw new RangeError(
      `Lip contact ${label} grid indices length (${grid.indices.length}) must equal rows * cols (${expected}).`,
    );
  for (let i: number = 0; i < expected; ++i) {
    const idx: number = grid.indices[i]!;
    if (idx < 0 || idx >= vertexCount)
      throw new RangeError(
        `Lip contact ${label} vertex index ${idx} out of range [0, ${vertexCount}).`,
      );
  }
}

function evaluateDirection(
  vertices: Float64Array | Float32Array,
  normals: Float64Array,
  source: IHumanLipContactGrid,
  partner: IHumanLipContactGrid,
  gapSizeM: number,
): IHumanLipContactColumn[] {
  const result: IHumanLipContactColumn[] = [];
  if (
    source.rows === 0 ||
    source.cols === 0 ||
    partner.rows === 0 ||
    partner.cols === 0
  )
    return result;

  const partnerTotal: number = partner.rows * partner.cols;
  for (let sc: number = 0; sc < source.cols; ++sc) {
    let bestDistSq: number = Infinity;
    let bestSourceRow: number = 0;
    let bestSourceVertex: number = source.indices[sc]!;
    let bestPartnerLinear: number = 0;
    let bestPartnerVertex: number = partner.indices[0]!;

    for (let sr: number = 0; sr < source.rows; ++sr) {
      const sv: number = source.indices[sr * source.cols + sc]!;
      const sx: number = vertices[3 * sv]!;
      const sy: number = vertices[3 * sv + 1]!;
      const sz: number = vertices[3 * sv + 2]!;

      for (let pl: number = 0; pl < partnerTotal; ++pl) {
        const pv: number = partner.indices[pl]!;
        const dx: number = sx - vertices[3 * pv]!;
        const dy: number = sy - vertices[3 * pv + 1]!;
        const dz: number = sz - vertices[3 * pv + 2]!;
        const dSq: number = dx * dx + dy * dy + dz * dz;
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          bestSourceRow = sr;
          bestSourceVertex = sv;
          bestPartnerLinear = pl;
          bestPartnerVertex = pv;
        }
      }
    }

    const partnerRow: number = Math.floor(bestPartnerLinear / partner.cols);
    const partnerColumn: number = bestPartnerLinear - partnerRow * partner.cols;
    const dx: number =
      vertices[3 * bestSourceVertex]! - vertices[3 * bestPartnerVertex]!;
    const dy: number =
      vertices[3 * bestSourceVertex + 1]! -
      vertices[3 * bestPartnerVertex + 1]!;
    const dz: number =
      vertices[3 * bestSourceVertex + 2]! -
      vertices[3 * bestPartnerVertex + 2]!;
    const signedGapM: number =
      dx * normals[3 * bestPartnerVertex]! +
      dy * normals[3 * bestPartnerVertex + 1]! +
      dz * normals[3 * bestPartnerVertex + 2]!;

    result.push({
      column: sc,
      peakRow: bestSourceRow,
      peakVertex: bestSourceVertex,
      partnerRow,
      partnerColumn,
      partnerVertex: bestPartnerVertex,
      signedGapM,
      rampValue: evaluateHumanLipCosineRamp(signedGapM, gapSizeM),
    });
  }
  return result;
}
