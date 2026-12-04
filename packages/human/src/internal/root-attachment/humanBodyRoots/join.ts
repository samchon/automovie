import type { IAutoMovieHumanBodyRoots, IAutoMovieHumanLoftMesh, IAutoMovieHumanSurfaceAppendage, IAutoMovieLoftChain } from "@automovie/interface";
import { AutoMovieHumanLoftMesh } from "../../../lofting/AutoMovieHumanLoftMesh";
import { AutoMovieHumanBodyStrip } from "../../../generation/AutoMovieHumanBodyStrip";

import { point } from "./point";
import { polygon } from "./polygon";
import type { V } from "./V";
import { wrap } from "./wrap";
import { normal } from "./normal";
import { oriented } from "./oriented";
import { seam } from "./seam";

export function join(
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
): void {
  // The loop's turning sense in the (phase, station) plane: the outward
  // normal is its tangent turned clockwise for a counter-clockwise loop.
  // A loop winding round the cap pole has its hole toward the pole, so
  // its outward side runs away from the pole's end.
  const winding: number = root.winding ?? 0;
  const sense: number =
    winding !== 0
      ? winding * (base.pole?.end === "bottom" ? -1 : 1)
      : polygonArea(
            polygon(root.root, 64).map(
              (p: [number, number]): [number, number] => [p[1], p[0]],
            ),
          ) >= 0
        ? 1
        : -1;

  // Columns: the strip's control rows at each end ring vertex's phase,
  // and the loop's chart point there.
  const columns: V[][] = phases.map((u: number): V[] =>
    AutoMovieHumanBodyStrip.controls(base, appendage, root, u, sense),
  );
  const charts: [number, number][] = phases.map(
    (u: number): [number, number] => {
      const p: [number, number, number, number] = point(
        root.root,
        u,
        winding,
      );
      return [p[0], p[1]];
    },
  );

  // Rings of the strip from the appendage (w = 0, its own end ring) to
  // the base (w = 1).
  const rings: number[][] = [[...ring]];
  for (let k: number = 1; k <= STEPS; k++) {
    const points: V[] = columns.map((c: V[]): V =>
      AutoMovieHumanBodyStrip.point(c, k / STEPS),
    );
    const vertices: number[] = AutoMovieHumanLoftMesh.vertices(mesh, points);
    for (const [s, t] of charts)
      if (k === STEPS) coordinates.push(baseIndex, s, wrap(t));
      else coordinates.push(Infinity, Infinity, Infinity);
    rings.push(vertices);
  }
  const reference: V = normal(base, charts[0]![0], charts[0]![1]);
  for (let k: number = 0; k < STEPS; k++)
    oriented(mesh, reference, (): void =>
      AutoMovieHumanLoftMesh.band(mesh, rings[k]!, rings[k + 1]!),
    );

  // The base's hole edge to the loop, in phase order round a cap pole.
  oriented(mesh, reference, (): void =>
    (winding !== 0 ? phaseSeam : seam)(
      mesh,
      rings[STEPS]!,
      charts,
      hole,
      holeCharts,
    ),
  );
}

/*
 * Rings of the strip between its edges, plus one.
 */
const STEPS: number = 8;

/*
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

/*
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
