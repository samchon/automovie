import { type AutoMovieGeometryLoftAssembly, AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

type Net = Pick<AutoMovieGeometryLoftAssembly.INet, "count" | "view" | "heights" | "starts" | "near" | "places" | "parts" | "crossings">;
type Land = NonNullable<AutoMovieGeometryLoftAssembly.ICarryTrace["land"]>;

interface INeighbour {
  readonly part: string;
  readonly hold: number;
  readonly fold: number;
}

interface ILanding {
  readonly vertex: number;
  readonly independent: number;
  readonly neighbours: readonly INeighbour[];
  readonly firstCrossing: Net["crossings"][number] | null;
  readonly foot: AutoMovieVector3Tuple;
  readonly normal: AutoMovieVector3Tuple;
  readonly height: number;
  readonly along: number;
  readonly round: number;
  readonly raised: number;
  readonly from: AutoMovieVector3Tuple;
  readonly point: AutoMovieVector3Tuple;
  readonly landedNormal: AutoMovieVector3Tuple;
  readonly toRestored: number;
  readonly toRaised: number;
  readonly toSlid: number;
  readonly toLanded: number;
  readonly toOpened: number;
}

interface IFace {
  readonly corners: readonly ILanding[];
  readonly landedDots: readonly number[];
  readonly positionsOnly: readonly number[];
  readonly normalsOnly: readonly number[];
  readonly openedDots: readonly number[];
}

interface ITrace {
  readonly trace: Required<Pick<AutoMovieGeometryLoftAssembly.ICarryTrace, "cut" | "land">>;
  count(): number;
  coordinate(vertex: number, axis: number): number;
  read(vertex: number, final: Float64Array): ILanding;
  face(vertices: readonly number[], final: Float64Array, normals: Float64Array): IFace;
}

/** Foot and its normal, three lengths, two projection points and the landing normal. */
const STRIDE: number = 18;

/**
 * Follow a vertex from the original cut through the first landing and the opening
 * of narrow faces. Keep the independent half only, until the first witnesses are
 * known. Human's middle plane already uses the cutting frame. All lengths are mm.
 */
export function traceHumanNetLanding(net: Net, cut: Float64Array): ITrace {
  if (net.view !== null) throw new RangeError("The cut must use the person's axes.");
  const values: Float64Array = new Float64Array(STRIDE * net.count);
  const seen: Uint8Array = new Uint8Array(net.count);
  let crossings: Map<number, Net["crossings"][number]> | undefined;
  let count: number = 0;
  const land: Land = (id, foot, normal, along, round, height, from, point, landedNormal) => {
    if (seen[id] !== 0) throw new RangeError(`Unexpected landing for vertex ${id}.`);
    seen[id] = 1;
    ++count;
    const k: number = STRIDE * id;
    values.set(foot, k);
    values.set(normal, k + 3);
    values[k + 6] = along;
    values[k + 7] = round;
    values[k + 8] = height;
    values.set(from, k + 9);
    values.set(point, k + 12);
    values.set(landedNormal, k + 15);
  };
  const coordinate = (vertex: number, axis: number): number => {
    const id = vertex % net.count;
    if (!seen[id]) throw new RangeError(`No landing for vertex ${vertex}.`);
    const value = values[STRIDE * id + 12 + axis]!;
    return axis === 0 && vertex !== id ? -value : value;
  };
  const read = (vertex: number, final: Float64Array): ILanding => {
    const id: number = vertex % net.count;
    if (!seen[id]) throw new RangeError(`No landing for vertex ${vertex}.`);
    // The shares used to meet other parts at a crossing can differ from
    // those at this vertex. Index the first incident crossing on demand.
    if (!crossings) {
      crossings = new Map();
      for (const crossing of net.crossings) for (const corner of crossing.vertices) {
        const key: number = corner % net.count;
        if (!crossings.has(key)) crossings.set(key, crossing);
      }
    }
    const k = STRIDE * id;
    const at = (offset: number): AutoMovieVector3Tuple => [
      vertex === id ? values[k + offset]! : -values[k + offset]!, values[k + offset + 1]!, values[k + offset + 2]!,
    ];
    const mesh = (positions: Float64Array): AutoMovieVector3Tuple =>
      [positions[3 * vertex]!, positions[3 * vertex + 1]!, positions[3 * vertex + 2]!];
    const foot: AutoMovieVector3Tuple = at(0);
    const normal: AutoMovieVector3Tuple = at(3);
    const height: number = net.heights[id]!;
    const restored: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.add(foot, AutoMovieGeometrySolidVector.scale(normal, height));
    const raised: number = values[k + 8]!;
    const lifted: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.add(foot, AutoMovieGeometrySolidVector.scale(normal, raised));
    const from: AutoMovieVector3Tuple = at(9);
    const point: AutoMovieVector3Tuple = [coordinate(vertex, 0), coordinate(vertex, 1), coordinate(vertex, 2)];
    const neighbours: INeighbour[] = Array.from(net.near.subarray(net.starts[id]!, net.starts[id + 1]!), (part, i) => {
      const offset: number = 4 * (net.starts[id]! + i);
      return { part: net.parts[part]!, hold: net.places[offset + 2]!, fold: net.places[offset + 3]! };
    });
    return {
      vertex, independent: id, neighbours, firstCrossing: crossings.get(id) ?? null,
      foot, normal, height, along: values[k + 6]!, round: values[k + 7]!,
      raised, from, point, landedNormal: at(15),
      // The first comparisons isolate interpolation at the foot from the
      // spread on the target part. A different wearer can also change the foot.
      toRestored: AutoMovieGeometrySolidVector.distance(mesh(cut), restored),
      toRaised: AutoMovieGeometrySolidVector.distance(restored, lifted),
      toSlid: AutoMovieGeometrySolidVector.distance(lifted, from),
      toLanded: AutoMovieGeometrySolidVector.distance(from, point),
      toOpened: AutoMovieGeometrySolidVector.distance(point, mesh(final)),
    };
  };
  const face = (vertices: readonly number[], final: Float64Array, normals: Float64Array): IFace => {
    const corners: ILanding[] = vertices.map((vertex) => read(vertex, final));
    const [a, b, c] = corners;
    const area: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.cross(AutoMovieGeometrySolidVector.sub(b!.point, a!.point), AutoMovieGeometrySolidVector.sub(c!.point, a!.point));
    // Hold one factor fixed at landing to separate a displacement that
    // inverts the face from a change of the normals used to judge it.
    const at = (source: Float64Array, { vertex }: ILanding): AutoMovieVector3Tuple =>
      [source[3 * vertex]!, source[3 * vertex + 1]!, source[3 * vertex + 2]!];
    const origin = at(final, a!);
    const opened = AutoMovieGeometrySolidVector.cross(AutoMovieGeometrySolidVector.sub(at(final, b!), origin), AutoMovieGeometrySolidVector.sub(at(final, c!), origin));
    return {
      corners, landedDots: corners.map(({ landedNormal }) => AutoMovieGeometrySolidVector.dot(area, landedNormal)),
      positionsOnly: corners.map(({ landedNormal }) => AutoMovieGeometrySolidVector.dot(opened, landedNormal)),
      normalsOnly: corners.map((corner) => AutoMovieGeometrySolidVector.dot(area, at(normals, corner))),
      openedDots: corners.map((corner) => AutoMovieGeometrySolidVector.dot(opened, at(normals, corner))),
    };
  };
  return { trace: { cut, land }, count: (): number => count, coordinate, read, face };
}
