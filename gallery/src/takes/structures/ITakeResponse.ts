import type { IAutoMovieError, IAutoMovieResult } from "@automovie/interface";

import type { IPlaygroundRefusal } from "../../playground/structures/IPlaygroundRefusal";
import type { IPlaygroundVerdicts } from "../../playground/structures/IPlaygroundVerdicts";
import type { ITake } from "./ITake";

/** A computed take, verdict report, refusal or execution error. */
export type ITakeResponse =
  | ITakeReady
  | ITakeRefused
  | IVerdictsReady
  | ITakeError;

export interface ITakeReady {
  /** The composition's take. */
  kind: "take";
  /** The take. */
  take: ITake;
}

export interface ITakeRefused {
  /** The composition does not play as declared, in its plan or in a frame. */
  kind: "refusal";
  /** What is wrong, with every structured finding of the packages. */
  refusal: IPlaygroundRefusal;
  /** What can be drawn of it all the same, or null when nothing can. */
  value: ITake | null;
}

export interface IVerdictsReady {
  /** The result of a verdict request. */
  kind: "verdicts";
  /** The report and original findings. A refusal may retain a partial report. */
  verdicts: IAutoMovieResult<IPlaygroundVerdicts, IAutoMovieError, IPlaygroundVerdicts | null>;
}

export interface ITakeError {
  /** The request failed outside the packages' refusals. */
  kind: "error";
  /** The error's message. */
  message: string;
}
