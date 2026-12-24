import type * as THREE from "three";

/** List the drawn pieces of a body: itself, then its regions that move by morphs. */
export function listHumanBodyPieces(body: THREE.Object3D): THREE.Object3D[] {
  return [body, ...body.children.filter((part: THREE.Object3D): boolean => part.userData.automovieMorphRegion === true)];
}
