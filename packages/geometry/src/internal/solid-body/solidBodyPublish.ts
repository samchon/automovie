import type { IAutoMovieSolidBody } from "../../geometry/solid/IAutoMovieSolidBody";
import type { IAutoMovieSolidMesh } from "../../geometry/solid/IAutoMovieSolidMesh";


export function solidBodyPublish(
  body: IAutoMovieSolidBody.IBody,
  // The final mesh can consume this same renumbering for sparse provenance.
  index: Map<number, number> = new Map(),
): IAutoMovieSolidBody.IPublished {
  /*
   * Detached shared-boundary point records for this publication.
   */
  const points: IAutoMovieSolidBody.IPublished["points"] = [];

  /** Publish a boundary vertex once, from its owner and chart coordinates. */
  function point(v: number): number {
    /*
     * Previously published identity for this same mesh vertex.
     */
    const known: number | undefined = index.get(v);
    if (known !== undefined) return known;

    /*
     * Original owner and chart entries for this referenced boundary vertex.
     */
    const c: number[] = body.mesh.coordinates.slice(3 * v, 3 * v + 3);
    points.push({
      chain: body.mesh.owners[c[0]!]!.name,
      chart: [c[1]!, c[2]!],
    });
    index.set(v, points.length - 1);
    return points.length - 1;
  }
  /** Copy one boundary record, sharing one point identity in either role. */
  function cycle(
    c: IAutoMovieSolidMesh.ILoop,
  ): IAutoMovieSolidBody.IPublished["faces"][number]["cycles"][number] {
    return {
      kind: c.kind,
      points: c.vertices.map(point),
      chart: c.chart.map((p: [number, number]): [number, number] => [
        p[0],
        p[1],
      ]),
    };
  }
  return {
    name: body.name,
    points,
    faces: body.faces.map(
      (
        f: IAutoMovieSolidBody.IFace,
      ): IAutoMovieSolidBody.IPublished["faces"][number] => {
        const domains:
          | IAutoMovieSolidBody.IPublished["faces"][number]["cycles"]
          | undefined = f.meshLoops?.map(cycle);
        const grid: IAutoMovieSolidBody.IPublished["faces"][number]["grid"] =
          domains === undefined
            ? undefined
            : {
                stations: [
                  f.stations[0]!,
                  f.stations[f.stations.length - 1]!,
                ],
                phases: [f.phases[0]!, f.phases[f.phases.length - 1]!],
              };
        return {
          chain: f.surface.name,
          cycles: f.cycles.map(cycle),
          ...(domains === undefined
            ? {}
            : { domainLoops: domains, grid: grid! }),
          ...(f.inverted === true ? { inverted: true } : {}),
        };
      },
    ),
  };
}
