import type { IWalk } from "./IWalk";

/** Height of the carrier over the ground. Its legs reach nine tenths of their length when they are upright. */
export function heightOfWalk({ legs: [leg] }: IWalk): number {
  return 0.9 * (leg!.upper + leg!.lower) - (leg!.sole?.y ?? 0) - leg!.hip.y;
}
