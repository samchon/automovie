import type {
  IAutoMovieMaterial,
  IAutoMovieMesh,
  IAutoMovieModelShapeDome,
  IAutoMovieModelShapeEllipsoid,
  IAutoMovieModelShapeTube,
  IAutoMoviePartWeb,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { atan2Binary64, cosBinary64, sinBinary64 } from "../binary64/binary64Operations";
import { DRAWN_DEVIATION } from "../drawn-deviation/DRAWN_DEVIATION";
import { expandTubeIntervals } from "../model-form/expandTubeIntervals";
import { roundSegments } from "../model-form/roundSegments";
import type { ModelIssues } from "../model-runtime/ModelIssues";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { facing } from "../rigid-transforms/transform/facing";
import { identity } from "../rigid-transforms/transform/identity";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { add, dot, length, scale, subtract } from "../vectors/vector3";
import type { IPartWebSpec } from "./IPartWebSpec";
import { partLook } from "./partLook";
import { preparePartWebMesh } from "./preparePartWebMesh";

/**
 * Compile one `IAutoMoviePartWeb.ICover` into a closed double-sided web spanning moving
 * coaxial sectors (`ellipsoid`, `dome`, or `tube`).
 *
 * Each meridian follows its owning sector's link and is ordered monotonically around the
 * shared pole axis, rotated so the first meridian lies on the first declared sector.
 */
export function compilePartCover(
  coverName: string,
  partId: string,
  cover: IAutoMoviePartWeb.ICover,
  sectors: readonly {
    readonly label: string;
    readonly shape:
      | IAutoMovieModelShapeEllipsoid
      | IAutoMovieModelShapeDome
      | IAutoMovieModelShapeTube;
    readonly link: string;
    readonly frameInLink: IAutoMovieTransform;
    readonly mirror?: readonly [number, number, number];
    readonly scale?: number;
  }[],
  localLinkFrames: ReadonlyMap<string, IAutoMovieTransform>,
  path: readonly (string | number)[],
  issues: ModelIssues,
): {
  readonly spec: IPartWebSpec;
  readonly mesh: IAutoMovieMesh;
  readonly material: IAutoMovieMaterial | null;
  readonly unstated: readonly ("color" | "roughness")[];
} | null {
  if (sectors.length === 0) {
    issues.tell(
      "model.web",
      "range",
      [...path, "parts"],
      `Cover "${coverName}" requires at least one sector leaf.`,
      0,
    );
    return null;
  }
  const explicitMeridians: number | undefined = cover.meridians;
  if (
    explicitMeridians !== undefined &&
    (!Number.isSafeInteger(explicitMeridians) ||
      explicitMeridians < 1 ||
      explicitMeridians > 0xffff_ffff)
  ) {
    issues.tell(
      "model.web",
      "range",
      [...path, "meridians"],
      `Cover "${coverName}" meridians must be a positive 32-bit integer; received ${explicitMeridians}.`,
      explicitMeridians,
    );
    return null;
  }

  interface IMeridianLine {
    readonly sectorIndex: number;
    readonly link: string;
    readonly localPoints: readonly IAutoMovieVector3[];
    readonly worldPoints: readonly IAutoMovieVector3[];
  }
  const meridians: IMeridianLine[] = [];
  let cols: number | null = null;
  let valid: boolean = true;

  for (let sectorIndex: number = 0; sectorIndex < sectors.length; ++sectorIndex) {
    const sector = sectors[sectorIndex]!;
    const rawLines: readonly (readonly IAutoMovieVector3[])[] | null =
      sampleSectorMeridians(
        sector.shape,
        explicitMeridians,
        coverName,
        sector.label,
        path,
        issues,
      );
    if (!rawLines) {
      valid = false;
      continue;
    }
    const toLink = preparePoint({
      position: sector.frameInLink.translation,
      rotation: sector.frameInLink.rotation,
    });
    const linkFrame: IAutoMovieTransform =
      localLinkFrames.get(sector.link) ?? identity();
    const toWorld = preparePoint({
      position: linkFrame.translation,
      rotation: linkFrame.rotation,
    });
    const [mx, my, mz] = sector.mirror ?? [1, 1, 1];
    const s: number = sector.scale ?? 1;

    for (const rawLine of rawLines) {
      if (rawLine.length < 2) {
        issues.tell(
          "model.web",
          "range",
          [...path, "parts"],
          `Cover "${coverName}" sector "${sector.label}" requires at least two stations per meridian.`,
          rawLine.length,
        );
        valid = false;
        continue;
      }
      if (cols === null) cols = rawLine.length;
      else if (rawLine.length !== cols) {
        issues.tell(
          "model.web",
          "range",
          [...path, "parts"],
          `Cover "${coverName}" sector "${sector.label}" has ${rawLine.length} stations; expected ${cols} to match the first sector.`,
          rawLine.length,
        );
        valid = false;
        continue;
      }
      const localPoints: IAutoMovieVector3[] = [];
      const worldPoints: IAutoMovieVector3[] = [];
      for (const p of rawLine) {
        const transformed: IAutoMovieVector3 = {
          x: p.x * mx * s,
          y: p.y * my * s,
          z: p.z * mz * s,
        };
        const lp: IAutoMovieVector3 = toLink(transformed);
        localPoints.push(lp);
        worldPoints.push(toWorld(lp));
      }
      meridians.push({ sectorIndex, link: sector.link, localPoints, worldPoints });
    }
  }

  if (!valid || cols === null) return null;
  if (meridians.length < 2) {
    issues.tell(
      "model.web",
      "range",
      [...path, "parts"],
      `Cover "${coverName}" requires at least two meridians across its sectors; found ${meridians.length}.`,
      meridians.length,
    );
    return null;
  }

  // Order meridians monotonically around their shared pole axis with outward front normals.
  let axisSum: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  let centerSum: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  let pointCount: number = 0;
  for (const m of meridians) {
    axisSum = add(axisSum, subtract(m.worldPoints[cols - 1]!, m.worldPoints[0]!));
    for (const p of m.worldPoints) {
      centerSum = add(centerSum, p);
      ++pointCount;
    }
  }
  const axisLen: number = length(axisSum);
  const axis: IAutoMovieVector3 =
    axisLen > 0 ? scale(axisSum, 1 / axisLen) : { x: 0, y: 1, z: 0 };
  const center: IAutoMovieVector3 = scale(centerSum, 1 / pointCount);
  const refBasis = facing(center, axis);
  const e1: IAutoMovieVector3 = rotateVector(refBasis.rotation, { x: 1, y: 0, z: 0 });
  const e2: IAutoMovieVector3 = rotateVector(refBasis.rotation, { x: 0, y: 0, z: 1 });
  const twoPi: number = 2 * Math.PI;

  const keyed = meridians.map((line, originalIndex) => {
    let radial: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    for (const p of line.worldPoints) {
      const d: IAutoMovieVector3 = subtract(p, center);
      const perp: IAutoMovieVector3 = subtract(d, scale(axis, dot(d, axis)));
      radial = add(radial, perp);
    }
    const vx: number = dot(radial, e1);
    const vz: number = dot(radial, e2);
    // Ascending atan2(vx, vz) in [0, 2*pi) sweeps +Z -> +X -> -Z -> -X about +axis for outward front normals.
    const rawAngle: number = atan2Binary64(vx, vz);
    const angle: number = rawAngle < 0 ? rawAngle + twoPi : rawAngle;
    return { line, angle, originalIndex };
  });
  keyed.sort((a, b) => a.angle - b.angle || a.originalIndex - b.originalIndex);

  // Rotate the cyclic sequence so meridian 0 starts the first declared sector's run.
  let startOffset: number = 0;
  if (sectors.length > 1) {
    const n: number = keyed.length;
    for (let i: number = 0; i < n; ++i) {
      if (
        keyed[i]!.line.sectorIndex === 0 &&
        keyed[(i - 1 + n) % n]!.line.sectorIndex !== 0
      ) {
        startOffset = i;
        break;
      }
    }
  }
  const ordered =
    startOffset === 0
      ? keyed
      : [...keyed.slice(startOffset), ...keyed.slice(0, startOffset)];

  const anchors: IPartWebSpec.IAnchor[] = [];
  for (const { line } of ordered) {
    for (let c: number = 0; c < cols; ++c) {
      anchors.push({ link: line.link, localPoint: line.localPoints[c]! });
    }
  }

  const spec: IPartWebSpec = {
    name: coverName,
    partId,
    rows: ordered.length,
    cols,
    closed: true,
    smooth: cover.smooth === true,
    anchors,
    path,
  };
  const evaluator = preparePartWebMesh(spec);
  const mesh: IAutoMovieMesh = evaluator.evaluate(
    (link: string): IAutoMovieTransform => localLinkFrames.get(link) ?? identity(),
  );

  const look = partLook(
    {
      shape: { type: "box", width: 0.1, height: 0.1, depth: 0.001 },
      ...(cover.material !== undefined ? { material: cover.material } : {}),
      ...(cover.color !== undefined ? { color: cover.color } : {}),
      ...(cover.roughness !== undefined ? { roughness: cover.roughness } : {}),
      ...(cover.opacity !== undefined ? { opacity: cover.opacity } : {}),
    },
    issues,
    path,
  );

  return {
    spec,
    mesh,
    material: look.material,
    unstated: look.unstated,
  };
}

function sampleSectorMeridians(
  shape:
    | IAutoMovieModelShapeEllipsoid
    | IAutoMovieModelShapeDome
    | IAutoMovieModelShapeTube,
  explicitMeridians: number | undefined,
  coverName: string,
  sectorLabel: string,
  path: readonly (string | number)[],
  issues: ModelIssues,
): readonly (readonly IAutoMovieVector3[])[] | null {
  const around: number = shape.arc ? shape.arc.to - shape.arc.from : 360;
  const start: number = shape.arc?.from ?? 0;
  if (shape.arc && (around <= 0 || around > 360)) {
    issues.tell(
      "model.web",
      "range",
      [...path, "parts"],
      `Cover "${coverName}" sector "${sectorLabel}" has invalid arc span ${around} deg.`,
      around,
    );
    return null;
  }

  if (shape.type === "tube") {
    if (shape.stations.length < 2) {
      issues.tell(
        "model.web",
        "range",
        [...path, "parts"],
        `Cover "${coverName}" tube sector "${sectorLabel}" requires at least two stations.`,
        shape.stations.length,
      );
      return null;
    }
    const ordered = issues.attempt("model.web", [...path, "parts"], () =>
      expandTubeIntervals([...shape.stations].sort((a, b) => a.y - b.y)));
    if (!ordered) return null;
    const maxOuter = ordered.reduce((max, s) => Math.max(max, s.outer), 0);
    const count: number =
      explicitMeridians ??
      shape.segments ??
      roundSegments(maxOuter, around, { from: start, touch: shape.radii });
    const lines: IAutoMovieVector3[][] = [];
    for (let m: number = 0; m < count; ++m) {
      const rad: number = ((start + ((m + 0.5) * around) / count) * Math.PI) / 180;
      const dx: number = cosBinary64(rad);
      const dz: number = sinBinary64(rad);
      lines.push(
        ordered.map(
          (st): IAutoMovieVector3 => ({
            x: dx * Math.max(0, st.outer),
            y: st.y,
            z: dz * Math.max(0, st.outer),
          }),
        ),
      );
    }
    return lines;
  }

  const { x, y, z } = shape.radii;
  const maxR: number = Math.max(x, y, z);
  const { from, to } =
    shape.type === "dome" ? shape.latitude : { from: -90, to: 90 };
  const touch = shape.type === "dome" ? shape.touch : "vertex";
  const rows: number =
    shape.latitudes ??
    (shape.type === "dome"
      ? roundSegments(maxR, to - from, {
          from,
          within: DRAWN_DEVIATION / 2,
          touch,
        })
      : 2 *
        roundSegments(maxR, 90, {
          from: 0,
          within: DRAWN_DEVIATION / 2,
          touch: "vertex",
        }));
  const count: number =
    explicitMeridians ??
    shape.longitudes ??
    roundSegments(maxR, around, {
      from: start,
      within: DRAWN_DEVIATION / 2,
      touch,
    });
  if (
    Math.min(x, y, z) <= 0 ||
    from < -90 ||
    to > 90 ||
    from >= to ||
    !Number.isSafeInteger(rows) ||
    rows < (shape.type === "dome" ? 1 : 2) ||
    count < 1
  ) {
    issues.tell(
      "model.web",
      "range",
      [...path, "parts"],
      `Cover "${coverName}" sector "${sectorLabel}" has invalid radial dimensions or divisions.`,
      sectorLabel,
    );
    return null;
  }

  const latRadial: number[] = new Array<number>(rows + 1);
  const latHeight: number[] = new Array<number>(rows + 1);
  for (let j: number = 0; j <= rows; ++j) {
    const angle: number = from + ((to - from) * j) / rows;
    const radLat: number = (angle * Math.PI) / 180;
    latRadial[j] = Math.abs(angle) === 90 ? 0 : cosBinary64(radLat);
    latHeight[j] = y * sinBinary64(radLat);
  }

  const lines: IAutoMovieVector3[][] = [];
  for (let m: number = 0; m < count; ++m) {
    const rad: number = ((start + ((m + 0.5) * around) / count) * Math.PI) / 180;
    const dx: number = cosBinary64(rad) * x;
    const dz: number = sinBinary64(rad) * z;
    const pts: IAutoMovieVector3[] = new Array<IAutoMovieVector3>(rows + 1);
    for (let j: number = 0; j <= rows; ++j) {
      const radial: number = latRadial[j]!;
      pts[j] = {
        x: dx * radial,
        y: latHeight[j]!,
        z: dz * radial,
      };
    }
    lines.push(pts);
  }
  return lines;
}
