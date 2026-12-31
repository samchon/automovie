import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigSolid,
  IAutoMovieStagedSamplePresent,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMoviePhysicsClearance,
  AutoMoviePhysicsClearancePreparing,
  type AutoMoviePhysicsClearanceProof,
} from "@automovie/physics";

/**
 * Prepare a nearest-solid query for a rig against world points on staged samples.
 *
 * Solids are prepared once per rig; each query measures point-to-solid clearance across the
 * body's links and returns the nearest solid with its link index and distance in metres,
 * breaking ties by link order. Returns `null` when the body has no measurable solid.
 */
export function nearestSolid(
  rig: Pick<IAutoMovieResolvedRig, "rig" | "links">,
): (
  sample: Pick<IAutoMovieStagedSamplePresent, "frames">,
  point: IAutoMovieVector3,
) => { readonly solid: IAutoMovieRigSolid; readonly link: number; readonly distance: number } | null {
  const byId = new Map<string, readonly IAutoMovieRigSolid[]>();
  for (const link of rig.rig.links) if (link.solids.length) byId.set(link.id, link.solids);
  const solids: { readonly link: number; readonly solid: IAutoMovieRigSolid }[] = [];
  for (const [link, { id }] of rig.links.entries())
    for (const solid of byId.get(id) ?? []) solids.push({ link, solid });
  if (!solids.length) return () => null;
  const { value: bodies }: IAutoMovieStagingResult<
    AutoMoviePhysicsClearancePreparing.IPrepared,
    AutoMoviePhysicsClearancePreparing.IPrepared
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
  const read = AutoMoviePhysicsClearance.prepare({ bodies, pairs });
  const buffers: Float64Array[] = [];
  let depth = 0;
  return (sample, point): ReturnType<ReturnType<typeof nearestSolid>> => {
    const slot = depth++;
    try {
      buffers[slot] ??= new Float64Array(7 * (solids.length + 1));
      const places = buffers[slot];
      places[0] = point.x;
      places[1] = point.y;
      places[2] = point.z;
      places[6] = 1;
      for (const [i, { link }] of solids.entries())
        places.set(sample.frames.subarray(7 * link, 7 * link + 7), 7 * (i + 1));
      let nearest: ReturnType<ReturnType<typeof nearestSolid>> = null;
      for (const [i, reading] of read(places).value.entries()) {
        if (
          reading === null ||
          reading.distance >= (nearest?.distance ?? Infinity)
        )
          continue;
        nearest = { ...solids[i]!, distance: reading.distance };
      }
      return nearest;
    } finally {
      --depth;
    }
  };
}
