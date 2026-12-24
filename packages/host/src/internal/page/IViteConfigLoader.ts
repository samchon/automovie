/** The part of the production's `vite` that finds and loads its configuration. */
export interface IViteConfigLoader {
  loadConfigFromFile(
    env: IViteConfigLoader.IEnvironment,
    file: undefined,
    root: string,
  ): Promise<IViteConfigLoader.ILoaded | null>;
}
export namespace IViteConfigLoader {
  /** The command and mode a configuration function receives. */
  export interface IEnvironment {
    command: "serve";
    mode: string;
  }

  /** The configuration file Vite found. */
  export interface ILoaded {
    /** Absolute path of the file. */
    path: string;
  }
}
