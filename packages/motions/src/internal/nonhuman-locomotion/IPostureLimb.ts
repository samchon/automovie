import type { ILimbKey } from "./ILimbKey";
import type { PostureBend } from "./PostureBend";
import { prepareLeggedArticulationClosure } from "./leggedArticulation-operations/prepareLeggedArticulationClosure";

/**
 * One limb of a keyed legged posture: its links under a parent, keys, closed-form closure and optional bend.
 */
export interface IPostureLimb<Link extends string> {
  id: string;
  parent: Link;
  links: readonly Link[];
  keys: readonly ILimbKey[];
  close: ReturnType<typeof prepareLeggedArticulationClosure>;
  bend: PostureBend | null;
}
