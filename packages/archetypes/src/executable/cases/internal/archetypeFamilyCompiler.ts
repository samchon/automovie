import { AutoMovieCompilerModel } from "@automovie/compiler";
import { afterAll, onTestFinished, TestRunner } from "vitest";

let model: AutoMovieCompilerModel | undefined;

/**
 * Vitest shares this module across serial files. A fixture built during
 * collection lives through its suite. A test that builds its own fixture
 * releases the session after its last comparison, including on failure.
 */
export const archetypeFamilyCompiler = {
  get model(): AutoMovieCompilerModel {
    if (!model) {
      const release = TestRunner.getCurrentTest() ? onTestFinished : afterAll;
      release((): void => {
        model?.close();
        model = undefined;
      });
      model = new AutoMovieCompilerModel();
    }
    return model;
  },
};
