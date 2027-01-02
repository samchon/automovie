import type {
  IAutoMovieModelShapeDome,
  IAutoMovieModelShapeEllipsoid,
  IAutoMovieModelShapeRing,
  IAutoMovieModelShapeTorus,
  IAutoMovieModelShapeTube,
  IAutoMoviePlanarRegion,
  IAutoMovieQuaternion,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import { cosBinary64, sinBinary64 } from "../binary64/binary64Operations";
import { DRAWN_DEVIATION } from "../drawn-deviation/DRAWN_DEVIATION";
import { planarCross } from "../planar-intersection/planarCross";
import { combinePlanarRegions } from "../planar-region/combinePlanarRegions";
import { planarRingFailure } from "../planar-region/planarRingFailure";
import { triangulatePlanarParts } from "../planar-region/triangulatePlanarParts";
import { inverse, multiply, rotateVector } from "../rotation/quaternion";
import { subtract } from "../vectors/vector3";
import type { IHalfBall } from "./IHalfBall";
import type { IModelForm } from "./IModelForm";
import type { ITurnedSection } from "./ITurnedSection";
import { ballSection } from "./ballSection";
import { betweenForm } from "./betweenForm";
import { circleSection } from "./circleSection";
import { convexCell } from "./convexCell";
import { convexForm } from "./convexForm";
import { meridianPoints } from "./meridianPoints";
import { polygonSection } from "./polygonSection";
import { radialDirections } from "./radialDirections";
import { roundSegments } from "./roundSegments";
import { roundTube } from "./roundTube";
import { torusPlan } from "./torusPlan";
import { turnedMatter } from "./turnedMatter";

/**
 * The convex sectors of a round form. Each has both of its radial end planes, and a hole in
 * the middle stays open. A stretch without a volume is left out and told.
 *
 * Volume, centroid and moments are those of the round solid that is stated, not of the
 * facets that draw it. A shape that states how many facets it has is that polygon.
 *
 * @reference [OpenJSCAD](https://github.com/jscad/OpenJSCAD.org): the rings of an ellipsoid
 * @reference [Manifold](https://github.com/elalish/manifold): a profile turned in sectors
 */
export function radialForms(
  shape: IAutoMovieModelShapeDome | IAutoMovieModelShapeEllipsoid | IAutoMovieModelShapeRing |
    IAutoMovieModelShapeTube | IAutoMovieModelShapeTorus,
  tell: (field: string | readonly (string | number)[], reason: string, value?: number) => void,
  moments: boolean = true,
): IModelForm[] {
  const result: IModelForm[] = [];
  const plan = shape.type === "torus" ? torusPlan(shape) : undefined;
  const around: number = shape.arc ? shape.arc.to - shape.arc.from : 360;
  const start: number = shape.arc?.from ?? 0;
  if (
    shape.arc &&
    (around <= 0 || around > 360)
  )
    throw new RangeError("An arc must span more than 0 and at most 360 degrees");
  const ring = shape.type === "ring"
    ? shape.profile.every((item): item is IAutoMovieVector2 => "x" in item)
      ? shape.profile
      : meridianPoints(shape.profile, "implicit")
    : undefined;
  let segments: number = shape.type === "torus"
    ? plan!.count
    : shape.type === "tube"
      ? (shape.segments ?? roundSegments(Math.max(...shape.stations.map((
        { outer },
      ) => outer)), around, { from: start, touch: shape.radii }))
      : shape.type === "ring"
        ? (shape.segments ?? roundSegments(ring!.reduce((largest, point) => Math.max(largest, point.x), 0), around, { from: start, touch: shape.radii }))
        : (shape.longitudes ?? bands(around, start));
  if (shape.type === "tube" && segments < 3) {
    tell("segments", "A tube needs at least three sectors; drawn with three");
    segments = 3;
  }
  const directions: IAutoMovieVector2[] = radialDirections(
    segments,
    shape.arc,
    "radii" in shape && typeof shape.radii === "string" ? shape.radii : "vertex",
  );
  const full: boolean = directions.length === segments;
  // Facets that nobody stated only draw the round solid, so its matter is that of the round.
  const round: boolean = moments && (shape.type === "ellipsoid" || shape.type === "dome"
    ? shape.latitudes ?? shape.longitudes
    : shape.segments) === undefined;
  /** Half of the angle of one sector, radians. */
  const half: number = around / segments * (Math.PI / 360);
  switch (shape.type) {
    case "tube": {
      if (shape.stations.length < 2)
        throw new RangeError("A tube needs stations and three sectors");
      let wallClamped: boolean = false;
      const sanitized: IAutoMovieModelShapeTube.IStation[] = shape.stations.map(
        (station): IAutoMovieModelShapeTube.IStation => {
          const rawInner: number = station.inner ?? 0;
          if (rawInner < 0 || station.outer < rawInner) {
            wallClamped = true;
            const outer: number = Math.max(0, station.outer);
            const inner: number = Math.min(outer, Math.max(0, rawInner));
            return {
              ...station,
              outer,
              ...(station.inner === undefined ? {} : { inner }),
            };
          }
          return station;
        },
      );
      if (wallClamped)
        tell("stations", "Inner radius exceeds tube wall; clamped to the tube wall");
      let outOfOrder: boolean = false;
      for (let i: number = 1; i < sanitized.length; ++i) {
        const below: number = sanitized[i - 1]!.y;
        const { y } = sanitized[i]!;
        if (below < y) continue;
        outOfOrder = true;
        tell(
          ["stations", i, "y"],
          `Tube station heights must increase, but station ${i} at ${y} m does not lie above station ${i - 1} at ${below} m; stations are ordered by height`,
          y,
        );
      }
      const ordered: IAutoMovieModelShapeTube.IStation[] = outOfOrder
        ? [...sanitized].sort((a, b) => a.y - b.y)
        : sanitized;
      const stations = roundTube(ordered);
      let estimatedCells: number = 0;
      for (let i: number = 1; i < stations.length; ++i) {
        const a = stations[i - 1]!;
        const b = stations[i]!;
        if (a.y >= b.y) continue;
        estimatedCells +=
          full && !a.inner && !b.inner ? 1 : directions.length - (full ? 0 : 1);
        if (estimatedCells > MAX_RADIAL_CELLS)
          throw new RangeError("Tube resolution exceeds cell capacity");
      }
      for (let i: number = 1; i < stations.length; ++i) {
        const a = stations[i - 1]!;
        const b = stations[i]!;
        if (a.y >= b.y) continue;
        const before: number = result.length;
        if (full && !a.inner && !b.inner) {
          const cloud: IAutoMovieVector3[] = [];
          const rings: IAutoMovieVector3[][] = [];
          for (const p of [a, b]) {
            const ring: IAutoMovieVector3[] = [];
            if (!p.outer) {
              const apex: IAutoMovieVector3 = { x: 0, y: p.y, z: 0 };
              cloud.push(apex);
              for (let k: number = 0; k < directions.length; ++k)
                ring.push(apex);
            } else {
              for (const d of directions) {
                const corner: IAutoMovieVector3 = place(d, p.outer, p.y);
                cloud.push(corner);
                ring.push(corner);
              }
            }
            rings.push(ring);
          }
          keep(cloud, [
            { centre: { x: 0, y: a.y, z: 0 }, points: rings[0]! },
            { centre: { x: 0, y: b.y, z: 0 }, points: rings[1]! },
          ], round
            ? turnedMatter(
                polygonSection([
                  { x: 0, y: a.y }, { x: a.outer, y: a.y },
                  { x: b.outer, y: b.y }, { x: 0, y: b.y },
                ]),
                { middle: { x: 1, y: 0 }, half: Math.PI },
              )
            : undefined);
        } else sectors([
          { x: a.inner ?? 0, y: a.y }, { x: a.outer, y: a.y },
          { x: b.outer, y: b.y }, { x: b.inner ?? 0, y: b.y },
        ]);
        if (result.length === before)
          tell("stations", `The tube has no volume between ${a.y} m and ${b.y} m`);
      }
      break;
    }
    case "ring": {
      const profile = ring!;
      let profiles: readonly (readonly IAutoMovieVector2[])[] = [profile];
      const crossesAxis: boolean = profile.some(
        (p: IAutoMovieVector2): boolean => p.x < 0,
      );
      if (crossesAxis) {
        tell(
          "profile",
          "A ring profile extends past its axis (x < 0); only the side at x >= 0 is revolved",
        );
        let maxX = 1;
        let minY = Infinity;
        let maxY = -Infinity;
        for (const { x, y } of profile) {
          maxX = Math.max(maxX, x + 1);
          minY = Math.min(minY, y - 1);
          maxY = Math.max(maxY, y + 1);
        }
        const halfPlane: IAutoMoviePlanarRegion = {
          outer: [
            { x: 0, y: minY },
            { x: maxX, y: minY },
            { x: maxX, y: maxY },
            { x: 0, y: maxY },
          ],
        };
        const clipped = combinePlanarRegions(
          [{ outer: profile }],
          [halfPlane],
          "intersection",
        );
        if (!clipped.value?.length)
          throw new RangeError("A ring needs a nonnegative radial profile with area");
        profiles = clipped.value.map(({ outer }) => outer);
      }
      const single: readonly IAutoMovieVector2[] | undefined =
        profiles.length === 1 && !crossesAxis ? profiles[0] : undefined;
      if (
        single !== undefined &&
        planarRingFailure(single, "ring") === null &&
        isConvexRing(single)
      ) {
        sectors(single);
      } else {
        let toldCrossing: boolean = false;
        let builtAny: boolean = false;
        for (const ring of profiles) {
          const region = triangulatePlanarParts(ring, [], "ring");
          if (!region.success && !toldCrossing) {
            if (!region.value.length && profiles.length === 1)
              throw new RangeError(region.errors[0]!.reason);
            toldCrossing = true;
            tell("profile", region.errors[0]!.reason);
          }
          for (const { points, triangles } of region.value) {
            builtAny = true;
            for (let i: number = 0; i < triangles.length; i += 3)
              sectors([points[triangles[i]!]!, points[triangles[i + 1]!]!, points[triangles[i + 2]!]!]);
          }
        }
        if (!builtAny)
          throw new RangeError("A ring needs a radial profile that encloses an area");
      }
      if (!result.length) tell("profile", "The ring has no volume");
      break;
    }
    case "torus": {
      if (shape.winds?.after?.length)
        throw new RangeError("Resolve remaining rope length before winding the coil");
      if (shape.winds && plan!.length > shape.winds.length)
        tell("winds", "The coil turns use more rope than stated; wound as declared");
      const turns: number = plan!.turns;
      const profile: IAutoMovieVector2[] | undefined = shape.sides === undefined
        ? undefined
        : radialDirections(shape.sides);
      for (let turn: number = 0; turn < turns; ++turn) {
        const y: number = turn * 2 * shape.tube;
        const baseTorusMatter: ReturnType<typeof turnedMatter> | undefined =
          !profile && round
            ? turnedMatter(circleSection(shape.radius, shape.tube, y), {
                middle: { x: 1, y: 0 },
                half,
              })
            : undefined;
        if (!profile) for (let i: number = 0; i < segments; ++i) {
          const a: IAutoMovieVector3 = place(directions[i]!, shape.radius, y);
          const b: IAutoMovieVector3 = place(
            directions[(i + 1) % directions.length]!,
            shape.radius,
            y,
          );
          const bar: IModelForm = betweenForm(a, b, shape.tube, shape.round, undefined, moments);
          if (!round) {
            result.push(bar);
            continue;
          }
          // Round ends fill the corners inside the hoop, and stand out only where it is open.
          const ends: readonly IHalfBall[] = shape.round && !full
            ? [
                ...(i === 0 ? [halfBall(directions[0]!, -1)] : []),
                ...(i === segments - 1 ? [halfBall(directions[segments]!, 1)] : []),
              ]
            : [];
          const matter =
            ends.length > 0
              ? turnedMatter(circleSection(shape.radius, shape.tube, y), {
                  middle: middle(i),
                  half,
                  ends,
                })
              : rotateTurnedMatter(baseTorusMatter!, middle(i));
          const back: IAutoMovieQuaternion = inverse(bar.frame.rotation);
          result.push({
            ...bar,
            ...matter,
            centroid: rotateVector(back, subtract(matter.centroid, bar.frame.translation)),
            inertiaRotation: multiply(back, matter.inertiaRotation),
          });
        }
        if (profile) sectors(profile.map((
          p: IAutoMovieVector2,
        ): IAutoMovieVector2 => ({
          x: shape.radius + p.x * shape.tube, y: y + p.y * shape.tube,
        })));
      }
      break;
    }
    case "ellipsoid":
    case "dome": {
      const { x, y, z } = shape.radii;
      const { from, to } = shape.type === "dome"
        ? shape.latitude
        : { from: -90, to: 90 };
      const rows: number = shape.latitudes ??
        (shape.type === "dome" ? bands(to - from, from) : 2 * bands(90, 0));
      if (Math.min(x, y, z) <= 0 || from < -90 || to > 90 || from >= to ||
        !Number.isSafeInteger(rows) || rows < (shape.type === "dome" ? 1 : 2) ||
        (rows + 1) * directions.length * 3 > 0xffffffff)
        throw new RangeError("Invalid ellipsoid dimensions or latitudes");
      const rowsOfPoints: IAutoMovieVector3[][] = [];
      for (let j: number = 0; j <= rows; ++j) {
        const angle: number = from + (to - from) * (j / rows);
        const radial: number = Math.abs(angle) === 90
          ? 0
          : cosBinary64(angle * Math.PI / 180);
        const height: number = y * sinBinary64(angle * Math.PI / 180);
        rowsOfPoints.push(
          directions.map(
            (p: IAutoMovieVector2): IAutoMovieVector3 => ({
              x: p.x * x * radial,
              y: height,
              z: p.y * z * radial,
            }),
          ),
        );
      }
      if (shape.type === "ellipsoid") {
        const ball: ITurnedSection = ballSection({ from, to }, 0, 1);
        if (!shape.arc || full || shape.arc.to - shape.arc.from <= 180) {
          const angle: number = (start + around / 2) * (Math.PI / 180);
          return [{
            // Each pole is one point, whichever direction it is written in.
            ...convexForm(rowsOfPoints.flatMap((
              row: IAutoMovieVector3[], j: number,
            ): IAutoMovieVector3[] => j % rows ? row : [row[0]!]), moments),
            ...(round && turnedMatter(ball, {
              middle: { x: cosBinary64(angle), y: sinBinary64(angle) },
              half: around * (Math.PI / 360),
              stretch: shape.radii,
            })),
          }];
        }
        const axisPoints: IAutoMovieVector3[] = rowsOfPoints.map(
          (row: readonly IAutoMovieVector3[]): IAutoMovieVector3 => ({
            x: 0,
            y: row[0]!.y,
            z: 0,
          }),
        );
        const congruentEllipsoid: boolean = x === z;
        const baseEllipsoidMatter: ReturnType<typeof turnedMatter> | undefined =
          round && congruentEllipsoid
            ? turnedMatter(ball, {
                middle: { x: 1, y: 0 },
                half,
                stretch: shape.radii,
              })
            : undefined;
        for (let i: number = 0; i < directions.length - 1; ++i) {
          const wedge: IAutoMovieVector3[] = [...axisPoints];
          for (const row of rowsOfPoints) wedge.push(row[i]!, row[i + 1]!);
          keep(
            wedge,
            undefined,
            round
              ? baseEllipsoidMatter !== undefined
                ? rotateTurnedMatter(baseEllipsoidMatter, middle(i))
                : turnedMatter(ball, { middle: middle(i), half, stretch: shape.radii })
              : undefined,
          );
        }
        return result;
      }
      const apothem: number = cosBinary64((to - from) * Math.PI / (360 * rows)) *
        cosBinary64(half);
      const outer: number = shape.touch === "face" ? 1 / apothem : 1;
      let inner: number = outer - shape.wall / (Math.min(x, y, z) * apothem);
      if (inner >= outer)
        throw new RangeError("Dome wall exceeds the inner clearance");
      if (inner <= 0) {
        tell("wall", "Dome wall exceeds the inner clearance; drawn solid");
        inner = 0;
      }
      const congruentDome: boolean = x === z;
      for (let j: number = 0; j < rows; ++j) {
        const band: ITurnedSection | undefined = round
          ? ballSection(
              { from: from + (to - from) * (j / rows), to: from + (to - from) * ((j + 1) / rows) },
              Math.max(0, 1 - shape.wall / Math.min(x, y, z)),
              1,
            )
          : undefined;
        const baseBandMatter: ReturnType<typeof turnedMatter> | undefined =
          band && congruentDome
            ? turnedMatter(band, {
                middle: { x: 1, y: 0 },
                half,
                stretch: shape.radii,
              })
            : undefined;
        for (let i: number = 0; i < segments; ++i) {
          const next: number = (i + 1) % directions.length;
          const corners: IAutoMovieVector3[] = [];
          for (const line of [rowsOfPoints[j]!, rowsOfPoints[j + 1]!])
            for (const k of [i, next])
              for (const r of [outer, inner]) {
                const p: IAutoMovieVector3 = line[k]!;
                corners.push({ x: p.x * r, y: p.y * r, z: p.z * r });
              }
          const meridian = (k: number): IAutoMovieVector3[] => {
            const low: IAutoMovieVector3 = rowsOfPoints[j]![k]!;
            const high: IAutoMovieVector3 = rowsOfPoints[j + 1]![k]!;
            return [
              { x: low.x * inner, y: low.y * inner, z: low.z * inner },
              { x: low.x * outer, y: low.y * outer, z: low.z * outer },
              { x: high.x * outer, y: high.y * outer, z: high.z * outer },
              { x: high.x * inner, y: high.y * inner, z: high.z * inner },
            ];
          };
          const before: IAutoMovieVector3[] = meridian(i);
          const after: IAutoMovieVector3[] = meridian(next);
          keep(
            corners,
            [
              { centre: meanPoint(before), points: before },
              { centre: meanPoint(after), points: after },
            ],
            band
              ? baseBandMatter !== undefined
                ? rotateTurnedMatter(baseBandMatter, middle(i))
                : turnedMatter(band, { middle: middle(i), half, stretch: shape.radii })
              : undefined,
          );
        }
      }
      if (!result.length) tell("wall", "The dome has no volume");
      break;
    }
  }
  return result;

  function isConvexRing(profile: readonly IAutoMovieVector2[]): boolean {
    let sign: number = 0;
    const n: number = profile.length;
    for (let i: number = 0; i < n; ++i) {
      const corner: number = Math.sign(
        planarCross(profile[i]!, profile[(i + 1) % n]!, profile[(i + 2) % n]!),
      );
      if (corner * sign < 0) return false;
      if (corner) sign = corner;
    }
    return true;
  }

  /** A facet leaves a surface curved both ways by the sum of its two errors. */
  function bands(degrees: number, least: number): number {
    const { x, y, z } = (shape as IAutoMovieModelShapeEllipsoid | IAutoMovieModelShapeDome).radii;
    return roundSegments(Math.max(x, y, z), degrees, {
      from: least,
      within: DRAWN_DEVIATION / 2,
      touch: shape.type === "dome" ? shape.touch : "vertex",
    });
  }

  /** The unit direction of the middle of a sector. */
  function middle(sector: number): IAutoMovieVector2 {
    const a: IAutoMovieVector2 = directions[sector]!;
    const b: IAutoMovieVector2 = directions[(sector + 1) % directions.length]!;
    return unitOf({ x: a.x + b.x, y: a.y + b.y });
  }

  /** The round end of an open hoop, which points along its circle or against it. */
  function halfBall(direction: IAutoMovieVector2, sense: 1 | -1): IHalfBall {
    const { radius, tube } = shape as IAutoMovieModelShapeTorus;
    const { x, y }: IAutoMovieVector2 = unitOf(direction);
    return {
      at: { x: radius * x, y: 0, z: radius * y },
      toward: { x: -sense * y, y: 0, z: sense * x },
      radius: tube,
    };
  }

  function unitOf({ x, y }: IAutoMovieVector2): IAutoMovieVector2 {
    const size: number = Math.sqrt(x * x + y * y);
    return { x: x / size, y: y / size };
  }

  function sectors(profile: readonly IAutoMovieVector2[]): void {
    const section: ITurnedSection | undefined = round
      ? polygonSection(profile)
      : undefined;
    const baseMatter: ReturnType<typeof turnedMatter> | undefined = section
      ? turnedMatter(section, { middle: { x: 1, y: 0 }, half })
      : undefined;
    const coords: readonly { readonly x: number; readonly y: number; readonly nonzero: boolean }[] =
      profile.map((p: IAutoMovieVector2) => {
        const px: number = p.x;
        return { x: px, y: p.y, nonzero: px !== 0 };
      });
    // Place each unique meridian once and share it between neighbouring sectors.
    const meridians: readonly (readonly IAutoMovieVector3[])[] = directions.map(
      (d: IAutoMovieVector2): IAutoMovieVector3[] =>
        coords.map((p): IAutoMovieVector3 => place(d, p.x, p.y)),
    );
    const centres: readonly IAutoMovieVector3[] = meridians.map(meanPoint);
    for (let i: number = 0; i < directions.length - (full ? 0 : 1); ++i) {
      const next: number = (i + 1) % directions.length;
      const before: readonly IAutoMovieVector3[] = meridians[i]!;
      const after: readonly IAutoMovieVector3[] = meridians[next]!;
      const points: IAutoMovieVector3[] = [];
      for (let k: number = 0; k < coords.length; ++k) {
        points.push(before[k]!);
        if (coords[k]!.nonzero) points.push(after[k]!);
      }
      keep(
        points,
        [
          { centre: centres[i]!, points: before },
          { centre: centres[next]!, points: after },
        ],
        baseMatter && rotateTurnedMatter(baseMatter, middle(i)),
      );
    }
  }

  /** Unit quaternion rotating `+X` to `(direction.x, 0, direction.y)` about `+Y`. */
  function rotateAboutY(direction: IAutoMovieVector2): IAutoMovieQuaternion {
    const { x: c, y: s } = direction;
    if (c >= 0) {
      const w: number = Math.sqrt((1 + c) / 2);
      return { x: 0, y: -s / (2 * w), z: 0, w };
    }
    const mag: number = Math.sqrt((1 - c) / 2);
    const qy: number = s >= 0 ? -mag : mag;
    return { x: 0, y: qy, z: 0, w: -s / (2 * qy) };
  }

  /** Rotate a canonical `+X` sector's centroid and principal frame about `+Y`. */
  function rotateTurnedMatter(
    base: ReturnType<typeof turnedMatter>,
    direction: IAutoMovieVector2,
  ): ReturnType<typeof turnedMatter> {
    const q: IAutoMovieQuaternion = rotateAboutY(direction);
    return {
      volume: base.volume,
      centroid: rotateVector(q, base.centroid),
      unit: base.unit,
      inertiaRotation: multiply(q, base.inertiaRotation),
    };
  }

  /** @param matter What a drawn cell stands for, where that is round. */
  function keep(
    points: readonly IAutoMovieVector3[],
    sections?: IModelForm.Ends,
    matter?: ReturnType<typeof turnedMatter>,
  ): void {
    const cell: IModelForm | null = convexCell(points, moments);
    if (cell !== null) result.push({ ...cell, ...(sections && { sections }), ...matter });
  }

  function meanPoint(points: readonly IAutoMovieVector3[]): IAutoMovieVector3 {
    const p: IAutoMovieVector3 = points[0]!;
    let dx: number = 0;
    let dy: number = 0;
    let dz: number = 0;
    for (let i: number = 1; i < points.length; ++i) {
      const q: IAutoMovieVector3 = points[i]!;
      dx += q.x - p.x;
      dy += q.y - p.y;
      dz += q.z - p.z;
    }
    const share: number = 1 / points.length;
    return { x: p.x + dx * share, y: p.y + dy * share, z: p.z + dz * share };
  }

  function place(
    d: IAutoMovieVector2,
    radius: number,
    y: number,
  ): IAutoMovieVector3 {
    return { x: d.x * radius, y, z: d.y * radius };
  }
}

/** Upper bound on materialized radial cells before allocation. */
const MAX_RADIAL_CELLS: number = 1_000_000;
