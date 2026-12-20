import type {
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieHumanInput,
  IAutoMovieHumanSharedSkeleton,
  IAutoMovieModelDeclaration,
  IAutoMovieMotionBinding,
  IAutoMovieMotionDefinition,
  IAutoMovieMotionPerformance,
  IAutoMovieSite,
} from "@automovie/interface";

import { AutoMovieCompiler } from "../../index";

/** No-emit consumer example. The test program checks this file without running it. */
declare const door: IAutoMovieModelDeclaration;
declare const horse: IAutoMovieModelDeclaration;
declare const human: IAutoMovieHumanInput;
declare const stage: IAutoMovieEnvironmentDeclaration;
declare const program: IAutoMovieMotionDefinition;
declare const bindings: readonly IAutoMovieMotionBinding[];
declare const performance: IAutoMovieMotionPerformance;

const compiler = new AutoMovieCompiler();
const skeleton = compiler.model.product(human, { type: "skeleton" });
if (skeleton.success) skeleton.value satisfies IAutoMovieHumanSharedSkeleton;
compiler.model.product(human, { type: "sites" });
compiler.model.product(horse, { type: "sites" });
compiler.model.product(door, { type: "drivenParts" });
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
if (layout.success) compiler.environment.anchor({
  environment: layout.value,
  path: ["east/door", "hinge"],
});
compiler.edit({ add: [program, performance], update: [door] });
const pin = compiler.pin();
const before = pin.motion.prepare(performance.id);
compiler.remove("model", door.id);
compiler.replace([]);
pin.release();
if (before.success) before.value.read({ filmSecond: 0 });
const location = { file: "starter.ts", line: 1, column: 1 };
const film = compiler.film.prepare({
  type: "sequence",
  id: "starter",
  location,
  name: null,
  rate: { numerator: 30, denominator: 1 },
  entries: [{
    type: "gap",
    id: "leader",
    location,
    frames: 450,
    filler: { r: 0, g: 0, b: 0, a: null, hex: null },
  }],
});
if (film.success) {
  const frame = film.value.read(0);
  if (frame.success && frame.value.picture.type === "blend") {
    frame.value.picture.incoming.view.shotSecond satisfies number;
    frame.value.picture.outgoing.view.performance.filmSecond satisfies number;
  }
  film.value.present(film.value.duration, "left");
}
compiler.close();
