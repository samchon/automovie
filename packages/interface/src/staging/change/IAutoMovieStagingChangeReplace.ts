import type { IAutoMovieCompilerNode } from "../../compiler/IAutoMovieCompilerNode";
import type { IAutoMovieFrameReference } from "../term/IAutoMovieFrameReference";
import type { IAutoMovieInstantReference } from "../term/IAutoMovieInstantReference";

/**
 * Bodies that end and others that begin in their place at one moment, such as
 * one that breaks, is cut or is poured.
 *
 * Mass, momentum and place are handed over. A sum that differs is reported.
 *
 * A coordinate that has the same id, axis, unit and motion in the rig that ends and in the one
 * that begins keeps its value and its rate, so a body that goes on in another form goes on in
 * its pose. Every other coordinate begins at its rest value and stands still.
 * When several bodies end, the one counts whose frame the new body stands at.
 */
export interface IAutoMovieStagingChangeReplace extends IAutoMovieCompilerNode {
  /** The variant. */
  readonly type: "replace";

  /** When. */
  readonly at: IAutoMovieInstantReference;

  /** Bodies that cease to exist. */
  readonly ends: readonly string[];

  /** Bodies that begin, each at a frame of one that ends. */
  readonly begins: readonly IAutoMovieStagingChangeReplace.IBegin[];
}
export namespace IAutoMovieStagingChangeReplace {
  /** A body that begins. */
  export interface IBegin {
    /** The body. Its own `start` and `exists` are absent. */
    readonly body: string;

    /** The frame of an ending body where its root stands at that moment. */
    readonly at: IAutoMovieFrameReference;
  }
}
