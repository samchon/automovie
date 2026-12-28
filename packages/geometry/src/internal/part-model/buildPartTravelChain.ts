import type { IAutoMoviePartCourse, IAutoMovieTransform } from "@automovie/interface";

import type { ModelIssues } from "../model-runtime/ModelIssues";
import { buildPartFollowChain } from "./buildPartFollowChain";

/**
 * Lower one course copy's travel stations into a chain of +Y-aligned follower joints
 * (sliders and optional hinge) mounted on `rootLink`, plus their table coupling rows.
 */
export function buildPartTravelChain(
  idPrefix: string,
  copyIndex: number,
  rootLink: string,
  stations: readonly { readonly steps: number; readonly frame: IAutoMovieTransform }[],
  travels: IAutoMoviePartCourse.ITravel,
  closed: boolean,
  path: readonly (string | number)[],
  allocateLinkId: (preferred: string) => string,
  issues: ModelIssues,
): ReturnType<typeof buildPartFollowChain> {
  const step: number = travels.step === "distance" ? 1 : travels.step;
  const places = stations.map(({ steps, frame }) => ({
    leader: steps * step,
    frame,
  }));
  let still: number = places.findIndex(({ leader }) => leader === 0);
  if (still < 0) still = 0;
  if (step < 0) {
    places.reverse();
    still = places.length - 1 - still;
  }
  return buildPartFollowChain(
    idPrefix, rootLink, places, still, travels.by, closed, path, allocateLinkId,
    (reason) => {
      if (copyIndex === 0)
        issues.tell("model.assembly", "unsupported", path, reason, travels.by);
    },
  );
}
