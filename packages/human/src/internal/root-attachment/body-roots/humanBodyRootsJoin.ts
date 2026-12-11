import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieHumanBodyRoots,
  IAutoMovieHumanLoftMesh,
  IAutoMovieHumanSurfaceAppendage,
  IAutoMovieLoftChain,
  IAutoMovieResult,
} from "@automovie/interface";

import { humanBodyStripControls } from "../../body-anatomy/body-strip/humanBodyStripControls";
import { humanBodyStripPoint } from "../../body-anatomy/body-strip/humanBodyStripPoint";
import { humanLoftMeshBand } from "../../loft-sampling/loft-mesh/humanLoftMeshBand";
import { humanLoftMeshGroup } from "../../loft-sampling/loft-mesh/humanLoftMeshGroup";
import { humanLoftMeshVertices } from "../../loft-sampling/loft-mesh/humanLoftMeshVertices";
import { humanBodyRootsNormal } from "./humanBodyRootsNormal";
import { humanBodyRootsOriented } from "./humanBodyRootsOriented";
import { humanBodyRootsPoint } from "./humanBodyRootsPoint";
import { humanBodyRootsPolygon } from "./humanBodyRootsPolygon";
import { humanBodyRootsSeam } from "./humanBodyRootsSeam";
import { humanBodyRootsWrap } from "./humanBodyRootsWrap";

/**
 * Join an appendage to its base: the strip from the appendage's end ring
 * to the root loop, and the zipper from the loop to the base's hole.
 *
 * @param mesh Mesh buffers to grow.
 * @param coordinates Loft coordinates to grow, `[chain, station, phase]`
 *   per new vertex.
 * @param base Base chain.
 * @param baseIndex Index of the base chain in the calibration.
 * @param appendage Appendage chain.
 * @param root Root description.
 * @param ring The appendage's end ring vertices, in phase order.
 * @param phases Phase of each end ring vertex.
 * @param hole The base's hole edge, a closed vertex loop of grid vertices.
 * @param holeCharts Chart point `[s, t]` of each hole vertex.
 * @param group Optional mesh group to start when the strip is admitted.
 */
export function humanBodyRootsJoin(
  mesh: IAutoMovieHumanLoftMesh.IContext,
  coordinates: number[],
  base: IAutoMovieLoftChain,
  baseIndex: number,
  appendage: IAutoMovieLoftChain,
  root: IAutoMovieHumanSurfaceAppendage,
  ring: readonly number[],
  phases: readonly number[],
  hole: readonly number[],
  holeCharts: IAutoMovieHumanBodyRoots.JoinHoleCharts,
  group?: string,
): IAutoMovieResult<null, IAutoMovieGeometryError> {
  // The loop's turning sense in the (phase, station) plane: the outward
  // normal is its tangent turned clockwise for a counter-clockwise loop.
  // A loop winding round the cap pole has its hole toward the pole, so
  // its outward side runs away from the pole's end.
  const winding: number = root.winding ?? 0;
  const sense: number =
    winding !== 0
      ? winding * (base.pole?.end === "bottom" ? -1 : 1)
      : polygonArea(
            humanBodyRootsPolygon(root.root, 64).map(
              (p: [number, number]): [number, number] => [p[1], p[0]],
            ),
          ) >= 0
        ? 1
        : -1;

  // Columns: the strip's control rows at each end ring vertex's phase,
  // and the loop's chart point there.
  const columns: AutoMovieVector3Tuple[][] = [];
  for (const u of phases) {
    const column = humanBodyStripControls(base, appendage, root, u, sense);
    if (!column.success) return column;
    columns.push(column.value);
  }
  const charts: [number, number][] = phases.map(
    (u: number): [number, number] => {
      const p: [number, number, number, number] = humanBodyRootsPoint(
        root.root,
        u,
        winding,
      );
      return [p[0], p[1]];
    },
  );
  const normal = humanBodyRootsNormal(base, charts[0]![0], charts[0]![1]);
  if (!normal.success) return normal;
  const reference = normal.value;
  if (group !== undefined) humanLoftMeshGroup(mesh, group);

  // Rings of the strip from the appendage (w = 0, its own end ring) to
  // the base (w = 1).
  const rings: number[][] = [[...ring]];
  for (let k: number = 1; k <= STEPS; k++) {
    const points: AutoMovieVector3Tuple[] = columns.map(
      (c: AutoMovieVector3Tuple[]): AutoMovieVector3Tuple =>
        humanBodyStripPoint(c, k / STEPS),
    );
    const vertices: number[] = humanLoftMeshVertices(mesh, points);
    for (const [s, t] of charts)
      if (k === STEPS) coordinates.push(baseIndex, s, humanBodyRootsWrap(t));
      else coordinates.push(Infinity, Infinity, Infinity);
    rings.push(vertices);
  }
  for (let k: number = 0; k < STEPS; k++)
    humanBodyRootsOriented(mesh, reference, (): void =>
      humanLoftMeshBand(mesh, rings[k]!, rings[k + 1]!),
    );

  // The base's hole edge to the loop, in phase order round a cap pole.
  humanBodyRootsOriented(mesh, reference, (): void =>
    (winding !== 0 ? phaseSeam : humanBodyRootsSeam)(
      mesh,
      rings[STEPS]!,
      charts,
      hole,
      holeCharts,
    ),
  );
  return { success: true, value: null };
}

/**
 * Rings of the strip between its edges, plus one.
 */
const STEPS: number = 8;

/**
 * Signed area of a closed polygon `[x, y]`, positive counter-clockwise.
 */
function polygonArea(loop: readonly [number, number][]): number {
  let a: number = 0;
  for (let i: number = 0; i < loop.length; i++) {
    const p: [number, number] = loop[i]!;
    const q: [number, number] = loop[(i + 1) % loop.length]!;
    a += p[0] * q[1] - q[0] * p[1];
  }
  return a / 2;
}

/**
 * Zipper between two loops winding once round a cap pole: both put in
 * rising phase, the outer started at the vertex nearest the inner's first
 * in phase, then merged by the phase each has turned since its start.
 */
function phaseSeam(
  mesh: IAutoMovieHumanLoftMesh.IContext,
  inner: readonly number[],
  innerCharts: readonly [number, number][],
  outer: readonly number[],
  outerCharts: readonly [number, number][],
): void {
  function rising(charts: readonly [number, number][]): boolean {
    return (
      charts.reduce((a: number, p: [number, number], i: number): number => {
        const q: [number, number] = charts[(i + 1) % charts.length]!;
        return a + Math.atan2(Math.sin(q[1] - p[1]), Math.cos(q[1] - p[1]));
      }, 0) >= 0
    );
  }
  let innerVertices: number[] = [...inner];
  let I: [number, number][] = [...innerCharts];
  if (!rising(I)) {
    innerVertices = innerVertices.reverse();
    I = I.reverse();
  }
  let outerVertices: number[] = [...outer];
  let O: [number, number][] = [...outerCharts];
  if (!rising(O)) {
    outerVertices = outerVertices.reverse();
    O = O.reverse();
  }
  function turn(a: number, b: number): number {
    const d: number = (b - a) % (2 * Math.PI);
    return d < 0 ? d + 2 * Math.PI : d;
  }
  let first: number = 0;
  let best: number = Infinity;
  O.forEach((p: [number, number], i: number): void => {
    const d: number = Math.min(turn(I[0]![1], p[1]), turn(p[1], I[0]![1]));
    if (d < best) {
      best = d;
      first = i;
    }
  });
  O = [...O.slice(first), ...O.slice(0, first)];
  outerVertices = [
    ...outerVertices.slice(first),
    ...outerVertices.slice(0, first),
  ];
  // Phase turned from each loop's start, closing at a whole turn.
  function turned(loop: [number, number][]): number[] {
    const out: number[] = [0];
    for (let i: number = 1; i < loop.length; i++)
      out.push(out[i - 1]! + turn(loop[i - 1]![1], loop[i]![1]));
    out.push(2 * Math.PI);
    return out;
  }
  const fi: number[] = turned(I);
  const fo: number[] = turned(O);
  let i: number = 0;
  let j: number = 0;
  const n: number = I.length;
  const m: number = O.length;
  while (i < n || j < m) {
    const advanceInner: boolean = j >= m || (i < n && fi[i + 1]! <= fo[j + 1]!);
    if (advanceInner) {
      mesh.indices.push(
        innerVertices[i % n]!,
        outerVertices[j % m]!,
        innerVertices[(i + 1) % n]!,
      );
      i++;
    } else {
      mesh.indices.push(
        innerVertices[i % n]!,
        outerVertices[j % m]!,
        outerVertices[(j + 1) % m]!,
      );
      j++;
    }
  }
}
