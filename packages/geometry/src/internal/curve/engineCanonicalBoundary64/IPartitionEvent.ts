import type { IPartitionUseWalk } from "./IPartitionUseWalk";

export interface IPartitionEvent {
  add: IPartitionUseWalk[];
  remove: string[];
}
