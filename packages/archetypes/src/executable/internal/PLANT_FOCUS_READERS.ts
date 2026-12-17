import * as THREE from "three";

import type { ArchetypeFocusReader } from "./capture-subjects/ArchetypeFocusReader";
import type { IArchetypeFocusFrame } from "./capture-subjects/IArchetypeFocusFrame";

/**
 * The features a reviewer looks at on each plant family, measured on the drawn
 * parts in world metres, so they follow the plant's dimensions and seed:
 *
 * - `foot`: the trunk's front face at the ground.
 * - `fork` and `limb`, only with lower branches: the lowest branch where it
 *   leaves the trunk's face, and its middle.
 * - `crownEdge`: the crown's outline on its `+X` side.
 * - `crownInside`: the crown's middle, seen from just inside the crown.
 * - `bloom`: the flower's face, seen along its normal.
 * - `blade`: one whole leaf.
 * - `tuft`: where a clump's blades leave the ground.
 *
 * The views follow ProcThreeTree 68fe2ed (`focus` in src/canopy.js, MIT): a
 * centre, a radius and a direction, the same direction for every feature but
 * one that has a normal of its own.
 */
export const PLANT_FOCUS_READERS: Readonly<
  Record<"tree" | "shrub" | "flower" | "grass", ArchetypeFocusReader>
> = {
  tree: (parts) => {
    const trunk: THREE.Box3 = bounds(parts, "trunk");
    const axis: THREE.Vector3 = trunk.getCenter(new THREE.Vector3());
    const radius: number = (trunk.max.x - trunk.min.x) / 2;
    const frames: Record<string, IArchetypeFocusFrame> = {
      foot: frame(new THREE.Vector3(axis.x, trunk.min.y, trunk.max.z), 3 * radius),
      ...crown(parts),
    };
    if (parts.has("branch0")) {
      const branch: THREE.Box3 = bounds(parts, "branch0");
      const middle: THREE.Vector3 = branch.getCenter(new THREE.Vector3());
      const out: THREE.Vector3 = new THREE.Vector3(middle.x - axis.x, 0, middle.z - axis.z).normalize();
      frames.fork = frame(
        new THREE.Vector3(axis.x, middle.y, axis.z).addScaledVector(out, radius),
        2 * radius,
      );
      frames.limb = frame(middle, branch.getSize(new THREE.Vector3()).length() / 2);
    }
    return frames;
  },
  shrub: crown,
  flower: (parts) => {
    const rays: THREE.Box3 = bounds(parts, "rays");
    const centre: THREE.Vector3 = rays.getCenter(new THREE.Vector3());
    // The disc lies on the rays, so the line between their middles is the bloom's normal.
    const normal: THREE.Vector3 = bounds(parts, "disc").getCenter(new THREE.Vector3()).sub(centre).normalize();
    return {
      bloom: frame(centre, (rays.max.x - rays.min.x) / 2, normal),
      blade: leaf(parts, "leaf-0"),
    };
  },
  grass: (parts) => {
    const blades: THREE.Box3 = new THREE.Box3();
    for (const id of parts.keys()) if (id.startsWith("blade-")) blades.union(bounds(parts, id));
    const centre: THREE.Vector3 = blades.getCenter(new THREE.Vector3());
    return {
      blade: leaf(parts, "blade-0"),
      tuft: frame(new THREE.Vector3(centre.x, blades.min.y, centre.z), (blades.max.x - blades.min.x) / 4),
    };
  },
};

/** A crown's edge and its middle. */
function crown(
  parts: ReadonlyMap<string, THREE.Object3D>,
): Record<"crownEdge" | "crownInside", IArchetypeFocusFrame> {
  const box: THREE.Box3 = bounds(parts, "crown");
  const centre: THREE.Vector3 = box.getCenter(new THREE.Vector3());
  const half: THREE.Vector3 = box.getSize(new THREE.Vector3()).multiplyScalar(0.5);
  // A quarter of the least half width keeps the eye, 3.65 sizes away, inside the crown.
  const size: number = Math.min(half.x, half.y, half.z) / 4;
  return {
    crownEdge: frame(new THREE.Vector3(box.max.x, centre.y, centre.z), size),
    crownInside: frame(centre, size),
  };
}

/** One whole leaf. */
function leaf(parts: ReadonlyMap<string, THREE.Object3D>, id: string): IArchetypeFocusFrame {
  const box: THREE.Box3 = bounds(parts, id);
  return frame(box.getCenter(new THREE.Vector3()), box.getSize(new THREE.Vector3()).length() / 2);
}

/** A part's world bounds over its vertices. */
function bounds(parts: ReadonlyMap<string, THREE.Object3D>, id: string): THREE.Box3 {
  return new THREE.Box3().setFromObject(parts.get(id)!, true);
}

/** A frame with plain numbers. */
function frame(
  { x, y, z }: THREE.Vector3,
  size: number,
  toward: THREE.Vector3 = VIEW,
): IArchetypeFocusFrame {
  return { point: { x, y, z }, direction: { x: toward.x, y: toward.y, z: toward.z }, size };
}

/** The shared direction to the eye, from the front, right and above. */
const VIEW: THREE.Vector3 = new THREE.Vector3(0.31, 0.42, 1).normalize();
