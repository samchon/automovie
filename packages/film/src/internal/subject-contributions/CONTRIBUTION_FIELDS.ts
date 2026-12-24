import type { IAutoMovieSubjectContribution } from "@automovie/interface";

/*
 * Every contribution field, typed as a complete record so the compiler refuses
 * a field of IAutoMovieSubjectContribution that the merge would leave
 * out, and one it does not declare. A subject also contributes what is not
 * drawn, such as routes, landmarks and clips, so this is more than its drawables.
 */
export const CONTRIBUTION_FIELDS: Record<keyof IAutoMovieSubjectContribution, true> = {
  models: true,
  set: true,
  builtEnvironments: true,
  provenance: true,
  fluidDomains: true,
  softBodyDomains: true,
  softFurnishings: true,
  plantingDomains: true,
  plantingClusters: true,
  plantingInstallations: true,
  serviceNetworks: true,
  waterFeatures: true,
  props: true,
  actors: true,
  clips: true,
  formationMotions: true,
  formationSlotMotions: true,
  effectCues: true,
  landmarks: true,
  routes: true,
  effectRecipes: true,
  effectZones: true,
  instanceSets: true,
};
