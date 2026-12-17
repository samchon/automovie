import { compileScoop } from "./compileScoop";

/** Apply the loaded-food event only when the optional mount admits it. */
export const prepareScoop: ReturnType<typeof compileScoop> = compileScoop();
