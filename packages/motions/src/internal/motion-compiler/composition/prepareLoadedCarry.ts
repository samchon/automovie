import { compileLoadedCarry } from "./compileLoadedCarry";

/** Resolve the loaded reach after support and publish both the fit and its authored defaults. */
export const prepareLoadedCarry: ReturnType<typeof compileLoadedCarry> = compileLoadedCarry();
