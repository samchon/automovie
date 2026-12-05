/**
 * The limp (provisional): the slow walk's Froude number, the step as a share
 * of the walking step, and the share by which a step standing on the spared
 * leg is cut short and the next drawn out. A normal stance takes about 60 %
 * of the stride and a painful one less (Perry and Burnfield 2010); the size
 * of the asymmetry awaits a measured cohort.
 */
export const HUMAN_GAIT_LIMP: Readonly<ILIMPItem> = {
  froude: 0.12,
  step: 0.85,
  share: 0.15,
};

/**
 * The record of `ILIMPItem`'s site.
 */
type ILIMPItem = { froude: number; step: number; share: number };
