import type { IAutoMovieArchetypeSolid } from "../../../primitives/shapes";
import type { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import { MATTERS } from "./MATTERS";

/** Matter of one substance by its volumetric density. */
export function declareMatterWeighed(
  kind: AutoMovieArchetypeMatter.Kind,
): IAutoMovieArchetypeSolid.IManyMatter {
  const row = MATTERS[kind];
  const look = row.look;
  return {
    material: row.material,
    color: look.color,
    roughness: look.roughness,
    ...(look.opacity === undefined ? {} : { opacity: look.opacity }),
    weight: { type: "density" as const, kgPerM3: row.density.kgPerM3 },
  };
}
