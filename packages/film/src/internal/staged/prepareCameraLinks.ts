import type {
  IAutoMovieEnvironmentCollisionShape,
  IAutoMovieRigSolid,
  IAutoMovieStagedMotion,
  IAutoMovieTolerance,
} from "@automovie/interface";
import {
  AutoMoviePhysicsClearance,
  AutoMoviePhysicsClearancePreparing,
} from "@automovie/physics";

import type { IFilmResult } from "../binding/IFilmResult";
import type { IFilmFinding } from "../diagnostics/IFilmFinding";
import { conclude } from "../diagnostics/conclude";
import { filmFinding } from "../diagnostics/filmFinding";
import type { ICameraLinks } from "./ICameraLinks";
import { looseCells } from "./looseCells";
import { obstacleSolid } from "./obstacleSolid";

/**
 * Prepare the solids and the loose parts of a motion, and what stands still around it,
 * beside the balls of a camera.
 *
 * What is wrong with a solid is told once with the name of its owner. All that can be
 * read of it is met, and every other solid as if it had come alone.
 */
export function prepareCameraLinks(
  motion: Pick<IAutoMovieStagedMotion, "bodies">,
  { radius, tolerance, obstacles, left }: {
    /** Metres that the camera keeps free around itself. */
    readonly radius: number;
    readonly tolerance: IAutoMovieTolerance;
    /** What stands still in the world. */
    readonly obstacles: readonly IAutoMovieEnvironmentCollisionShape[];
    /** Ids of the bodies whose solids stand among the obstacles already. */
    readonly left: ReadonlySet<string>;
  },
): IFilmResult<ICameraLinks, ICameraLinks> {
  const slack: number = tolerance.distance / 2;
  const links: AutoMoviePhysicsClearancePreparing.ILink[] = [];
  const solids: ICameraLinks["solids"][number][] = [];
  function add(
    id: string,
    of: ICameraLinks["solids"][number]["of"] | null,
    own: readonly IAutoMovieRigSolid[],
  ): number {
    if (own.length && of !== null) solids.push({ link: links.length, id, of });
    return links.push({ parent: -1, line: null, solids: own }) - 1;
  }
  function ball(id: string, size: number): number {
    return add(id, null, [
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
    ]);
  }
  const camera: number = ball("camera", radius + slack);
  const sight: number = ball("sight", slack);
  const first: number[] = [];
  const loose: ICameraLinks["loose"] = motion.bodies.flatMap(
    ({ id, rig: { rig } }, of) =>
      (rig.loose ?? []).flatMap((one, part) => {
        const cells: ReturnType<typeof looseCells> = looseCells(one);
        return cells ? [{ ...cells, id: `${id}/${one.id}`, of, part }] : [];
      }),
  );
  for (const [body, { id, rig }] of motion.bodies.entries()) {
    first.push(links.length);
    for (const link of rig.links)
      add(`${id}/${link.id}`, body, left.has(id)
        ? []
        : rig.rig.links.find((declared): boolean => declared.id === link.id)!.solids);
  }
  const reach: number = radius + slack;
  for (const shape of obstacles) {
    const { min, max } = shape.bounds;
    add(
      shape.id,
      {
        min: { x: min.x - reach, y: min.y - reach, z: min.z - reach },
        max: { x: max.x + reach, y: max.y + reach, z: max.z + reach },
      },
      [obstacleSolid(shape)],
    );
  }
  const prepared: ReturnType<typeof AutoMoviePhysicsClearancePreparing.prepare> =
    AutoMoviePhysicsClearancePreparing.prepare({ links });
  const errors: IFilmFinding[] = (prepared.success ? [] : prepared.errors).map((
    { segments: [, link], value, expected, reason, fix },
  ) => {
    const owner: ICameraLinks["solids"][number] | undefined = solids.find(
      (solid): boolean => solid.link === link,
    );
    return filmFinding("film.prepare", "clearance", ["scene", typeof owner?.of === "number" ? "staging" : "environment"],
      value, expected, `"${owner?.id ?? "camera"}": ${reason}`, fix);
  });
  return conclude<ICameraLinks>(
    {
      camera: { link: camera, pair: 0 },
      sight: { link: sight, pair: solids.length },
      slack,
      radius,
      first,
      solids,
      loose,
      count: links.length,
      distances: AutoMoviePhysicsClearance.prepare({
        bodies: prepared.value,
        pairs: [camera, sight].flatMap((a) =>
          solids.map(({ link }) => ({ type: "apart", a, b: link, gap: 0 })),
        ),
      }),
    },
    { errors, warnings: [] },
  );
}
