import type { ModelIssues } from "../model-runtime/ModelIssues";
import type { travelPlaces } from "../model-runtime/travelPlaces";
import { buildPartFollowChain } from "./buildPartFollowChain";

/**
 * Lower one course copy's travel stations into a chain of +Y-aligned follower joints
 * (sliders and optional hinge) mounted on `rootLink`, plus their table coupling rows.
 */
export function buildPartTravelChain(
  idPrefix: string,
  copyIndex: number,
  rootLink: string,
  { places, still }: ReturnType<typeof travelPlaces>,
  by: string,
  closed: boolean,
  path: readonly (string | number)[],
  allocateLinkId: (preferred: string) => string,
  issues: ModelIssues,
): ReturnType<typeof buildPartFollowChain> {
  return buildPartFollowChain(
    idPrefix, rootLink, places, still, by, closed, path, allocateLinkId,
    (reason) => {
      if (copyIndex === 0)
        issues.tell("model.assembly", "unsupported", path, reason, by);
    },
  );
}
