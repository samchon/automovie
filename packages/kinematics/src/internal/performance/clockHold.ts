import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionPerformance as Performance,
} from "@automovie/interface";

import type { IClockAttachment } from "./IClockAttachment";
import { wornOrigin } from "./wornOrigin";

/** Resolve a prop's initial placement authority. A missing grip or anchor is diagnosed with the props. */
export function clockHold(
  { held, worn, mounted, mate }: Context.IData<Pick<Performance.IProp, "held" | "worn" | "mounted" | "mate">>,
  sites: IClockAttachment["sites"],
): IClockAttachment["hold"] | undefined {
  if (held) {
    const grip = sites.find((site) => site.id === held.site);
    return grip &&
      { type: "grip", subject: held.subject, side: held.side, frame: grip.frame };
  }
  if (worn) {
    const { subject, bone, offset, anchor } = worn;
    if (anchor === undefined)
      return { type: "worn", subject, bone, frame: offset };
    const site = sites.find((item) => item.id === anchor);
    return site &&
      { type: "worn", subject, bone, frame: wornOrigin(offset, site.frame) };
  }
  if (mounted)
    return { type: "mounted", prop: mounted.prop, site: mounted.point, frame: mounted.offset };
  // A seated blade points down the mouth, half a turn about its +X.
  if (mate?.type === "socket") return { type: "mounted", prop: mate.carrier, site: mate.mouth,
    frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 1, y: 0, z: 0, w: 0 } } };
  return mate && { type: "fitted" };
}
