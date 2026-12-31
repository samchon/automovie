import type { IAutoMovieTransform } from "@automovie/interface";

import type { ModelIssues } from "../model-runtime/ModelIssues";
import { invertFrame } from "../model-runtime/invertFrame";
import type { travelPlaces } from "../model-runtime/travelPlaces";
import { compose } from "../rigid-transforms/transform/compose";
import { buildPartFollowChain } from "./buildPartFollowChain";

/**
 * Lower one course copy's travel stations into a chain of +Y-aligned follower joints
 * (sliders and optional hinge) mounted on `rootLink`, plus their table coupling rows.
 *
 * @param hung Given for a copy that travels in the one before it: where that copy's frame lies in
 *   `rootLink`, and the frames of both at rest in the assembly.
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
  hung?: {
    readonly rootToMount: IAutoMovieTransform;
    readonly before: IAutoMovieTransform;
    readonly own: IAutoMovieTransform;
  },
): ReturnType<typeof buildPartFollowChain> {
  const chain: ReturnType<typeof buildPartFollowChain> = buildPartFollowChain(
    idPrefix, rootLink, places, still, by, closed, path, allocateLinkId,
    (reason) => {
      if (copyIndex === 0)
        issues.tell("model.assembly", "unsupported", path, reason, by);
    },
  );
  if (!hung) return chain;
  // The places are stated in the assembly at rest, and the first joint stands in a link that moves.
  const toLink: IAutoMovieTransform = compose(hung.rootToMount, invertFrame(hung.before));
  const [first, ...others] = chain.joints;
  if (!first) return { ...chain, rootToMount: compose(toLink, hung.own) };
  return {
    ...chain,
    // The joint turns about the pin at the end of the copy, and not about the frame of the copy.
    rootToMount: compose(
      chain.rootToMount, compose(invertFrame(places[still]!.frame), hung.own),
    ),
    joints: [{ ...first, restInParent: compose(toLink, first.restInParent) }, ...others],
  };
}
