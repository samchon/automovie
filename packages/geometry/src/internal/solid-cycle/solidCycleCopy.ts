import type { IAutoMovieSolidCycle } from "../../geometry/solid/IAutoMovieSolidCycle";


export function solidCycleCopy(
  c: IAutoMovieSolidCycle.ICycle,
): IAutoMovieSolidCycle.ICycle {
  return {
    kind: c.kind,
    vertices: c.vertices.slice(),
    chart: c.chart.map((p: [number, number]): [number, number] => [
      p[0],
      p[1],
    ]),
    neighbours: c.neighbours.map(
      (
        n: IAutoMovieSolidCycle.INeighbour,
      ): IAutoMovieSolidCycle.INeighbour => ({
        face: n.face,
        from: [n.from[0], n.from[1]],
        to: [n.to[0], n.to[1]],
      }),
    ),
    ...(c.along === undefined ? {} : { along: c.along }),
    ...(c.exact === undefined ? {} : { exact: c.exact }),
    ...(c.segments === undefined ? {} : { segments: c.segments.slice() }),
  };
}
