import type { ILimbKey } from "./ILimbKey";
import type { PostureBend } from "./PostureBend";
import { prepareLeggedArticulationClosure } from "./leggedArticulation";

export interface IPostureLimb<Link extends string> {
  id: string;
  parent: Link;
  links: readonly Link[];
  keys: readonly ILimbKey[];
  close: ReturnType<typeof prepareLeggedArticulationClosure>;
  bend: PostureBend | null;
}
