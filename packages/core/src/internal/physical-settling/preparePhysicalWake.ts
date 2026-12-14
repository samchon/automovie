import type { IAutoMoviePhysicalSimulationInput } from "@automovie/interface";

import type { IPhysicalSettlingContext } from "./IPhysicalSettlingContext";
import type { IPhysicalWakeBody } from "./IPhysicalWakeBody";
import { preparePhysicalSettledRouse } from "./preparePhysicalSettledRouse";
import { preparePhysicalSettlingPassive } from "./preparePhysicalSettlingPassive";
import { preparePhysicalWakeStruck } from "./preparePhysicalWakeStruck";

/**
 * Prepare the waking before a substep's tracking of each settled body that
 * can no longer hold because of its own input: it stops being passive, or an
 * impulse strikes it this substep. It resumes from its held pose at rest.
 */
export function preparePhysicalWake(
  context: IPhysicalSettlingContext,
): (step: number, substep: number, t: number) => void {
  const { input, bound, membership }: IPhysicalSettlingContext = context;
  const bodies: IPhysicalWakeBody[] = input.bodies.map(
    (
      body: IAutoMoviePhysicalSimulationInput.IBody,
      at: number,
    ): IPhysicalWakeBody => ({
      passive: preparePhysicalSettlingPassive(context, body, at),
      struck: preparePhysicalWakeStruck(input, body),
      rouse: preparePhysicalSettledRouse(bound, membership, at),
    }),
  );
  return (step: number, substep: number, t: number): void => {
    for (const at of membership.owners()) {
      const body: IPhysicalWakeBody = bodies[at]!;
      if (!body.passive(step, t) || (substep === 1 && body.struck[step]!))
        body.rouse();
    }
  };
}
