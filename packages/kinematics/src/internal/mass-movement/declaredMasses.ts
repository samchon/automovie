import type { IAutoMovieResolvedRig, IAutoMovieRigMass } from "@automovie/interface";

/** The stated masses in parent order, or the first link in that order without a mass. */
export function declaredMasses(
  { rig, links }: IAutoMovieResolvedRig,
): readonly IAutoMovieRigMass[] | string {
  const stated = new Map<string, IAutoMovieRigMass | null>();
  for (const { id, mass } of rig.links) stated.set(id, mass);
  const masses: IAutoMovieRigMass[] = [];
  for (const { id } of links) {
    const mass = stated.get(id);
    if (!mass) return id;
    masses.push(mass);
  }
  return masses;
}
