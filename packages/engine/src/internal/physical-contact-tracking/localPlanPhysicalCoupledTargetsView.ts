import type {
  IAutoMoviePoses,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { qualifyPlanPhysicalCoupledTargets } from "./qualifyPlanPhysicalCoupledTargets";

/**
 * Read one body's local bone view of the qualified world poses.
 */
export function localPlanPhysicalCoupledTargetsView(
  body: string,
  names: readonly string[],
): (poses: IAutoMoviePoses) => IAutoMoviePoses {
  const keys: string[] = names.map((bone: string): string =>
    qualifyPlanPhysicalCoupledTargets(body, bone),
  );
  return (poses: IAutoMoviePoses): IAutoMoviePoses =>
    Object.fromEntries(
      names.map(
        (bone: string, index: number): [string, IAutoMovieRigidTransform] => [
          bone,
          poses[keys[index]!]!,
        ],
      ),
    );
}
