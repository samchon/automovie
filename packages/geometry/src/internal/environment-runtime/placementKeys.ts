import type { IEnvironmentState } from "./IEnvironmentState";

/** Capture the ordered placement data that enters the layout digest. */
export function placementKeys(placements: IEnvironmentState["layout"]["placements"]) {
  return placements.map(({ model, ...rest }) => ({ ...rest, model: model?.key }));
}
