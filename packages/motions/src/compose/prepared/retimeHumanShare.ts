import type { IHumanRetiming } from "./IHumanRetiming";

/*
 * A share of the motion a part was prepared in, as the share of the motion it
 * now lies in that falls at the retimed second.
 */
export function retimeHumanShare(
  share: number,
  retiming: IHumanRetiming,
): number {
  return (
    (retiming.offset + retiming.scale * share * retiming.from) / retiming.to
  );
}
