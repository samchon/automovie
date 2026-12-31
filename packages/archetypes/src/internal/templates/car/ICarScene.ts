import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartLight,
  IAutoMoviePartOutput,
  IAutoMoviePartPort,
  IAutoMoviePartUse,
  IAutoMovieRigChannel,
} from "@automovie/interface";

import type { Site } from "./Site";

export interface ICarScene {
  readonly uses: Record<string, IAutoMoviePartUse>;
  readonly joins: Record<string, IAutoMoviePartAssembly["joins"][string]>;
  readonly controls: Record<string, IAutoMoviePartAssembly.Control>;
  readonly sites: Record<string, IAutoMoviePartAssembly.IRef>;
  readonly ports: Record<string, IAutoMoviePartAssembly.IRef>;
  readonly bands: Record<string, IAutoMovieModelDeclaration.IBind<import("@automovie/interface").IAutoMoviePartBand, string>>;
  readonly channels: IAutoMovieModelDeclaration.IBind<IAutoMovieRigChannel, string>[];
  readonly couplings: IAutoMovieModelDeclaration.IBind<import("@automovie/interface").IAutoMovieModelCoupling, string>[];
  readonly lights: Record<string, IAutoMovieModelDeclaration.IBind<IAutoMoviePartLight, string>>;
  readonly outputs: IAutoMoviePartOutput[];
  readonly drawings: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>> | undefined;
  readonly framePorts: Record<string, Record<string, IAutoMoviePartPort>>;
  readonly frameSites: Record<string, Record<string, Site>>;
}
