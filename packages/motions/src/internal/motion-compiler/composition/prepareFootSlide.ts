import { compileFootSlide } from "./compileFootSlide";

/** Release the sliding foot's prior plant only after its replacement succeeds. */
export const prepareFootSlide: ReturnType<typeof compileFootSlide> = compileFootSlide();
