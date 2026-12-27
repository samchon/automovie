import type { IAutoMovieRigLink } from "@automovie/interface";

/** The radius of a rig that is one sphere, or `null` for any other form. */
export function soleSphere(links: readonly IAutoMovieRigLink[]): number | null {
  const [solid, ...others] = links.flatMap((link) => link.solids);
  return solid?.kind === "sphere" && others.length === 0 ? solid.radius : null;
}
