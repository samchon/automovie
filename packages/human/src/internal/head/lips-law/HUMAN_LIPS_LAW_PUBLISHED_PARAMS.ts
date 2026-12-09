import type { IHumanLipsLawParams } from "./IHumanLipsLawParams";

/**
 * Published population baseline for {@link IHumanLipsLawParams}.
 *
 * Basis: `Source` (half of the ~0.25 crista-philtri-to-mouth-width ratio from
 * FaceBase 3D Facial Norms and Jayaratne et al. 2013).
 */
export const HUMAN_LIPS_LAW_PUBLISHED_PARAMS: IHumanLipsLawParams = {
  crestShare: 0.125,
};
