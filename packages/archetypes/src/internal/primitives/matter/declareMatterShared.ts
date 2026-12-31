import type { IAutoMovieArchetypeSolid } from "../../../primitives/shapes";
import type { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import { MATTERS } from "./MATTERS";

/** Matter of one substance taking a relative density inside an assembly's stated mass. */
export function declareMatterShared(
  kind: AutoMovieArchetypeMatter.Kind,
): IAutoMovieArchetypeSolid.IManyMatter {
  const row = MATTERS[kind];
  const look = row.look;
  return {
    material: row.material,
    color: look.color,
    roughness: look.roughness,
    ...(look.opacity === undefined ? {} : { opacity: look.opacity }),
    weight: { type: "allocated" as const, density: row.density.kgPerM3 },
  };
}
