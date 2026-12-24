import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieGarmentTopology,
  IAutoMovieModelProducts,
  IAutoMovieRigLooseSheet,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Lay the sewn cloth of a layer out as a sheet, with one point for each of its particles.
 *
 * It rests where it was fitted and counts as unstrained there, because a sheet has one
 * rest shape while the flat pieces of a garment do not meet. Its mass is that of the
 * garment, spread evenly over this shape.
 *
 * The first thread of a triangle is the warp of its piece. The three corners carry it from
 * the flat piece to the worn cloth.
 *
 * @param over Ids of the sheets inside of it.
 */
export function garmentSheet(
  { cut, support: { fabric }, surface }: IAutoMovieModelProducts.ILayer,
  { flat, particles, indices, masses, panels }: IAutoMovieGarmentTopology,
  id: string,
  over: readonly string[],
): IAutoMovieRigLooseSheet {
  const { positions } = surface.mesh;
  const rest: Float64Array = new Float64Array(3 * masses.length);
  for (const [row, particle] of particles.entries())
    for (let axis: number = 0; axis < 3; ++axis) rest[3 * particle + axis] = positions[3 * row + axis]!;
  const grains: ReadonlyMap<string, IAutoMovieVector2> = new Map(cut.pattern.panels.map((panel) => [panel.id, panel.grain]));
  const triangles: number[] = [];
  const threads: number[] = [];
  let area: number = 0;
  for (let first: number = 0; first < indices.length; first += 3) {
    const [a, b, c] = [indices[first]!, indices[first + 1]!, indices[first + 2]!];
    const [from, u, v] = [placeOf(a), placeOf(b), placeOf(c)];
    const [alongU, alongV] = [AutoMovieGeometryVector3.subtract(u, from), AutoMovieGeometryVector3.subtract(v, from)];
    area += AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.cross(alongU, alongV)) / 2;
    triangles.push(particles[a]!, particles[b]!, particles[c]!);
    const grain: IAutoMovieVector2 = grains.get(panels[a]!)!;
    const [p, q] = [awayFrom(flat[a]!, flat[b]!), awayFrom(flat[a]!, flat[c]!)];
    const whole: number = p.x * q.y - p.y * q.x;
    threads.push(...AutoMovieGeometryVector3.toTuple(AutoMovieGeometryVector3.normalize(AutoMovieGeometryVector3.add(
      AutoMovieGeometryVector3.scale(alongU, (grain.x * q.y - grain.y * q.x) / whole),
      AutoMovieGeometryVector3.scale(alongV, (p.x * grain.y - p.y * grain.x) / whole),
    ))));
  }
  return {
    type: "sheet",
    id,
    rest,
    fixed: [],
    material: fabric.id,
    damping: 0,
    retardation: fabric.damping,
    triangles: Uint32Array.from(triangles),
    thickness: fabric.thickness,
    density: masses.reduce((sum, mass) => sum + mass, 0) / area,
    stretch: fabric.warp,
    across: fabric.weft,
    shear: fabric.shear,
    bend: fabric.bending,
    thread: Float64Array.from(threads),
    ...(over.length === 0 ? {} : { over }),
  };

  /** The place of a draw row, which is that of its particle. */
  function placeOf(row: number): IAutoMovieVector3 {
    const at: number = 3 * particles[row]!;
    return { x: rest[at]!, y: rest[at + 1]!, z: rest[at + 2]! };
  }
}

function awayFrom(from: IAutoMovieVector2, to: IAutoMovieVector2): IAutoMovieVector2 {
  return { x: to.x - from.x, y: to.y - from.y };
}
