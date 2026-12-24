import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigSolid,
  IAutoMovieStagedSamplePresent,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMoviePhysicsClearancePreparing,
  AutoMoviePhysicsClearanceReading,
  type AutoMoviePhysicsClearanceProof,
} from "@automovie/physics";

/**
 * Prepare the search for the solid of a body that lies nearest to a point.
 *
 * Which part of a body meets something follows from the place of the touch, so no
 * reader has to know what the part is called. The solids are prepared once and
 * each point costs one distance for each solid. A broken one is passed over alone.
 *
 * @returns A reader that gives null when no solid of the body has a distance. Of
 *   equal distances the first solid in the order of the links is taken.
 */
export function nearestSolid(
  rig: Pick<IAutoMovieResolvedRig, "rig" | "links">,
): (
  sample: Pick<IAutoMovieStagedSamplePresent, "frames">,
  point: IAutoMovieVector3,
) => IAutoMovieRigSolid | null {
  const solids: readonly { readonly link: number; readonly solid: IAutoMovieRigSolid }[] =
    rig.links.flatMap(({ id }, link) => rig.rig.links.find((
      declared,
    ): boolean => declared.id === id)!.solids
      .map((solid) => ({ link, solid })));
  const { value: bodies }: IAutoMovieStagingResult<
    AutoMoviePhysicsClearancePreparing.IPrepared, AutoMoviePhysicsClearancePreparing.IPrepared
  > = AutoMoviePhysicsClearancePreparing.prepare({
    links: [
      {
        parent: -1,
        line: null,
        solids: [
          {
            kind: "sphere",
            id: "point",
            material: "point",
            radius: 0,
            transform: {
              position: { x: 0, y: 0, z: 0 },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
            },
          },
        ],
      },
      ...solids.map(({ solid }) => ({ parent: -1, line: null, solids: [solid] })),
    ],
  });
  const pairs: readonly AutoMoviePhysicsClearanceProof.IPair[] =
    solids.map((_, i) => ({ type: "apart", a: 0, b: i + 1, gap: 0 }));
  return (sample, point): IAutoMovieRigSolid | null => {
    const places: Float64Array = new Float64Array(7 * (solids.length + 1));
    places.set([point.x, point.y, point.z, 0, 0, 0, 1]);
    for (const [i, { link }] of solids.entries())
      places.set(sample.frames.subarray(7 * link, 7 * link + 7), 7 * (i + 1));
    let least: number = Infinity;
    let nearest: IAutoMovieRigSolid | null = null;
    for (
      const [i, reading] of
      AutoMoviePhysicsClearanceReading.read({ bodies, places, pairs }).value.entries()
    ) {
      if (reading === null || reading.distance >= least) continue;
      least = reading.distance;
      nearest = solids[i]!.solid;
    }
    return nearest;
  };
}
