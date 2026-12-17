import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";

/** Compute a take or inspect a prepared performance. */
export type ITakeRequest =
  | IComputeTakeRequest
  | IVerdictsRequest;

export interface IComputeTakeRequest {
  /** Compute a composition's take. */
  kind: "take";
  /** The composition. */
  composition: IPlaygroundComposition;
  /** Frames a second of its track. */
  fps: number;
  /** Draw the SDK's failed performance value for authoring inspection. */
  preview?: boolean;
}

export interface IVerdictsRequest {
  /** Read every physical bound on a composition's performance. */
  kind: "verdicts";
  /** The composition to inspect. */
  composition: IPlaygroundComposition;
}
