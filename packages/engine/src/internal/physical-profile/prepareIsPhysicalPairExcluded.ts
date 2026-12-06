import type {
  IAutoMovieContactReceipt,
  IAutoMoviePhysicalSimulationInput,
} from "@automovie/interface";

import type {
  IAutoMovieEnginePhysicalBinding,
} from "../../physics/IAutoMovieEnginePhysicalBinding";
import { isPhysicalProfilePairExcluded } from "./isPhysicalProfilePairExcluded";

export function prepareIsPhysicalPairExcluded(
  input: IAutoMoviePhysicalSimulationInput.IInput,
  bound: IAutoMovieEnginePhysicalBinding,
): (first: number, second: number) => boolean {
  const owners: readonly (
    | IAutoMoviePhysicalSimulationInput.IBody
    | undefined
  )[] = bound.colliders.map((identity) =>
    input.bodies.find(
      (body: (typeof input.bodies)[number]): boolean =>
        body.id === identity?.body,
    ),
  );
  return (first: number, second: number): boolean => {
  /*
   * Resolve only provider-declared overlapping pivot neighbours, never all self
   * contact.
   */
    const a: IAutoMovieContactReceipt["a"] | undefined =
    bound.colliders[first];
    const b: IAutoMovieContactReceipt["a"] | undefined =
    bound.colliders[second];
    return (
    !!a &&
    !!b &&
    a.body === b.body &&
    isPhysicalProfilePairExcluded(
      owners[first]!.profile,
      a.bone,
      b.bone,
    )
  );
  };
}
