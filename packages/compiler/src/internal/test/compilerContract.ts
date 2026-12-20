import type {
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieModelDeclaration,
  IAutoMovieMotionBinding,
  IAutoMovieMotionDefinition,
  IAutoMovieMotionPerformance,
  IAutoMovieSite,
} from "@automovie/interface";

import { AutoMovieCompiler } from "../../index";

/** No-emit consumer example. The test program checks this file without running it. */
declare const door: IAutoMovieModelDeclaration;
declare const stage: IAutoMovieEnvironmentDeclaration;
declare const program: IAutoMovieMotionDefinition;
declare const bindings: readonly IAutoMovieMotionBinding[];
declare const performance: IAutoMovieMotionPerformance;

const compiler = new AutoMovieCompiler();
const model = compiler.model.compile(door);
if (model.success) {
  const sites = compiler.model.product(model.value, { type: "sites" });
  if (sites.success) sites.value satisfies readonly IAutoMovieSite[];
  else sites.value satisfies null;
}

const plan = compiler.motion.program(program);
if (plan.success) plan.value.bind(bindings);

compiler.add(door);
compiler.add(stage);
const layout = compiler.environment.compile(stage.id);
if (layout.success) compiler.environment.anchor({
  environment: layout.value,
  path: ["west/door", "hinge"],
});
compiler.edit({ add: [program, performance], update: [door] });
const pin = compiler.pin();
const before = pin.motion.prepare(performance.id);
compiler.remove("model", door.id);
compiler.replace([]);
pin.release();
if (before.success) before.value.read({ filmSecond: 0 });
compiler.close();
