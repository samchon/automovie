import type {
  IPrepareSupportHeldFramesHeld,
} from "../../locomotion/IPrepareSupportHeldFramesHeld";
import type { IDatum } from "./IDatum";

/**
 * A held limb and the datum of a contact above the floor.
 */
export interface IHold {
  held: IPrepareSupportHeldFramesHeld;
  target: IDatum | undefined;
}
