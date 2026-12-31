import type {
  IAutoMoviePartCourse,
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";
import { createRandom } from "../counter-random/createRandom";
import { deriveSeed } from "../counter-random/deriveSeed";
import type { ModelIssues } from "../model-runtime/ModelIssues";
import { cross, length, normalize, subtract } from "../vectors/vector3";

interface IPreparedTriangle {
  readonly p0: IAutoMovieVector3;
  readonly p1: IAutoMovieVector3;
  readonly p2: IAutoMovieVector3;
  readonly normal: IAutoMovieVector3;
  readonly tangent: IAutoMovieVector3;
  readonly bitangent: IAutoMovieVector3;
  readonly cumulativeEnd: number;
}

/**
 * Sample keyed surface occurrences uniformly by physical triangle area across one
 * selected face (#8832).
 *
 * Assigns permanent candidate keys before exclusion and derives each candidate's
 * triangle, uniform barycentric coordinates, yaw and scale independently from its own
 * key under `#8820` seed precedence (`scatter.seed -> use.seed -> enclosing seed -> 0`),
 * so omitting any key leaves every surviving occurrence frame bit-for-bit identical.
 *
 * @reference [PBRT v4 `SampleUniformTriangle`](https://raw.githubusercontent.com/mmp/pbrt-v4/master/src/pbrt/util/sampling.h)
 * @reference [Random123 counter-based keyed draws](https://www.thesalmons.org/john/random123/releases/1.11.2pre/docs/)
 */
export function scatterPartFace(
  triangles: readonly {
    readonly p0: IAutoMovieVector3;
    readonly p1: IAutoMovieVector3;
    readonly p2: IAutoMovieVector3;
  }[],
  spec: IAutoMoviePartCourse,
  resolvedSeed: number,
  scopeKey: string,
  path: readonly (string | number)[],
  issues: ModelIssues,
): {
  readonly count: number;
  readonly closed: boolean;
  readonly keys: readonly string[];
  readonly frames: readonly IAutoMovieTransform[];
  readonly stationsOf: (
    copy: number,
  ) => readonly { readonly steps: number; readonly frame: IAutoMovieTransform }[];
} | null {
  const scatter = spec.scatter;
  if (!scatter) return null;
  const scatterPath: readonly (string | number)[] = [...path, "scatter"];

  if (spec.shape !== undefined) {
    issues.tell(
      "model.assembly",
      "conflict",
      scatterPath,
      "A surface scatter course cannot also declare a 1D course shape.",
      scatter.face,
    );
    return null;
  }
  if (spec.chain !== undefined) {
    issues.tell(
      "model.assembly",
      "conflict",
      scatterPath,
      "A surface scatter course cannot also declare a predecessor chain.",
      scatter.face,
    );
    return null;
  }
  if (spec.spacing !== undefined || spec.pattern !== undefined || spec.travels !== undefined) {
    issues.tell(
      "model.assembly",
      "conflict",
      scatterPath,
      "A surface scatter course does not accept spacing, pattern or course travel.",
      scatter.face,
    );
    return null;
  }
  if (scatter.density !== undefined && spec.count !== undefined) {
    issues.tell(
      "model.assembly",
      "conflict",
      [...scatterPath, "density"],
      "State either scatter.density or course.count, not both.",
      scatter.density,
    );
    return null;
  }
  if (scatter.density === undefined && spec.count === undefined) {
    issues.tell(
      "model.assembly",
      "missing",
      scatterPath,
      "A surface scatter course requires either scatter.density or course.count.",
      scatter.face,
    );
    return null;
  }
  if (scatter.density !== undefined) {
    if (scatter.density > 0 && scatter.density < Infinity) {
      // Valid positive density.
    } else {
      issues.tell(
        "model.assembly",
        "range",
        [...scatterPath, "density"],
        `Scatter density must be positive and finite; received ${scatter.density}.`,
        scatter.density,
      );
      return null;
    }
  }
  const scaleVar: number = scatter.scaleVariation ?? 0;
  if (scaleVar >= 0 && scaleVar < 1) {
    // Valid scale variation fraction.
  } else {
    issues.tell(
      "model.assembly",
      "range",
      [...scatterPath, "scaleVariation"],
      `Scatter scaleVariation must lie in [0, 1); received ${scaleVar}.`,
      scaleVar,
    );
    return null;
  }
  const yawDeg: number = scatter.yawDegrees ?? 0;
  if (yawDeg >= 0 && yawDeg < Infinity) {
    // Valid yaw variation span.
  } else {
    issues.tell(
      "model.assembly",
      "range",
      [...scatterPath, "yawDegrees"],
      `Scatter yawDegrees must be nonnegative and finite; received ${yawDeg}.`,
      yawDeg,
    );
    return null;
  }
  if (scatter.seed !== undefined && !Number.isSafeInteger(scatter.seed)) {
    issues.tell(
      "model.assembly",
      "range",
      [...scatterPath, "seed"],
      `Scatter seed must be a safe integer; received ${scatter.seed}.`,
      scatter.seed,
    );
    return null;
  }

  // Build positive-area physical triangles and cumulative area distribution once.
  const prepared: IPreparedTriangle[] = [];
  let totalArea: number = 0;
  for (let i: number = 0; i < triangles.length; ++i) {
    const tri = triangles[i]!;
    const e1: IAutoMovieVector3 = subtract(tri.p1, tri.p0);
    const e2: IAutoMovieVector3 = subtract(tri.p2, tri.p0);
    const nVec: IAutoMovieVector3 = cross(e1, e2);
    const twiceArea: number = length(nVec);
    if (twiceArea > 0 && twiceArea < Infinity) {
      // Positive area triangle.
    } else {
      continue;
    }
    const area: number = 0.5 * twiceArea;
    totalArea += area;
    const normal: IAutoMovieVector3 = {
      x: nVec.x / twiceArea,
      y: nVec.y / twiceArea,
      z: nVec.z / twiceArea,
    };
    const ref: IAutoMovieVector3 =
      Math.abs(normal.y) < 0.9 ? { x: 0, y: 1, z: 0 } : { x: 1, y: 0, z: 0 };
    const tangent: IAutoMovieVector3 = normalize(cross(ref, normal));
    const bitangent: IAutoMovieVector3 = cross(tangent, normal);
    prepared.push({
      p0: tri.p0,
      p1: tri.p1,
      p2: tri.p2,
      normal,
      tangent,
      bitangent,
      cumulativeEnd: totalArea,
    });
  }

  const hasArea: boolean = prepared.length > 0 && totalArea > 0;
  if (!hasArea) {
    issues.tell(
      "model.assembly",
      "range",
      [...scatterPath, "face"],
      `Target face "${scatter.face}" on "${scatter.on}" has no positive surface area.`,
      scatter.face,
    );
    return null;
  }

  const minCount: number = spec.least ?? 1;
  let candidateCount: number;
  if (scatter.density !== undefined) {
    const raw: number = totalArea * scatter.density;
    const mode = scatter.rounding ?? "nearest";
    const eps: number = 8 * Number.EPSILON * Math.max(1, raw);
    if (mode === "floor") candidateCount = Math.floor(raw + eps);
    else if (mode === "ceil") candidateCount = Math.ceil(raw - eps);
    else candidateCount = Math.round(raw);
  } else {
    candidateCount = spec.count!;
  }

  if (
    !Number.isSafeInteger(candidateCount) ||
    candidateCount < minCount ||
    candidateCount > 0xffff_ffff
  ) {
    issues.tell(
      "model.assembly",
      "range",
      scatter.density !== undefined ? [...scatterPath, "density"] : path,
      `Scatter candidate count ${candidateCount} is outside [${minCount}, 4294967295].`,
      candidateCount,
    );
    return null;
  }

  if (candidateCount === 0) {
    if (spec.keys !== undefined && spec.keys.length !== 0) {
      issues.tell(
        "model.assembly",
        "range",
        [...path, "keys"],
        `Course keys length ${spec.keys.length} must match generated copy count 0.`,
        spec.keys.length,
      );
      return null;
    }
    return { count: 0, closed: false, keys: [], frames: [], stationsOf: () => [] };
  }

  // Assign permanent candidate keys BEFORE exclusion so omitting any key never shifts surviving draws.
  const allKeys: string[] = [];
  if (spec.first !== undefined) {
    const conflict: boolean = spec.keys !== undefined;
    if (
      conflict ||
      !Number.isSafeInteger(spec.first) ||
      spec.first < 0 ||
      spec.first > Number.MAX_SAFE_INTEGER - (candidateCount - 1)
    ) {
      issues.tell(
        "model.assembly",
        conflict ? "conflict" : "range",
        [...path, "first"],
        conflict
          ? "A numbered course cannot also state copy keys."
          : "Every course number from the first to the last must be a nonnegative safe integer.",
        spec.first,
      );
      return null;
    }
  }
  if (spec.keys !== undefined) {
    if (spec.keys.length !== candidateCount) {
      issues.tell(
        "model.assembly",
        "range",
        [...path, "keys"],
        `Course keys length ${spec.keys.length} must match generated copy count ${candidateCount}.`,
        spec.keys.length,
      );
      return null;
    }
    const seen: Set<string> = new Set();
    for (let i: number = 0; i < spec.keys.length; ++i) {
      const key: string = spec.keys[i]!;
      if (!key) {
        issues.tell("model.assembly", "range", [...path, "keys", i], "Course copy key cannot be empty.", key);
        return null;
      }
      if (seen.has(key)) {
        issues.tell("model.assembly", "duplicate", [...path, "keys", i], `Duplicate course copy key "${key}".`, key);
        return null;
      }
      seen.add(key);
      allKeys.push(key);
    }
  } else {
    const first: number = spec.first ?? 0;
    for (let i: number = 0; i < candidateCount; ++i) allKeys.push(String(first + i));
  }

  const excluded: ReadonlySet<string> | null =
    scatter.exclude !== undefined && scatter.exclude.length > 0
      ? new Set(scatter.exclude)
      : null;

  const seedText: string = String(resolvedSeed);
  const outKeys: string[] = [];
  const outFrames: IAutoMovieTransform[] = [];
  const triCount: number = prepared.length;

  for (let i: number = 0; i < allKeys.length; ++i) {
    const key: string = allKeys[i]!;
    if (excluded !== null && excluded.has(key)) continue;

    // Independent per-key counter-based draws salted by seed, scope, target face, permanent key, and field.
    const candidateSeed: string = deriveSeed(
      seedText,
      "part-scatter",
      scopeKey,
      scatter.on,
      scatter.face,
      key,
    );
    const uTri: number = createRandom(deriveSeed(candidateSeed, "triangle")).float(0);
    const u1: number = createRandom(deriveSeed(candidateSeed, "u1")).float(0);
    const u2: number = createRandom(deriveSeed(candidateSeed, "u2")).float(0);

    // Binary search for first triangle with cumulativeEnd > uTri * totalArea.
    const targetArea: number = uTri * totalArea;
    let lo: number = 0;
    let hi: number = triCount - 1;
    while (lo < hi) {
      const mid: number = (lo + hi) >>> 1;
      if (prepared[mid]!.cumulativeEnd > targetArea) hi = mid;
      else lo = mid + 1;
    }
    const tri: IPreparedTriangle = prepared[lo]!;

    // PBRT uniform triangle barycentric mapping.
    const su: number = Math.sqrt(u1);
    const b0: number = 1 - su;
    const b1: number = u2 * su;
    const b2: number = su * (1 - u2);
    const translation: IAutoMovieVector3 = {
      x: b0 * tri.p0.x + b1 * tri.p1.x + b2 * tri.p2.x,
      y: b0 * tri.p0.y + b1 * tri.p1.y + b2 * tri.p2.y,
      z: b0 * tri.p0.z + b1 * tri.p1.z + b2 * tri.p2.z,
    };

    let tAxis: IAutoMovieVector3 = tri.tangent;
    let bAxis: IAutoMovieVector3 = tri.bitangent;
    if (yawDeg > 0) {
      const uYaw: number = createRandom(deriveSeed(candidateSeed, "yaw")).float(0);
      const rad: number = ((uYaw - 0.5) * yawDeg * Math.PI) / 180;
      const c: number = cosBinary64(rad);
      const s: number = sinBinary64(rad);
      tAxis = {
        x: c * tri.tangent.x + s * tri.bitangent.x,
        y: c * tri.tangent.y + s * tri.bitangent.y,
        z: c * tri.tangent.z + s * tri.bitangent.z,
      };
      bAxis = {
        x: -s * tri.tangent.x + c * tri.bitangent.x,
        y: -s * tri.tangent.y + c * tri.bitangent.y,
        z: -s * tri.tangent.z + c * tri.bitangent.z,
      };
    }

    const rotation: IAutoMovieQuaternion = basisToQuaternion(tAxis, tri.normal, bAxis);
    let uniformScale: number = 1;
    if (scaleVar > 0) {
      const uScale: number = createRandom(deriveSeed(candidateSeed, "scale")).float(0);
      uniformScale = 1 + (2 * uScale - 1) * scaleVar;
    }

    outKeys.push(key);
    outFrames.push({
      translation,
      rotation,
      scale: { x: uniformScale, y: uniformScale, z: uniformScale },
    });
  }

  return {
    count: outKeys.length,
    closed: false,
    keys: outKeys,
    frames: outFrames,
    stationsOf: () => [],
  };
}

/** Convert a right-handed orthonormal column basis `(ex, ey, ez)` to a unit quaternion. */
function basisToQuaternion(
  ex: IAutoMovieVector3,
  ey: IAutoMovieVector3,
  ez: IAutoMovieVector3,
): IAutoMovieQuaternion {
  const m00: number = ex.x;
  const m01: number = ey.x;
  const m02: number = ez.x;
  const m10: number = ex.y;
  const m11: number = ey.y;
  const m12: number = ez.y;
  const m20: number = ex.z;
  const m21: number = ey.z;
  const m22: number = ez.z;
  const trace: number = m00 + m11 + m22;
  let x: number;
  let y: number;
  let z: number;
  let w: number;
  if (trace > 0) {
    const s: number = 2 * Math.sqrt(trace + 1);
    w = 0.25 * s;
    x = (m21 - m12) / s;
    y = (m02 - m20) / s;
    z = (m10 - m01) / s;
  } else if (m00 > m11 && m00 > m22) {
    const s: number = 2 * Math.sqrt(1 + m00 - m11 - m22);
    w = (m21 - m12) / s;
    x = 0.25 * s;
    y = (m01 + m10) / s;
    z = (m02 + m20) / s;
  } else if (m11 > m22) {
    const s: number = 2 * Math.sqrt(1 + m11 - m00 - m22);
    w = (m02 - m20) / s;
    x = (m01 + m10) / s;
    y = 0.25 * s;
    z = (m12 + m21) / s;
  } else {
    const s: number = 2 * Math.sqrt(1 + m22 - m00 - m11);
    w = (m10 - m01) / s;
    x = (m02 + m20) / s;
    y = (m12 + m21) / s;
    z = 0.25 * s;
  }
  const norm: number = Math.sqrt(x * x + y * y + z * z + w * w);
  return norm > 0
    ? { x: x / norm, y: y / norm, z: z / norm, w: w / norm }
    : { x: 0, y: 0, z: 0, w: 1 };
}
