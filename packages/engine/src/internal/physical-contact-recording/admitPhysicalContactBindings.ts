import type {
  IAutoMoviePhysicalContactBinding,
  IAutoMoviePhysicalPointBound,
  IAutoMoviePhysicalSimulationInput,
} from "@automovie/interface";

import {
  preparePhysicalContactBindingAdmission,
} from "../physical-contact-targets/preparePhysicalContactBindingAdmission";

export function admitPhysicalContactBindings(
  input: IAutoMoviePhysicalSimulationInput.IInput,
  body: IAutoMoviePhysicalSimulationInput.IBody,
  bindings: IAutoMoviePhysicalContactBinding[] | undefined,
  pointBounds?: IAutoMoviePhysicalPointBound[],
): void {
  const admission = preparePhysicalContactBindingAdmission(input.bodies);
  admission.forBody(body, !!(bindings?.length || pointBounds?.length))(
    bindings,
    pointBounds,
  );
}
