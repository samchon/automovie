import type { IAutoMovieCompilerEnvironment } from "@automovie/interface";

import type { AutoMovieCompiler } from "./AutoMovieCompiler";
import { AutoMovieCompilerModule } from "./internal/session";

/** Compile environments in a standalone session or the supplied compiler's entry. */
export class AutoMovieCompilerEnvironment
  extends AutoMovieCompilerModule
  implements IAutoMovieCompilerEnvironment
{
  public constructor(props: AutoMovieCompiler.IProps | AutoMovieCompiler = {}) {
    super(props);
  }

  public get firstBlock(): IAutoMovieCompilerEnvironment["firstBlock"] {
    return this.services.environment.firstBlock;
  }

  public get firstTouch(): IAutoMovieCompilerEnvironment["firstTouch"] {
    return this.services.environment.firstTouch;
  }

  public get compile(): IAutoMovieCompilerEnvironment["compile"] {
    return this.services.environment.compile;
  }

  public get anchor(): IAutoMovieCompilerEnvironment["anchor"] {
    return this.services.environment.anchor;
  }

  public get ground(): IAutoMovieCompilerEnvironment["ground"] {
    return this.services.environment.ground;
  }

  public get supports(): IAutoMovieCompilerEnvironment["supports"] {
    return this.services.environment.supports;
  }

  public get walkable(): IAutoMovieCompilerEnvironment["walkable"] {
    return this.services.environment.walkable;
  }

  public get routeGraph(): IAutoMovieCompilerEnvironment["routeGraph"] {
    return this.services.environment.routeGraph;
  }

  public get route(): IAutoMovieCompilerEnvironment["route"] {
    return this.services.environment.route;
  }

  public get collisionWorld(): IAutoMovieCompilerEnvironment["collisionWorld"] {
    return this.services.environment.collisionWorld;
  }

  public get collisionWithin(): IAutoMovieCompilerEnvironment["collisionWithin"] {
    return this.services.environment.collisionWithin;
  }

  public get fixture(): IAutoMovieCompilerEnvironment["fixture"] {
    return this.services.environment.fixture;
  }

  public get track(): IAutoMovieCompilerEnvironment["track"] {
    return this.services.environment.track;
  }

  public get lights(): IAutoMovieCompilerEnvironment["lights"] {
    return this.services.environment.lights;
  }

  public get lightSets(): IAutoMovieCompilerEnvironment["lightSets"] {
    return this.services.environment.lightSets;
  }

  public get anchors(): IAutoMovieCompilerEnvironment["anchors"] {
    return this.services.environment.anchors;
  }

  public get architecture(): IAutoMovieCompilerEnvironment["architecture"] {
    return this.services.environment.architecture;
  }

  public get instances(): IAutoMovieCompilerEnvironment["instances"] {
    return this.services.environment.instances;
  }

  public get display(): IAutoMovieCompilerEnvironment["display"] {
    return this.services.environment.display;
  }

  public get roomFaces(): IAutoMovieCompilerEnvironment["roomFaces"] {
    return this.services.environment.roomFaces;
  }

  public get stations(): IAutoMovieCompilerEnvironment["stations"] {
    return this.services.environment.stations;
  }

  public get props(): IAutoMovieCompilerEnvironment["props"] {
    return this.services.environment.props;
  }

  public get mounts(): IAutoMovieCompilerEnvironment["mounts"] {
    return this.services.environment.mounts;
  }

  public get supportReport(): IAutoMovieCompilerEnvironment["supportReport"] {
    return this.services.environment.supportReport;
  }

  public get clearances(): IAutoMovieCompilerEnvironment["clearances"] {
    return this.services.environment.clearances;
  }

  public get prepare(): IAutoMovieCompilerEnvironment["prepare"] {
    return this.services.environment.prepare;
  }
}
