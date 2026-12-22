import type { IBodyPin } from "../body-solve/IBodyPin";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import type { IStrikeLocator } from "./IStrikeLocator";

/** The path of a striking part: the goal of the limb that ends at it, or a pin of its bone. */
export type IStrikeTrack = { readonly point: NonNullable<IStrikeLocator["point"]> } & (
  | { readonly type: "goal"; readonly track: IGoalTrack }
  | { readonly type: "pin"; readonly pin: IBodyPin });
