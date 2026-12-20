import { AutoMovieCompiler } from "@automovie/compiler";
import { afterAll } from "vitest";

/** Keep one-shot environment publications live for the suite's dependent reads. */
export const environmentCompiler: AutoMovieCompiler = new AutoMovieCompiler();

afterAll((): void => environmentCompiler.close());
