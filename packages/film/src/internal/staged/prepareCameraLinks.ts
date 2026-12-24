import type {
  IAutoMovieRigSolid,
  IAutoMovieStagedMotion,
  IAutoMovieTolerance,
} from "@automovie/interface";
import { AutoMoviePhysicsClearancePreparing } from "@automovie/physics";

import type { IFilmResult } from "../binding/IFilmResult";
import { refuse } from "../diagnostics/refuse";
import type { ICameraLinks } from "./ICameraLinks";

/**
 * Prepare the solids of a motion beside the ball of a camera.
 *
 * @param radius Metres that the camera keeps free around itself.
 */
export function prepareCameraLinks(
  motion: Pick<IAutoMovieStagedMotion, "bodies" | "staging">,
  radius: number,
  tolerance: IAutoMovieTolerance,
): IFilmResult<ICameraLinks> {
  const slack: number = tolerance.distance / 2;
  const reach: number = radius + slack;
  function ball(
    id: string,
    size: number,
  ): AutoMoviePhysicsClearancePreparing.ILink {
    return {
      parent: -1,
      line: null,
      solids: [
        {
          kind: "sphere",
          id,
          material: id,
          radius: size,
          transform: {
            position: { x: 0, y: 0, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          },
        },
      ],
    };
  }
  const links: AutoMoviePhysicsClearancePreparing.ILink[] =
    [
      ball("camera", reach),
      ball("sight", slack),
      { parent: -1, line: null, solids: [] },
    ];
  const first: number[] = [];
  const solids: ICameraLinks["solids"][number][] = [];
  for (const [body, { id, rig }] of motion.bodies.entries()) {
    first.push(links.length);
    for (const link of rig.links) {
      const own: readonly IAutoMovieRigSolid[] = rig.rig.links.find(
        (declared): boolean => declared.id === link.id,
      )!.solids;
      if (own.length)
        solids.push({ body, link: links.length, id: `${id}/${link.id}` });
      links.push({ parent: -1, line: null, solids: own });
    }
  }
  const prepared: ReturnType<typeof AutoMoviePhysicsClearancePreparing.prepare> =
    AutoMoviePhysicsClearancePreparing.prepare({ links });
  if (!prepared.success) {
    const { expected, reason, fix } = prepared.errors[0]!;
    return refuse(
      "film.prepare",
      "clearance",
      ["scene", "staging"],
      motion.staging,
      expected,
      reason,
      fix,
    );
  }
  return {
    success: true,
    value: {
      camera: 0,
      sight: 1,
      world: 2,
      reach,
      slack,
      first,
      solids,
      bodies: prepared.value,
    },
  };
}
