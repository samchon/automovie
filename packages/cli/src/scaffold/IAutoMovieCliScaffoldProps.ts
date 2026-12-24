/** Choose the files and names of an installation. */
export type IAutoMovieCliScaffoldProps =
  | IAutoMovieCliScaffoldProps.IProduction
  | IAutoMovieCliScaffoldProps.IWorkspace
  | IAutoMovieCliScaffoldProps.IWorkspaceProduction;

/** The installation kinds. */
export namespace IAutoMovieCliScaffoldProps {
  /** A production that keeps its own instructions and catalogs. */
  export interface IProduction extends INames {
    /** Selects a standalone production. */
    kind: "production";
  }

  /** The root that productions share. */
  export interface IWorkspace extends INames {
    /** Selects a workspace root. */
    kind: "workspace";
  }

  /** A production that uses its workspace root's instructions and catalogs. */
  export interface IWorkspaceProduction extends INames {
    /** Selects a member of a workspace. */
    kind: "workspace-production";

    /** The member's path from the workspace root, with forward slashes. */
    member: string;
  }

  /** The two names an installation writes. */
  export interface INames {
    /** The `package.json` name, which npm must accept for a new package. */
    name: string;

    /** The README's heading, in any script. */
    title: string;
  }
}
