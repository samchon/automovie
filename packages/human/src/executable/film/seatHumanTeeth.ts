import type { IAutoMovieHumanPreparedSkinMouthPart } from "@automovie/interface";
import { AutoMovieRenderCollisionSource, type IAutoMovieRenderModelObject } from "@automovie/render";
import type * as THREE from "three";

/**
 * Declare that the teeth of each jaw stand in their gum.
 *
 * The gum is drawn around the necks of the teeth, so the two overlap in every
 * pose, and the collision check would report the seat as a penetration. The
 * jaws against each other and the tongue against both stay checked.
 *
 * @param mouth The mouth's parts with the bone that each rides.
 * @param model The drawn person.
 */
export function seatHumanTeeth(
  mouth: readonly Pick<IAutoMovieHumanPreparedSkinMouthPart, "bone" | "name" | "material">[],
  model: Pick<IAutoMovieRenderModelObject, "object" | "parts">,
): void {
  const hard = mouth.filter(({ material }): boolean => material === "human.enamel" || material === "human.gingiva");
  const drawn = (name: string): THREE.Object3D => {
    const part: THREE.Object3D | undefined = model.parts.get(name);
    if (!part) throw new Error(`The drawn person has no part "${name}".`);
    return part;
  };
  AutoMovieRenderCollisionSource.bindJointedBody(model.object, {
    parts: hard.map(({ name }): THREE.Object3D => drawn(name)),
    exclusions: hard.flatMap((a, i): [THREE.Object3D, THREE.Object3D][] => hard.slice(i + 1)
      .filter(({ bone }): boolean => bone === a.bone)
      .map((b): [THREE.Object3D, THREE.Object3D] => [drawn(a.name), drawn(b.name)])),
    give: 0,
  });
}
