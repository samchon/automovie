import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type {
  IAutoMovieCorePhysicalBinding,
} from "../../physics/constraint/IAutoMovieCorePhysicalBinding";

/**
 * Prepare a bound world's scenes: one simultaneous native scene per controller
 * tick. A later ownership write refreshes only its body's changed transforms,
 * preserving snapshots already retained by fitted plans.
 * @returns The reader of the scene now, from the one read before, of every body
 * or of the one at a position in the input.
 */
export function prepareReadPhysicalScene(
  bound: IAutoMovieCorePhysicalBinding,
): (
  previous?: Readonly<
    Record<string, Readonly<Record<string, IAutoMovieRigidTransform>>>
  >,
  body?: number,
) => Record<string, Record<string, IAutoMovieRigidTransform>> {
  const every: number[] = [...bound.ids.keys()];
  return (
    previous?: Readonly<
      Record<string, Readonly<Record<string, IAutoMovieRigidTransform>>>
    >,
    body?: number,
  ): Record<string, Record<string, IAutoMovieRigidTransform>> => {
    let result: Record<
      string,
      Record<string, IAutoMovieRigidTransform>
    > = (previous as Record<
      string,
      Record<string, IAutoMovieRigidTransform>
    >) ?? Object.create(null);
    for (const at of body === undefined ? every : [body]) {
      const id: string = bound.ids[at]!;
      const prior: Record<string, IAutoMovieRigidTransform> | undefined =
        Object.hasOwn(result, id) ? result[id] : undefined;
      let current: Record<string, IAutoMovieRigidTransform> =
        prior ?? Object.create(null);
      let owned: boolean = prior === undefined;
      for (const [segment, rigid] of bound.segments[at]!.entries()) {
        const bone: string = bound.bones[at]![segment]!;
        const position: IAutoMovieRigidTransform["position"] =
          rigid.translation();
        const rotation: IAutoMovieRigidTransform["rotation"] = rigid.rotation();
        const before: IAutoMovieRigidTransform | undefined =
          Object.hasOwn(current, bone) ? current[bone] : undefined;
        if (
          before &&
          before.position.x === position.x &&
          before.position.y === position.y &&
          before.position.z === position.z &&
          before.rotation.x === rotation.x &&
          before.rotation.y === rotation.y &&
          before.rotation.z === rotation.z &&
          before.rotation.w === rotation.w
        )
          continue;
        if (!owned) {
          current = Object.assign(Object.create(null), current);
          owned = true;
        }
        current[bone] = { position, rotation };
      }
      if (current !== prior) {
        if (result === previous)
          result = Object.assign(Object.create(null), result);
        result[id] = current;
      }
    }
    return result;
  };
}
