import type { IAutoMovieModelDeclaration } from "@automovie/interface";

/**
 * The declared parts, connections, joints and sites of a mechanism that several
 * guns carry.
 *
 * @template Id The mechanism's joint and site ids.
 */
export type IFirearmMechanism<Id extends string> = Required<
  Pick<
    IAutoMovieModelDeclaration<Id>,
    "parts" | "connections" | "joints" | "sites"
  >
>;
