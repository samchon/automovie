import type {
  IAutoMovieCompilerEnvironment,
  IAutoMovieCompilerFilm,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerModel,
  IAutoMovieCompilerMotion,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
  IAutoMovieCompilerSelection,
  IAutoMovieDeclaration,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieCompiler } from "../../AutoMovieCompiler";
import type { IAutoMovieCompilerPin, IAutoMovieCompilerStorage } from "../../session";
import { archive } from "../archive/archive";
import { createDatabase, type IDatabase, type ISourcePin } from "../database";
import { finding } from "../diagnostics";
import { prepareSkin } from "../skin/prepareSkin";
import type { IServices } from "./IServices";
import type { ISession } from "./ISession";
import type { IView } from "./IView";

export function createSession(props: AutoMovieCompiler.IProps, services: IServices): ISession {
  const database: IDatabase = createDatabase(props);
  const registry: IAutoMovieCompilerRegistry = { register: database.register };
  let geometry: ReturnType<IServices["model"]> | undefined;
  let human: ReturnType<IServices["human"]> | undefined;
  let environment: ReturnType<IServices["environment"]> | undefined;
  let motion: ReturnType<IServices["motion"]> | undefined;
  let film: ReturnType<IServices["film"]> | undefined;
  function anatomy(request: IAutoMovieCompilerRequest): Pick<IAutoMovieCompilerModel, "product" | "encodeSkin"> {
    return (human ??= services.human(registry))(request);
  }
  function bind(source: string | ISourcePin, locals: readonly IAutoMovieDeclaration[]): IView {
    let modelView: IAutoMovieCompilerModel | undefined;
    let environmentView: IAutoMovieCompilerEnvironment | undefined;
    let motionView: IAutoMovieCompilerMotion | undefined;
    let filmView: IAutoMovieCompilerFilm | undefined;
    const view: IView = {
      get model(): IAutoMovieCompilerModel {
        return modelView ??= (geometry ??= services.model(registry, anatomy))(view);
      },
      get environment(): IAutoMovieCompilerEnvironment {
        return environmentView ??= (environment ??= services.environment(registry))(view);
      },
      get motion(): IAutoMovieCompilerMotion {
        return motionView ??= (motion ??= services.motion(registry))(view);
      },
      get film(): IAutoMovieCompilerFilm {
        return filmView ??= (film ??= services.film(registry))(view);
      },
      with(local: IAutoMovieDeclaration): IAutoMovieCompilerRequest {
        return bind(source, [...locals, local]);
      },
      run: database.bind(source, locals),
    };
    database.store.handles.add(view);
    return view;
  }
  function pin(entry: string): IAutoMovieCompilerPin {
    const source: ISourcePin = database.pin(entry);
    const view: IView = bind(source, []);
    return {
      get model(): IAutoMovieCompilerModel { return view.model; },
      get environment(): IAutoMovieCompilerEnvironment { return view.environment; },
      get motion(): IAutoMovieCompilerMotion { return view.motion; },
      get film(): IAutoMovieCompilerFilm { return view.film; },
      release: source.release,
    };
  }
  function persist(
    entry: string,
    view: IView,
    target: IAutoMovieCompilerSelection<"skin" | "performance">,
    storage: IAutoMovieCompilerStorage,
  ): ReturnType<AutoMovieCompiler["archive"]> {
    return archive(database, entry, props.identity, target, storage, (selection): IAutoMovieResult<unknown, IAutoMovieCompilerFinding, unknown> => {
      if (selection.target === "skin")
        return view.model.product({ ...selection, target: "skin" }, { type: "skin" });
      const result: ReturnType<IAutoMovieCompilerMotion["prepare"]> = view.motion.prepare({ ...selection, target: "performance" });
      if (result.success) return { success: true, value: result.value };
      return {
        success: false, value: null,
        errors: result.errors.map((error: IAutoMovieCompilerMotion.IFinding): IAutoMovieCompilerFinding =>
          error.domain === "compiler" ? error : finding(error.kind, error.segments, error.sources,
            error.value, error.expected, error.reason, error.fix)),
      };
    });
  }
  return { database, open: (entry: string): IView => bind(entry, []), pin, prepareSkin: prepareSkin(database), archive: persist };
}
