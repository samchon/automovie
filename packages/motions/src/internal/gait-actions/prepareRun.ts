import { compileGaitComposition } from "../motion-compiler/composition/compileGaitComposition";

export const prepareRun: ReturnType<typeof compileGaitComposition> = compileGaitComposition(
  {},
);
