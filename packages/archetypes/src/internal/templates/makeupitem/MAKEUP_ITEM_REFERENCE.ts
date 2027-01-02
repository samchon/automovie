import type { AutoMovieArchetypeMakeupItem } from "../../../templates/props/AutoMovieArchetypeMakeupItem";

export const MAKEUP_ITEM_REFERENCE: AutoMovieArchetypeMakeupItem.IReference = {
  makeupBrush: {
    handleLength: 0.133,
    handleDiameter: 0.012,
    ferruleLength: 0.027,
    ferruleDiameter: 0.012,
    bristleLength: 0.045,
    bristleDiameter: 0.03,
    mass: 0.0495,
  },
  mascaraTube: {
    tubeLength: 0.0725,
    tubeDiameter: 0.018,
    wallThickness: 0.0018,
    capLength: 0.035,
    capDiameter: 0.018,
    mass: 0.018,
  },
  mascaraWand: {
    tubeLength: 0.0725,
    wallThickness: 0.0018,
    capLength: 0.035,
    capDiameter: 0.018,
    stemLength: 0.042,
    stemDiameter: 0.0025,
    brushLength: 0.025,
    brushDiameter: 0.009,
    mass: 0.007,
  },
};
