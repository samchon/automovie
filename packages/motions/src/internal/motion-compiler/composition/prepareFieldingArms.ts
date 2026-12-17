import { compileFieldingArms } from "./compileFieldingArms";

/** Fit the glove before the throwing hand on an admitted fielding stance. */
export const prepareFieldingArms: ReturnType<typeof compileFieldingArms> = compileFieldingArms();
