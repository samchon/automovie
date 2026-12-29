import type { IEnvironmentLinkState } from "./IEnvironmentLinkState";
import type { IEnvironmentSpaceGraph } from "./IEnvironmentSpaceGraph";
import type { IInterSpaceLinkSpec } from "./IInterSpaceLinkSpec";
import type { IJoinedRouteBody } from "./IJoinedRouteBody";
import type { IJoinedRouteGraph } from "./IJoinedRouteGraph";
import { prepareJoinedEnvironmentLinks } from "./prepareJoinedEnvironmentLinks";

/**
 * Join route graphs of separately declared used space occurrences at one instant (#8813).
 *
 * Delegates to {@link prepareJoinedEnvironmentLinks} so static portal qualification,
 * exact inclusive semantic limits (no blanket epsilon), and declaration-order refusals
 * have one single owner. Callers evaluating multiple instants should prepare once with
 * {@link prepareJoinedEnvironmentLinks}.
 */
export function joinEnvironmentLinks(props: {
  readonly spaces: readonly IEnvironmentSpaceGraph[];
  readonly links: readonly IInterSpaceLinkSpec[];
  readonly state: IEnvironmentLinkState;
  readonly body?: IJoinedRouteBody;
}): IJoinedRouteGraph {
  return prepareJoinedEnvironmentLinks({
    spaces: props.spaces,
    links: props.links,
    ...(props.body === undefined ? {} : { body: props.body }),
  }).at(props.state);
}
