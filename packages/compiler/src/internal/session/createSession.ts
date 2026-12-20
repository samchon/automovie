import type {
  IAutoMovieCompilerEnvironment,
  IAutoMovieCompilerFilm,
  IAutoMovieCompilerModel,
  IAutoMovieCompilerMotion,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
  IAutoMovieCompilerSelection,
  IAutoMovieDeclaration,
} from "@automovie/interface";

import type { AutoMovieCompiler } from "../../AutoMovieCompiler";
import type { IAutoMovieCompilerPin, IAutoMovieCompilerStorage } from "../../session";
import { archive } from "../archive/archive";
import { createDatabase, type IBinding, type IDatabase, type ISourcePin } from "../database";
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
    let bound: Pick<IAutoMovieCompilerModel, "product" | "encodeSkin"> | undefined;
    function resolve(): Pick<IAutoMovieCompilerModel, "product" | "encodeSkin"> {
      return bound ??= (human ??= services.human(registry))(request);
    }
    return {
      get product(): IAutoMovieCompilerModel["product"] { return resolve().product; },
      get encodeSkin(): IAutoMovieCompilerModel["encodeSkin"] { return resolve().encodeSkin; },
    };
  }
  function bind(run: IBinding): IView {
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
        return bind(run.extend(local));
      },
      run,
    };
    database.store.handles.add(view);
    return view;
  }
  function pin(entry: string): IAutoMovieCompilerPin {
    const source: ISourcePin = database.pin(entry);
    const view: IView = bind(database.bind(source, []));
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
  ): ReturnType<typeof archive> {
    return archive(database, entry, props.identity, target, storage, (selection) =>
      selection.target === "skin"
        ? view.model.product({ ...selection, target: "skin" }, { type: "skin" })
        : view.motion.prepare({ ...selection, target: "performance" }));
  }
  return {
    database,
    open: (entry: string): IView => bind(database.bind(entry, [])),
    pin,
    prepareSkin: prepareSkin(database),
    archive: persist,
  };
}
