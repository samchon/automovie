import type { IAutoMovieImplicitRegion } from "@automovie/interface";

import type { IHumanContactBakeContext } from "./IHumanContactBakeContext";
import type { IHumanContactFieldTask } from "./IHumanContactFieldTask";
import type { IHumanContactSampleRequest } from "./IHumanContactSampleRequest";
import type { IHumanContactSampleResult } from "./IHumanContactSampleResult";
import { createHumanContactBakeEvaluator } from "./createHumanContactBakeEvaluator";
import { evaluateHumanContactFieldTask } from "./evaluateHumanContactFieldTask";

/**
 * The parts of contact preparation that need nothing from each other.
 *
 * Each kind takes what its items share and answers one item at a time. Shared
 * data, items and answers are plain data, so another thread can do the same.
 */
export const HUMAN_CONTACT_WORK = {
  /** Fit the field of one region. */
  contactField:
    ({ positions, normals }: {
      readonly positions: ArrayLike<number>;
      readonly normals: ArrayLike<number>;
    }) =>
    (task: IHumanContactFieldTask): IAutoMovieImplicitRegion | null =>
      evaluateHumanContactFieldTask(positions, normals, task),

  /** Press the limbs of one hinge flat at one angle. */
  contactSample: (context: IHumanContactBakeContext) => {
    const evaluate: ReturnType<typeof createHumanContactBakeEvaluator> =
      createHumanContactBakeEvaluator(context);
    return (
      { job, angle }: IHumanContactSampleRequest,
    ): IHumanContactSampleResult => evaluate(job, angle);
  },
};
