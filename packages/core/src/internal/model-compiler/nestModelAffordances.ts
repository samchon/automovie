import type {
  IAutoMovieAffordance,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { prepareCompose } from "../rigid-transforms/rigidTransform/prepareCompose";
import type { IModelMember } from "./IModelMember";

/**
 * The joints and sites of a nested model in the enclosing one, every id under
 * the assembly's.
 *
 * @param carrier The joint that carries the whole assembly, which those that
 *   ride nothing then ride.
 */
export function nestModelAffordances(
  member: IModelMember,
  carrier: string | undefined,
): IAutoMovieAffordance[] {
  const compose: (local: IAutoMovieRigidTransform) => IAutoMovieRigidTransform =
    prepareCompose(member.frame!);
  function name(id: string): string {
    return `${member.id}/${id}`;
  }
  function names<T extends object>(table: T): T {
    return Object.fromEntries(
      Object.entries(table).map(([side, id]): [string, string] => [
        side,
        name(id as string),
      ]),
    ) as T;
  }
  return member.form!.nested!.model.affordances.map(
    (affordance: IAutoMovieAffordance): IAutoMovieAffordance => {
      const frame: IAutoMovieRigidTransform = compose({
        position: affordance.frame.translation,
        rotation: affordance.frame.rotation,
      });
      const rides: string | undefined =
        affordance.rides === undefined ? carrier : name(affordance.rides);
      return {
        ...affordance,
        id: name(affordance.id),
        frame: {
          translation: frame.position,
          rotation: frame.rotation,
          scale: { x: 1, y: 1, z: 1 },
        },
        ...(affordance.parts === undefined
          ? {}
          : { parts: affordance.parts.map(name) }),
        ...(affordance.materialPart === undefined
          ? {}
          : { materialPart: name(affordance.materialPart) }),
        ...(affordance.footrests === undefined
          ? {}
          : { footrests: names(affordance.footrests) }),
        ...(affordance.handholds === undefined
          ? {}
          : { handholds: names(affordance.handholds) }),
        ...(affordance.gate === undefined
          ? {}
          : { gate: name(affordance.gate) }),
        ...(affordance.follows === undefined
          ? {}
          : {
              follows: {
                ...affordance.follows,
                id: name(affordance.follows.id),
              },
            }),
        ...(rides === undefined ? {} : { rides }),
      };
    },
  );
}
