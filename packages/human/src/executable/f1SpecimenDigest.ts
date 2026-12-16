import { prepareF1SpecimenDigest } from "./prepareF1SpecimenDigest";

/** Share the neutral assembly digest across captures in this process. */
export const f1SpecimenDigest: () => string = prepareF1SpecimenDigest();
