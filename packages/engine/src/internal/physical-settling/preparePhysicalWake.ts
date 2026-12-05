import type { IAutoMoviePhysicalSimulationInput } from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import type { IPhysicalSettlingContext } from "./IPhysicalSettlingContext";
import { preparePhysicalSettledRouse } from "./preparePhysicalSettledRouse";
import { preparePhysicalSettlingPassive } from "./preparePhysicalSettlingPassive";

/**
 * Prepare the waking before a substep's tracking of each settled body that
 * can no longer hold because of its own input: it stops being passive, or an
 * impulse strikes it this substep. It resumes from its held pose at rest.
 */
export function preparePhysicalWake(
  context: IPhysicalSettlingContext,
): (step: number, substep: number, t: number) => void {
  const { input, bound, membership }: IPhysicalSettlingContext = context;
  const bodies: IWakeBody[] = input.bodies.map(
    (
      body: IAutoMoviePhysicalSimulationInput.IBody,
      at: number,
    ): IWakeBody => ({
      passive: preparePhysicalSettlingPassive(context, body, at),
      struck: prepareStruck(input, body),
      rouse: preparePhysicalSettledRouse(bound, membership, at),
    }),
  );
  return (step: number, substep: number, t: number): void => {
    for (const at of membership.owners()) {
      const body: IWakeBody = bodies[at]!;
      if (!body.passive(step, t) || (substep === 1 && body.struck[step]!))
        body.rouse();
    }
  };
}

/**
 * What decides one body's waking.
 */
interface IWakeBody {
  /** Whether the tracker leaves it to the solver. */
  passive: (step: number, t: number) => boolean;

  /** Whether an authored impulse strikes it, by output step. */
  struck: readonly boolean[];

  /** Return it to the solver. */
  rouse: () => void;
}

/**
 * Whether an authored nonzero impulse strikes the body, by output step.
 */
function prepareStruck(
  input: IAutoMoviePhysicalSimulationInput.IInput,
  body: IAutoMoviePhysicalSimulationInput.IBody,
): boolean[] {
  const steps: number[] = input.impulses
    .filter(
      (impulse: (typeof input.impulses)[number]): boolean =>
        impulse.body === body.id &&
        AutoMovieEngineVector3.length(impulse.impulse) > 0,
    )
    .map((impulse: (typeof input.impulses)[number]): number => impulse.step);
  return body.targets.map(
    (_: IAutoMoviePhysicalSimulationInput.ITarget, step: number): boolean =>
      steps.includes(step),
  );
}
