import type { IAutoMovieRigidTransform } from "@automovie/interface";

/** Whether a shape can share the window's world-frame box sweep. */
export function samePose(
  a: IAutoMovieRigidTransform,
  b: IAutoMovieRigidTransform,
): boolean {
  return (
    a.position.x === b.position.x &&
    a.position.y === b.position.y &&
    a.position.z === b.position.z &&
    a.rotation.x === b.rotation.x &&
    a.rotation.y === b.rotation.y &&
    a.rotation.z === b.rotation.z &&
    a.rotation.w === b.rotation.w
  );
}
