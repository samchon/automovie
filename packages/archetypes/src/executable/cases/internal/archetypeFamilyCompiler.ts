import { AutoMovieCompiler } from "@automovie/compiler";
import { afterAll } from "vitest";

/** Keep comparison reads in the test file's compiler session. */
export const archetypeFamilyCompiler = new AutoMovieCompiler();
afterAll((): void => archetypeFamilyCompiler.close());
