import type {
  AutoMovieVector2Tuple,
  IAutoMovieMesh,
  IAutoMovieModelDrawingFinish,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import { CREATE_CONSTRUCTION_PROFILE_GRID_CELLS } from "../construction-profile/CREATE_CONSTRUCTION_PROFILE_GRID_CELLS";
import { creaseMesh } from "../mesh-building/creaseMesh";
import { weldDistance } from "../mesh-topology/weldDistance";
import { modelDrawingMesh } from "../model-form/modelDrawingMesh";
import { measurePlanarArea } from "../planar-area/measurePlanarArea";
import { triangulatePlanarGraph } from "../planar-triangulation/triangulatePlanarGraph";
import type { ISectionLoop } from "./ISectionLoop";
import { SECTION_AXES } from "./SECTION_AXES";

/**
 * The closed surface of a body from its loops: walls from row to row, and flat ends between
 * them. A hollow that begins or ends within the body has a floor or a ceiling there.
 */
export function loopsMesh(
  axis: IAutoMovieModelDrawingFinish.Axis,
  outside: ISectionLoop,
  hollows: readonly ISectionLoop[],
): IAutoMovieMesh {
  const loops: readonly ISectionLoop[] = [outside, ...hollows];
  const size: number = loops.reduce(
    (sum, { rows }) => sum + rows.length * (rows[0]!.ring.length + 1),
    0,
  );
  if (size > CREATE_CONSTRUCTION_PROFILE_GRID_CELLS)
    throw new RangeError(`Drawing work budget exceeded (${size} cells, maximum ${CREATE_CONSTRUCTION_PROFILE_GRID_CELLS}).`);
  const [low, high]: readonly number[] = [
    outside.rows[0]!.at,
    outside.rows.at(-1)!.at,
  ];
  const reach: number = Math.max(Math.abs(low!), Math.abs(high!), ...outside.rows.flatMap((
    { ring },
  ) =>
    ring.flatMap(({ x, y }) => [Math.abs(x), Math.abs(y)])));
  const weld: number = weldDistance(reach);
  const caps: ICap[] = [
    { at: low!, up: false, rings: [] },
    { at: high!, up: true, rings: [] },
  ];
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  for (const [order, { rows }] of loops.entries()) {
    const areas: readonly number[] = rows.map(({ ring }) =>
      measurePlanarArea(ring),
    );
    const back: boolean = areas.reduce((a, b) => Math.abs(b) > Math.abs(a) ? b : a, 0) <
      0;
    if (areas.some((area) => (back ? -area : area) < -weld * reach))
      throw new RangeError("The corners of sections that follow each other must run round in one direction.");
    const drawn: ISectionLoop.IRow[] = rows.map(({ at, ring }) => ({
      // A hollow that ends beside the body's end opens in it.
      at: Math.abs(at - low!) <= weld ? low! : Math.abs(at - high!) <= weld ? high! : at,
      ring: welded(back ? [...ring].reverse() : ring, weld),
    }));
    if (drawn.some(({ at }, k) => k > 0 && at < drawn[k - 1]!.at))
      throw new RangeError("Sections run from the lower end up.");
    wall(drawn, order > 0);
    const [first, last] = [drawn[0]!, drawn.at(-1)!];
    if (order === 0 || first.at === low) caps[0]!.rings.push(first.ring);
    else caps.push({ at: first.at, up: true, rings: [first.ring] });
    if (order === 0 || last.at === high) caps[1]!.rings.push(last.ring);
    else caps.push({ at: last.at, up: false, rings: [last.ring] });
  }
  caps.forEach(end);
  return creaseMesh(
    modelDrawingMesh({
      type: "mesh",
      mesh: { positions, normals: null, uvs, indices, skin: null },
    }),
  );

  function put(
    { x, y }: IAutoMovieVector2,
    at: number,
    uv: readonly [number, number],
  ): void {
    const [first, second] = SECTION_AXES[axis];
    const place: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    place[first] = x;
    place[second] = y;
    place[axis] = at;
    positions.push(place.x, place.y, place.z);
    uvs.push(uv[0], uv[1]);
  }

  function wall(rows: readonly ISectionLoop.IRow[], hollow: boolean): void {
    const base: number = positions.length / 3;
    const count: number = rows[0]!.ring.length;
    // The widest row tells the way round for the texture.
    const widest: readonly IAutoMovieVector2[] = rows.reduce((a, b) =>
      measurePlanarArea(b.ring) > measurePlanarArea(a.ring) ? b : a,
    ).ring;
    const round: number[] = [0];
    for (let j: number = 0; j < count; ++j) {
      const [from, to] = [widest[j]!, widest[(j + 1) % count]!];
      round.push(
        round[j]! + Math.sqrt((to.x - from.x) * (to.x - from.x) + (to.y - from.y) * (to.y - from.y)),
      );
    }
    for (const { at, ring } of rows)
      for (let j: number = 0; j <= count; ++j)
        put(ring[j % count]!, at, [round[j]!, at]);
    const same = (a: number, b: number): boolean =>
      [0, 1, 2].every((k) => positions[3 * a + k] === positions[3 * b + k]);
    const side = (a: number, b: number, c: number): void => {
      if (same(a, b) || same(b, c) || same(c, a)) return;
      if (hollow) indices.push(a, c, b);
      else indices.push(a, b, c);
    };
    for (let k: number = 0; k + 1 < rows.length; ++k)
      for (let j: number = 0; j < count; ++j) {
        const a: number = base + k * (count + 1) + j;
        const d: number = a + count + 1;
        side(a, a + 1, d + 1);
        side(a, d + 1, d);
      }
  }

  function end({ at, up, rings }: ICap): void {
    const points: AutoMovieVector2Tuple[] = [];
    const border: [number, number][] = [];
    for (const ring of rings) {
      const corners = ring.filter((point, j) => {
        const before: IAutoMovieVector2 = ring[(j + ring.length - 1) % ring.length]!;
        return point.x !== before.x || point.y !== before.y;
      });
      if (corners.length < 3) continue;
      const base: number = points.length;
      for (const [j, { x, y }] of corners.entries()) {
        points.push([x, y]);
        border.push([base + j, base + (j + 1) % corners.length]);
      }
    }
    const cut = triangulatePlanarGraph(points, border);
    if (cut.crossing)
      throw new RangeError("The outline of a section crosses itself or one of its hollows.");
    const base: number = positions.length / 3;
    for (const [x, y] of points) put({ x, y }, at, [x, y]);
    for (const [a, b, c] of cut.triangles)
      if (up) indices.push(base + a, base + b, base + c);
      else indices.push(base + a, base + c, base + b);
  }
}

interface ICap {
  readonly at: number;
  /** Whether it faces up the axis. */
  readonly up: boolean;
  readonly rings: (readonly IAutoMovieVector2[])[];
}

/** Points that rounding alone parts are one. */
function welded(
  ring: readonly IAutoMovieVector2[],
  distance: number,
): IAutoMovieVector2[] {
  const result: IAutoMovieVector2[] = [];
  for (const point of ring) {
    const before = result.at(-1);
    result.push(
      before && Math.abs(point.x - before.x) <= distance && Math.abs(point.y - before.y) <= distance
        ? before
        : point,
    );
  }
  const [first, last] = [result[0]!, result.at(-1)!];
  if (
    last !== first &&
    Math.abs(last.x - first.x) <= distance &&
    Math.abs(last.y - first.y) <= distance
  )
    for (let j: number = result.length -
      1; result[j] === last; --j)
      result[j] = first;
  return result;
}
