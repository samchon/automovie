import type { IAutoMovieAffordance, IAutoMovieRigidTransform } from "@automovie/interface";

export function frameOf(site: IAutoMovieAffordance): IAutoMovieRigidTransform {
  return { position: site.frame.translation, rotation: site.frame.rotation };
}
