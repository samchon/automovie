import type {
  IAutoMovieGeometryError,
  IAutoMovieMesh,
  IAutoMovieMeshSweep,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { DRAWN_DEVIATION } from "../drawn-deviation/DRAWN_DEVIATION";
import { missGeometry } from "../geometry-result/missGeometry";
import { refuseGeometry } from "../geometry-result/refuseGeometry";
import { measurePlanarArea } from "../planar-area/measurePlanarArea";
import { canonicalRegion } from "../planar-region/canonicalRegion";
import { trianglesOf } from "../planar-region/trianglesOf";
import type { ISweepMeshCap } from "./ISweepMeshCap";
import type { ISweepMeshRing } from "./ISweepMeshRing";
import type { ISweepRow } from "./ISweepRow";
import { closesSweep } from "./closesSweep";
import { divideSweepRows } from "./divideSweepRows";
import { emitSweepMesh } from "./emitSweepMesh";
import { findSweepFold } from "./findSweepFold";
import { findSweepReversal } from "./findSweepReversal";
import { prepareSweep } from "./prepareSweep";
import { skinSweep } from "./skinSweep";

/**
 * Triangulate a sweep with normals and texture coordinates in metres.
 *
 * The columns and the rows each take half of the deviation, because what they miss adds up.
 */
export function meshSweep(
  props: IAutoMovieMeshSweep.IProps,
): IAutoMovieResult<IAutoMovieMesh, IAutoMovieGeometryError, IAutoMovieMesh | null> {
  const deviation: number = (props.deviation ?? DRAWN_DEVIATION) / 2;
  const prepared = prepareSweep({ ...props, deviation });
  if (!prepared.success) return prepared;
  const sweep = prepared.value;
  const divided: readonly ISweepRow[] | null = props.rows
    ? null
    : divideSweepRows(sweep, deviation);
  const rows: readonly number[] = props.rows ?? divided!.map(({ at }) => at);
  if (rows.length < 2 || rows[0] !== 0 || rows.at(-1) !== 1)
    return refuseGeometry("mesh", "sweep mesh rows must run from 0 to 1 with at least two rings", { path: "$input.rows", value: rows });
  const rings: ISweepMeshRing[] = [];
  let prevLoops: readonly (readonly { readonly x: number; readonly y: number }[])[] | null = null;
  let prevPlan: ISweepMeshRing["plan"] | null = null;
  let prevWinding: ISweepMeshRing["winding"] | null = null;
  for (const [r, at] of rows.entries()) {
    const path: string = `$input.rows[${r}]`;
    if (r > 0 && at <= rows[r - 1]!)
      return refuseGeometry("mesh", `sweep mesh row ${r} must follow row ${r - 1}`, { path, value: at });
    const { frame, loops, lift } = divided ? divided[r]!.place : sweep.place(at);
    let plan: ISweepMeshRing["plan"];
    let winding: ISweepMeshRing["winding"];
    if (prevLoops !== null && prevPlan !== null && prevWinding !== null && sameSweepLoops(loops, prevLoops)) {
      plan = prevPlan;
      winding = prevWinding;
    } else {
      const region = canonicalRegion(
        loops[0]!,
        loops.slice(1),
        `sweep mesh ring ${r}`,
      );
      if (!region.success)
        return { ...region, errors: region.errors.map((
        error,
      ) => ({ ...error, path })) };
      const measured: number[] = loops.map((loop) =>
        Math.sign(measurePlanarArea(loop)),
      );
      const turned: number = measured.findIndex(
        (sign, l) => r > 0 && sign !== rings[0]!.winding[l],
      );
      if (turned >= 0)
        return refuseGeometry("mesh", `sweep mesh ring ${r} loop ${turned} winds the other way from ring 0`, { path, value: at });
      plan = region.value;
      winding = measured;
      prevLoops = loops;
      prevPlan = plan;
      prevWinding = winding;
    }
    const drawn: readonly IAutoMovieVector3[] | null = divided ? divided[r]!.loops.flat() : null;
    rings.push({
      frame,
      along: at * sweep.length,
      winding,
      plan,
      points: drawn
        ? plan.sourceIndices.map((source) => drawn[source]!)
        : plan.points.map(lift),
    });
  }
  const closed: boolean = closesSweep(rings);
  if (closed) rings.at(-1)!.points = rings[0]!.points;
  const ends: ISweepMeshCap[] = (props.caps ?? true) && !closed
    ? ([[-1, rings[0]!], [1, rings.at(-1)!]] as const).map(([outward, ring]) =>
        ({ outward, ring, triangles: trianglesOf(ring.plan.points, ring.plan.rings) }))
    : [];
  const mesh: IAutoMovieMesh = emitSweepMesh(
    rings,
    props.shading ?? "flat",
    ends,
    closed,
  );
  if (props.joints) {
    // The walls hold the way along the spine in their texture, and each end is one ring.
    const wall: number = mesh.positions.length / 3 -
      ends.reduce((
      sum,
      { ring },
    ) => sum + ring.points.length, 0);
    mesh.skin = skinSweep(props.joints, [
      ...Array.from({ length: wall }, (_, i) => mesh.uvs![2 * i + 1]! / sweep.length),
      ...ends.flatMap(({ outward, ring }) => ring.points.map(() => outward === 1 ? 1 : 0)),
    ]);
  }
  const errors: IAutoMovieGeometryError[] = [];
  // A carried section without a turn faces along the spine by its law.
  const fixed: boolean = props.sweep.orientation === "fixed";
  const reversal: number | null =
    fixed || props.sweep.stations.some(({ rotation }) => rotation !== undefined)
      ? findSweepReversal(rings)
      : null;
  if (reversal !== null) {
    const at: number = rows[reversal]!;
    errors.push(
      missGeometry(
        "surface",
        `the spine runs along its section plane or back through it from ${at}, so the walls there have no room between them or face inwards`,
        {
          path: fixed ? "$input.sweep.orientation" : "$input.sweep.stations",
          value: at,
          expected: "Section planes whose normal, X cross Y, points along the spine",
          fix: `Turn the section from ${at} on towards the spine by a station rotation, or let the axes follow the spine.`,
        },
      ),
    );
  }
  const fold = findSweepFold(rings);
  if (fold !== null) {
    const at: number = rows[fold.ring]!;
    errors.push(
      missGeometry(
        "surface",
        `the spine bends more tightly than its section at ${at}, where ${fold.fits} of its size fits`,
        {
          path: "$input.sweep.spine",
          value: at,
          expected: "A bend wider than the section on its inner side",
          fix: `Widen the bend at ${at} of the spine, or make the section there at most ${fold.fits} of its size.`,
        },
      ),
    );
  }
  return errors.length === 0
    ? { ...prepared, value: mesh }
    : {
        ...(prepared.warnings && { warnings: prepared.warnings }),
        success: false,
        value: mesh,
        errors,
      };
}

function sameSweepLoops(
  a: readonly (readonly { readonly x: number; readonly y: number }[])[],
  b: readonly (readonly { readonly x: number; readonly y: number }[])[],
): boolean {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  for (let l: number = 0; l < a.length; ++l) {
    const la = a[l]!;
    const lb = b[l]!;
    if (la === lb) continue;
    if (la.length !== lb.length) return false;
    for (let k: number = 0; k < la.length; ++k) {
      const pa = la[k]!;
      const pb = lb[k]!;
      if (pa.x !== pb.x || pa.y !== pb.y) return false;
    }
  }
  return true;
}
