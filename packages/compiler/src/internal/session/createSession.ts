import type {
  IAutoMovieCompilerEnvironment,
  IAutoMovieCompilerFilm,
  IAutoMovieCompilerModel,
  IAutoMovieCompilerMotion,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
  IAutoMovieCompilerSelection,
  IAutoMovieCompilerStaging,
  IAutoMovieDeclaration,
} from "@automovie/interface";

import type { AutoMovieCompiler } from "../../AutoMovieCompiler";
import type { IAutoMovieCompilerPin, IAutoMovieCompilerStorage } from "../../session";
import { archive } from "../archive/archive";
import type { IBinding } from "../records/IBinding";
import type { IDatabase } from "../records/IDatabase";
import type { ISourcePin } from "../records/ISourcePin";
import { createDatabase } from "../records/createDatabase";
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
  let staging: ReturnType<IServices["staging"]> | undefined;
  let film: ReturnType<IServices["film"]> | undefined;
  const anatomyViews: WeakMap<IAutoMovieCompilerRequest, ReturnType<typeof anatomy>> = new WeakMap();
  function anatomy(request: IAutoMovieCompilerRequest): ReturnType<ReturnType<IServices["human"]>> {
    let bound: ReturnType<typeof anatomy> | undefined = anatomyViews.get(request);
    if (!bound) {
      bound = (human ??= services.human(registry))(request);
      anatomyViews.set(request, bound);
    }
    return bound;
  }
  function bind(run: IBinding): IView {
    let modelView: IAutoMovieCompilerModel | undefined;
    let environmentView: IAutoMovieCompilerEnvironment | undefined;
    let motionView: IAutoMovieCompilerMotion | undefined;
    let stagingView: IAutoMovieCompilerStaging | undefined;
    let filmView: IAutoMovieCompilerFilm | undefined;
    const view: IView = {
      get model(): IAutoMovieCompilerModel {
        modelView ??= (geometry ??= services.model(registry, anatomy))(view);
        return modelView;
      },
      get environment(): IAutoMovieCompilerEnvironment {
        environmentView ??= (environment ??= services.environment(registry))(view);
        return environmentView;
      },
      get motion(): IAutoMovieCompilerMotion {
        motionView ??= (motion ??= services.motion(registry))(view);
        return motionView;
      },
      get staging(): IAutoMovieCompilerStaging {
        stagingView ??= (staging ??= services.staging(registry, { database, identity: props.identity }))(view);
        return stagingView;
      },
      get film(): IAutoMovieCompilerFilm {
        filmView ??= (film ??= services.film(registry))(view);
        return filmView;
      },
      with(local: IAutoMovieDeclaration): IAutoMovieCompilerRequest {
        return bind(run.extend(local));
      },
      observe: run.observe,
      run,
    };
    run.setOwner(view);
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
      get staging(): IAutoMovieCompilerStaging { return view.staging; },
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
        : view.motion.author.prepare({ ...selection, target: "performance" }));
  }
  return {
    database,
    open: (entry: string): IView => bind(database.bind(entry, [])),
    pin,
    prepareSkin: prepareSkin(database),
    archive: persist,
  };
}
