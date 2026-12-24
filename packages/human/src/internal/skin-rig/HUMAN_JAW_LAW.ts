import type { IHumanJawLaw } from "./IHumanJawLaw";

/**
 * The jaw's opening, side shifts and protrusion at weight 1.
 *
 * Derived: `convertHumanFaceLaws` fits the lower teeth's rigid motion under each
 * target by Horn's method. The opening leaves 0.40 mm, the others nothing. The
 * pivot is the opening's fixed point in the midsagittal plane, so an opening
 * has no slide. The side shifts are mirror images. The opening turns 20.7
 * degrees, two thirds of a full opening of 34 degrees in men and 32 in women.
 *
 * HM08's side shifts and protrusion do not turn the mandible. `guideHumanJaw`
 * gives the side shifts the turn about the near condyle that a real one has.
 *
 * @reference MakeHuman HM08, `faceunits01` targets `jawOpen`, `jawLeft`,
 *   `jawRight` and `jawForward`, CC0: the lower teeth's motion.
 * @reference Ferrario et al. 2005, doi:10.1016/j.archoralbio.2004.10.002: the
 *   full opening.
 */
export const HUMAN_JAW_LAW: IHumanJawLaw = {
  incisor: [22.154, -69.124],
  pivot: [-58.458, -44.195],
  channels: [
    { channel: "jawOpen", axis: [0, 0, -1], degrees: 20.701, slide: [0, 0, 0] },
    {
      channel: "jawLeft",
      axis: [0, 0, -1],
      degrees: 0,
      slide: [4.3, -0.8, -6.6],
    },
    {
      channel: "jawRight",
      axis: [0, 0, -1],
      degrees: 0,
      slide: [4.3, -0.8, 6.6],
    },
    {
      channel: "jawForward",
      axis: [0, 0, -1],
      degrees: 0,
      slide: [8.3, -1.5, 0],
    },
  ],
};
