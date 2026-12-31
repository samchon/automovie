import { AutoMovieCompiler } from "@automovie/compiler";
import { types } from "node:util";

/** Keep dependent reads live through each file's tests. */
let active: AutoMovieCompiler | undefined;

function current(): AutoMovieCompiler {
  return active ??= new AutoMovieCompiler({ capacity: 64 * 1024 * 1024, brands: types });
}

export const environmentCompiler = {
  get environment() { return current().environment; },
  get model() { return current().model; },
  get parts() { return current().parts; },
  close(): void {
    active?.close();
    active = undefined;
  },
};
