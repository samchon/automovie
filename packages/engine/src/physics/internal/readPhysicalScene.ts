import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type {
  IAutoMovieEnginePhysicalBinding,
} from "../IAutoMovieEnginePhysicalBinding";

/*
 * Own one simultaneous native scene per controller tick. A later ownership
 * write refreshes only its body's changed transforms, preserving snapshots
 * already retained by fitted plans.
 */
export function readPhysicalScene(
  bound: IAutoMovieEnginePhysicalBinding,
  previous?: Readonly<
    Record<string, Readonly<Record<string, IAutoMovieRigidTransform>>>
  >,
  body?: string,
): Record<string, Record<string, IAutoMovieRigidTransform>> {
  let result: Record<
    string,
    Record<string, IAutoMovieRigidTransform>
  > = (previous as Record<string, Record<string, IAutoMovieRigidTransform>>) ??
  {};
  for (const [at, segments] of bound.segments.entries()) {
    const id: string = bound.ids[at]!;
    if (body !== undefined && id !== body) continue;
    let current: Record<string, IAutoMovieRigidTransform> =
      result[id] ?? {};
    let owned: boolean = previous === undefined || result[id] === undefined;
    for (const [segment, rigid] of segments.entries()) {
      const bone: string = bound.bones[at]![segment]!;
      const position: IAutoMovieRigidTransform["position"] =
        rigid.translation();
      const rotation: IAutoMovieRigidTransform["rotation"] = rigid.rotation();
      const before: IAutoMovieRigidTransform | undefined = current[bone];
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
        current = { ...current };
        owned = true;
      }
      current[bone] = { position, rotation };
    }
    if (current !== result[id]) {
      if (result === previous) result = { ...result };
      result[id] = current;
    }
  }
  return result;
}
