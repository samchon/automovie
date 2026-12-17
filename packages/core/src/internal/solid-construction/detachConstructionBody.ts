import type { IAutoMovieSolidBody as Body } from "@automovie/interface";

/** Copy the published charts without renumbering shared mesh vertices. */
export function detachConstructionBody(body: Body.IPublished): Body.IPublished {
  function cycle(loop: Body.IPublishedFaceCycle): Body.IPublishedFaceCycle {
    return {
      kind: loop.kind,
      points: loop.points.slice(),
      chart: loop.chart.map((pair: [number, number]): [number, number] => [
        ...pair,
      ]),
    };
  }
  return {
    name: body.name,
    points: body.points.map((
      point: Body.IPublishedPoint,
    ): Body.IPublishedPoint => ({
      chain: point.chain,
      chart: [...point.chart],
    })),
    faces: body.faces.map((face: Body.IPublishedFace): Body.IPublishedFace => ({
      ...face,
      cycles: face.cycles.map(cycle),
      ...(face.domainLoops === undefined ? {} : { domainLoops: face.domainLoops.map(cycle) }),
      ...(face.grid === undefined ? {} : {
        grid: { stations: [...face.grid.stations], phases: [...face.grid.phases] },
      }),
    })),
  };
}
