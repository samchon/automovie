import type * as THREE from "three";

import type { IArchetypeFocusFrame } from "./IArchetypeFocusFrame";

/** Read a member's named focus frames from its drawn parts, by part id. */
export type ArchetypeFocusReader = (
  parts: ReadonlyMap<string, THREE.Object3D>,
) => Readonly<Record<string, IArchetypeFocusFrame>>;
