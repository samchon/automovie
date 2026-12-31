import type { AutoMovieCompiler } from "../../AutoMovieCompiler";
import type { IServices } from "./IServices";
import type { ISession } from "./ISession";
import { composeSession } from "./composeSession";
import { modelProviders } from "./modelProviders";

/** Compose the default SDK with all installed generators. */
export function createSession(props: AutoMovieCompiler.IProps, services: IServices): ISession {
  return composeSession(props, services, modelProviders);
}
