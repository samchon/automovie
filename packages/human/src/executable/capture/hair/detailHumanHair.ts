import * as THREE from "three";

import { widenHumanHair } from "../../../internal/scalp-hair";

/**
 * Let one hair buffer draw its ribbons wider.
 *
 * The width becomes a relative morph target, which every pass of the renderer
 * applies. A cut's hairs already come in an order whose every leading share
 * covers the head, so a draw range alone thins them.
 *
 * @param geometry Buffer built from the cut.
 */
export function detailHumanHair(geometry: THREE.BufferGeometry): void {
  geometry.morphTargetsRelative = true;
  geometry.morphAttributes.position = [
    new THREE.BufferAttribute(widenHumanHair(geometry.getAttribute("position").array), 3),
  ];
}
