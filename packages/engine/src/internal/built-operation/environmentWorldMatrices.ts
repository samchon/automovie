import type {
  IAutoMovieBuiltElement,
  IAutoMovieBuiltEnvironment,
} from "@automovie/interface";
import { compose } from "../matrix/matrix4/compose";
import { multiply } from "../matrix/matrix4/multiply";
import { operationDeltas } from "./operationDeltas";

export function environmentWorldMatrices(
  environment: IAutoMovieBuiltEnvironment,
  stateId?: IAutoMovieBuiltEnvironment.StateSelection,
): number[][] {
  const matrices: number[][] = [];
  const joints: (number[] | undefined)[] = operationDeltas(
    environment,
    stateId,
  );
  function read(place: number): number[] {
    const cached: number[] | undefined = matrices[place];
    if (cached !== undefined) return cached;
    const element: IAutoMovieBuiltElement = environment.elements[place]!;
    const rest: number[] = compose(
      element.transform.translation,
      element.transform.rotation,
      element.transform.scale,
    );
    const joint: number[] | undefined = joints[place];
    const local: number[] =
      joint === undefined
        ? rest
        : multiply(rest, joint);
    const world: number[] =
      element.parent === null
        ? local
        : multiply(
            read(
              environment.elements.findIndex(
                (candidate: IAutoMovieBuiltElement): boolean =>
                  candidate.id === element.parent,
              ),
            ),
            local,
          );
    matrices[place] = world;
    return world;
  }
  environment.elements.forEach(
    (_: IAutoMovieBuiltElement, place: number): number[] => read(place),
  );
  return matrices;
}
