import type { IAutoMovieEntity, IAutoMovieVector3 } from "@automovie/interface";

/**
 * Read the local sphere centre offset of a round-shot entity in its root frame,
 * metres. Floor-supported tokens (`AutoMovieArchetypeStageRoundProp`) place
 * their sphere at `(0, r, 0)`, whereas centred spheres sit at the origin.
 */
export function readShotCentreOffset<Link extends string>(
  entity: IAutoMovieEntity<Link>,
): IAutoMovieVector3 {
  const firstBody = entity.bodies[0];
  if (firstBody === undefined) return { x: 0, y: 0, z: 0 };
  const sphere = firstBody.shapes.find((shape) => shape.kind === "sphere");
  if (sphere !== undefined) {
    return { ...sphere.transform.position };
  }
  if (firstBody.body.centerOfMass !== null) {
    return { ...firstBody.body.centerOfMass };
  }
  return { x: 0, y: 0, z: 0 };
}
