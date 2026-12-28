import type { IAutoMoviePartAssembly, IAutoMovieRigSite } from "@automovie/interface";

import { requireArchetypeFixture } from "../archetypes/requireArchetypeFixture";
import { readObjects } from "../parts/readObjects";

/** A tread on which a staged body can roll. */
export interface ITread {
  readonly material: string | undefined;

  /** Rolling radius and width, metres. */
  readonly radius: number;
  readonly width: number;
}

/** The treads that a staging finds on an object, the smallest first. */
export function readTreads(part: IAutoMoviePartAssembly): readonly ITread[] {
  const treads: ITread[] = [];
  readObjects({ object: part }, ({ compiler }) => {
    const { motion } = requireArchetypeFixture(
      compiler.staging.compile({
        staging: {
          type: "staging",
          id: "parked",
          end: { type: "instant", id: "end" },
          tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
          gravity: { x: 0, y: -9.80665, z: 0 },
          clearance: null,
          bodies: [
            {
              id: "object",
              fixed: true,
              rig: { type: "reference", target: "part-model", id: "object" },
              start: {
                in: { type: "world" },
                place: {
                  position: { x: 0, y: 0, z: 0 },
                  rotation: { x: 0, y: 0, z: 0, w: 1 },
                },
              },
            },
          ],
          statements: [{ type: "instant", id: "end", at: { type: "second", second: 1 } }],
        },
      }),
    );
    const { rig } = motion.bodies[0]!.rig;
    const rolling: ReadonlySet<string> = new Set(
      (rig.sites ?? []).flatMap(({ rolls, surface }: IAutoMovieRigSite): string[] =>
        rolls !== undefined && surface.type === "solid" ? [surface.solid] : [],
      ),
    );
    for (const solid of rig.links.flatMap(({ solids }) => solids ?? []))
      if (solid.kind === "cylinder" && solid.id !== undefined && rolling.has(solid.id))
        treads.push({
          material: solid.material,
          radius: solid.radius,
          width: 2 * solid.halfLength,
        });
  });
  return treads.sort((a, b) => a.radius - b.radius);
}
