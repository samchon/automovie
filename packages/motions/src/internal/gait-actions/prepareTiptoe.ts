import { compileGaitComposition } from "../motion-compiler/composition/compileGaitComposition";

export const prepareTiptoe: ReturnType<typeof compileGaitComposition> = compileGaitComposition(
  { family: "walk", decisive: "arrive" },
);
