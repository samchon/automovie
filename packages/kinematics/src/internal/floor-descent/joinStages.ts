import type { IFloorBearing } from "./IFloorBearing";
import type { IFloorSpan } from "./IFloorSpan";
import type { IFloorStage } from "./IFloorStage";
import { bearsWeight } from "./bearsWeight";
import { leadingBearings } from "./leadingBearings";

/**
 * State what bears from one stage to the next.
 *
 * A part common to both bears through. Hands alone do not carry a body, so where
 * no other part is common, as from the back to a seat, the trunk and the shins of
 * the first stage bear until the second one lands. A foot that goes between its
 * sole and its toe turns about the toe all the way.
 */
export function joinStages(from: IFloorStage, to: IFloorStage): IFloorSpan {
  const common: readonly IFloorBearing[] = from.bearings.flatMap((item: IFloorBearing): IFloorBearing[] => {
    const next: IFloorBearing | undefined = to.bearings.find(({ part, fresh }: IFloorBearing): boolean => part === item.part && !fresh);
    return !next ? [] : [item.site.startsWith("sole") ? next : item];
  });
  const carried: boolean = common.some(({ part }: IFloorBearing): boolean => !part.endsWith("Hand"));
  if (carried) return { through: common, lead: leadingBearings(common), turning: false };
  const surface: readonly IFloorBearing[] = from.bearings.filter((item: IFloorBearing): boolean =>
    bearsWeight(item.part) || common.includes(item));
  return { through: surface.length ? surface : from.bearings, lead: [], turning: true };
}
