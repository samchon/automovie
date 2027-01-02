import {
  AutoMovieGeometryPhysicalHull,
  AutoMovieGeometryPhysicalHullFaces,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMoviePhysicalHullFaces,
  IAutoMoviePhysicalShape,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPhalanxCapsule } from "../canonical-body/canonical-solids/humanPhalanxCapsule";
import { HUMAN_JOINT_TABLE } from "./HUMAN_JOINT_TABLE";
import { HUMAN_PHALANGES } from "./HUMAN_PHALANGES";
import type { IHumanRings } from "./IHumanRings";
import { humanFinding } from "./humanFinding";
import type { humanSegmentLayout } from "./humanSegmentLayout";

// Each band is the same convex section pair as the polygon drawing. End
// poles close the volume. Store vertices in the carrier frame so shape
// requests need neither a mass observation nor a centroid calculation.
export function humanSegmentGeometry(
  input: IGeometry,
): IAutoMovieResult<readonly ISolid[], Finding, null> {
  const { layout, joints, bones, modules } = input;
  const bindings: Map<string, IGeometry["joints"][number]> = new Map(
    joints.map((joint) => [joint.bone, joint]),
  );
  const radii: Map<string, number> = new Map();
  for (const { bone, radius } of bones)
    if (HUMAN_PHALANGES.has(bone)) radii.set(bone, radius);
  const ends: Map<string, Point> = new Map();
  for (const { parent, origin } of layout)
    if (parent && HUMAN_PHALANGES.has(parent)) ends.set(parent, origin);
  const carriers = new Map(layout.map((row) => [row.bone, row]));
  const shapes = new Map<string, IAutoMoviePhysicalShape[]>();
  const builtBands = new Map<string, IBuiltBand[]>();
  const factory = AutoMovieGeometryPhysicalHull.createShapeFactory();
  const errors: Finding[] = [];
  const solids: ISolid[] = [];
  for (const module of modules) {
    const joint: IGeometry["joints"][number] | undefined = bindings.get(
      module.bone,
    );
    const carrier: Layout[number] | undefined = joint &&
      carriers.get(joint.carrier);
    if (!carrier || !joint) {
      errors.push(
        humanFinding(
          "human.segmentGeometry",
          "reference",
          ["observations"],
          "a registered physical carrier",
          `Unbound module ${module.bone}.`,
        ),
      );
      continue;
    }
    const { bone } = carrier;
    const pieces = shapes.get(bone) ?? [];
    shapes.set(bone, pieces);
    if (HUMAN_PHALANGES.has(bone)) {
      const radius: number | undefined = radii.get(bone);
      const { tip } = joint;
      const end: Point | undefined = tip
        ? { x: tip[0], y: tip[1], z: tip[2] }
        : ends.get(bone);
      if (!end || radius === undefined || pieces.length || bone !== module.bone) {
        errors.push(
          humanFinding(
            "human.segmentGeometry",
            "unsupported",
            ["observations"],
            "one measured phalanx per carrier",
            `Incomplete or duplicate phalanx on ${bone}.`,
          ),
        );
        continue;
      }
      try {
        pieces.push(
          humanPhalanxCapsule(carrier.origin, end, radius, tip !== null),
        );
      } catch (error) {
        errors.push(
          humanFinding(
            "human.segmentGeometry",
            "range",
            ["observations"],
            `a measured capsule for ${bone}`,
            error instanceof Error ? error.message : "Invalid phalanx.",
          ),
        );
      }
      continue;
    }
    const local = (p: Point): Point => AutoMovieGeometryVector3.subtract(p, carrier.origin);
    const layers: Point[][] = module.rings.map((ring) =>
      ring.points.map(local),
    );
    if (module.basePole !== undefined) layers.unshift([local(module.basePole)]);
    if (module.pole !== null) layers.push([local(module.pole)]);
    if (layers.length < 2) {
      errors.push(
        humanFinding(
          "human.segmentGeometry",
          "unsupported",
          ["observations"],
          "a closed band between adjacent sections",
          `No collision band on ${module.bone}.`,
        ),
      );
      continue;
    }
    const mirrorBone: string | null = HUMAN_JOINT_TABLE.get(module.bone)?.mirror ?? null;
    const twinBands: readonly IBuiltBand[] | undefined =
      mirrorBone !== null && mirrorBone !== module.bone ? builtBands.get(mirrorBone) : undefined;
    const ownBands: IBuiltBand[] | undefined =
      mirrorBone !== null && mirrorBone !== module.bone && twinBands === undefined ? [] : undefined;
    for (let i: number = 1; i < layers.length; ++i) {
      const id: string = `${module.bone}.${i - 1}`;
      try {
        const points: Point[] = [...layers[i - 1]!, ...layers[i]!];
        const twin: IBuiltBand | undefined = twinBands?.[i - 1];
        const mirrorMap: ReadonlyMap<Point, Point> | null =
          twin !== undefined
            ? matchXMirrorPoints(twin.points, points, twin.hull.tolerance)
            : null;
        const hull: IAutoMoviePhysicalHullFaces.IHull =
          twin !== undefined && mirrorMap !== null
            ? mirrorPhysicalHullFaces(twin.hull, mirrorMap)
            : AutoMovieGeometryPhysicalHullFaces.build(points, false);
        if (
          !hull.faces.length ||
          !(hull.depth > 0 &&
          hull.buried <= hull.tolerance)
        )
          throw new Error("Collapsed band or buried section vertex.");
        pieces.push(
          factory.shape(id, "skin", { x: 0, y: 0, z: 0 }, points, hull),
        );
        ownBands?.push({ points, hull });
      } catch (error) {
        errors.push(
          humanFinding(
            "human.segmentGeometry",
            "unsupported",
            ["observations"],
            `a closed convex band for ${id}`,
            error instanceof Error
              ? error.message
              : "Invalid collision geometry.",
          ),
        );
      }
    }
    if (ownBands !== undefined && ownBands.length === layers.length - 1)
      builtBands.set(module.bone, ownBands);
  }
  for (const carrier of layout) {
    const pieces = shapes.get(carrier.bone);
    if (pieces?.length) solids.push({ carrier, shapes: pieces });
    else if (!pieces)
      errors.push(humanFinding("human.segmentGeometry", "unsupported", ["observations"],
        `registered solids for ${carrier.bone}`, `No collision geometry on ${carrier.bone}.`));
  }
  return errors.length
    ? { success: false, value: null, errors }
    : { success: true, value: solids };
}
type Point = IAutoMovieVector3;
type Layout = ReturnType<typeof humanSegmentLayout>;

type Finding = IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>;

interface IBuiltBand {
  readonly points: readonly Point[];
  readonly hull: IAutoMoviePhysicalHullFaces.IHull;
}

interface IGeometry {
  readonly layout: Layout;
  readonly joints: IAutoMovieModelProducts.IHumanoid["joints"];
  readonly bones: IAutoMovieModelProducts["polygonBind"];
  readonly modules: IHumanRings["modules"];
}

interface ISolid {
  readonly carrier: Layout[number];
  readonly shapes: IAutoMoviePhysicalShape[];
}

function mirrorPoint(p: Point): Point {
  return { x: p.x === 0 ? 0 : -p.x, y: p.y, z: p.z };
}

/**
 * Match two point sets as sagittal reflections `x -> -x` within floating-point
 * rounding (`<= 64 * EPSILON * max(1, scale)` and strictly below `hullTolerance / 100`),
 * returning the bijection from `a` to the exact point object references in `b`.
 */
function matchXMirrorPoints(
  a: readonly Point[],
  b: readonly Point[],
  hullTolerance: number,
): ReadonlyMap<Point, Point> | null {
  const n: number = a.length;
  if (n !== b.length || n === 0) return null;
  let scale: number = 0;
  for (let i: number = 0; i < n; ++i) {
    const p: Point = a[i]!;
    scale = Math.max(scale, Math.abs(p.x), Math.abs(p.y), Math.abs(p.z));
  }
  const eps: number = Math.min(hullTolerance * 1e-2, 64 * Number.EPSILON * Math.max(1, scale));
  if (!(eps >= 0)) return null;
  const matched: Uint8Array = new Uint8Array(n);
  const mapping: Map<Point, Point> = new Map();
  for (let i: number = 0; i < n; ++i) {
    const pa: Point = a[i]!;
    const mx: number = -pa.x;
    const py: number = pa.y;
    const pz: number = pa.z;
    // Try direct index first, then scan the small band (typically 9–16 points).
    if (
      matched[i] === 0 &&
      Math.abs(mx - b[i]!.x) <= eps &&
      Math.abs(py - b[i]!.y) <= eps &&
      Math.abs(pz - b[i]!.z) <= eps
    ) {
      matched[i] = 1;
      mapping.set(pa, b[i]!);
      continue;
    }
    let found: number = -1;
    for (let j: number = 0; j < n; ++j) {
      if (matched[j] !== 0) continue;
      const pb: Point = b[j]!;
      if (
        Math.abs(mx - pb.x) <= eps &&
        Math.abs(py - pb.y) <= eps &&
        Math.abs(pz - pb.z) <= eps
      ) {
        found = j;
        break;
      }
    }
    if (found < 0) return null;
    matched[found] = 1;
    mapping.set(pa, b[found]!);
  }
  return mapping;
}

/**
 * Exact sagittal reflection of a convex hull, preserving outward CCW loop winding,
 * face order, and exact point object references from the mirrored band.
 */
function mirrorPhysicalHullFaces(
  hull: IAutoMoviePhysicalHullFaces.IHull,
  mapping: ReadonlyMap<Point, Point>,
): IAutoMoviePhysicalHullFaces.IHull {
  const mapPoint = (p: Point): Point => mapping.get(p) ?? mirrorPoint(p);
  return {
    faces: hull.faces.map(({ normal, offset, loop }) => ({
      normal: mirrorPoint(normal),
      offset,
      loop: loop.map(mapPoint).reverse(),
    })),
    vertices: hull.vertices.map(mapPoint),
    centre: mirrorPoint(hull.centre),
    radius: hull.radius,
    depth: hull.depth,
    buried: hull.buried,
    tolerance: hull.tolerance,
  };
}
