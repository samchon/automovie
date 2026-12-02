import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanCustodyWear,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionPropWearLink,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IHumanCustodyWorn } from "./IHumanCustodyWorn";

/*
 * The wearer and bone a worn prop rides: a link or a point along a link
 * names its bone, a site names a touch region, whose bone the wearer's body
 * surfaces give.
 *
 * Throws an `affordance` refusal on `target.on` when the region is not one
 * of the wearer's body regions.
 */
function humanCustodyWorn(
  context: IAutoMovieMotionHumanActionContext,
  destination: IAutoMovieMotionHumanCustodyWear,
): IHumanCustodyWorn {
  const wearer: string = destination.on.entity ?? context.subject;
  const body: IAutoMovieMotionHumanBody =
    wearer === context.subject
      ? context.body
      : context.performer(wearer).body;
  if (destination.on.type === "link" || destination.on.type === "segment")
    return { wearer, bone: destination.on.link as AutoMovieHumanoidBone };
  const regions: IAutoMovieMotionHumanBody["surfaces"]["regions"] =
    body.surfaces.regions;
  const region: AutoMovieHumanoidRegion = destination.on
    .site as AutoMovieHumanoidRegion;
  const found: { bone: AutoMovieHumanoidBone } | undefined = regions[region];
  if (found === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "target.on",
      value: destination.on.site,
      feasible: { kind: "alternatives", values: Object.keys(regions) },
      reason: `${wearer} has no body region named ${destination.on.site} to wear the prop on`,
      fix: "wear the prop on one of the wearer's body regions, or on a bone with a link",
    });
  return { wearer, bone: found.bone };
}

/*
 * The records a placement leaves from the ratio it lands at: a wear on its
 * bone (with its tie), a mount on its socket; a rest leaves the prop where it
 * was laid, so it leaves none.
 *
 * Throws the refusals of `humanCustodyWorn` and `humanCustodyLink`.
 */
export function prepareHumanCustodyPlaced(
  context: IAutoMovieMotionHumanActionContext,
  prop: string,
  destination: IAutoMovieMotionHumanCustody.IDestination,
  bond: IAutoMovieMotionHumanCustody.IBond | undefined,
): (
  ratio: number,
) => Pick<IAutoMovieMotionHumanPreparedPart, "wears" | "mounts"> {
  switch (destination.type) {
    case "rest":
      return () => ({ wears: [], mounts: [] });
    case "wear": {
      const wearing: IHumanCustodyWorn = humanCustodyWorn(context, destination);
      const tied: {
        wearer?: string;
        link?: IAutoMovieMotionPropWearLink;
      } = {
        ...(wearing.wearer === context.subject
          ? {}
          : { wearer: wearing.wearer }),
        ...(bond === undefined ? {} : { link: humanCustodyLink(bond) }),
      };
      return (ratio: number) => ({
        wears: [{ prop, bone: wearing.bone, start: ratio, ...tied }],
        mounts: [],
      });
    }
    case "mount":
      return (ratio: number) => ({
        wears: [],
        mounts: [
          {
            prop,
            onto: destination.entity,
            point: destination.site,
            start: ratio,
          },
        ],
      });
  }
}

/*
 * A slack tie from a worn prop, as the performance keeps it: to the
 * wearer's bone (a link target), to a prop's site (a chair's back rail) or
 * to a world point.
 *
 * Throws a `parameter` refusal on `bond.to` for any other frame.
 */
function humanCustodyLink(
  bond: IAutoMovieMotionHumanCustody.IBond,
): IAutoMovieMotionPropWearLink {
  const to: IAutoMovieMotionFrameTarget = bond.to;
  if (to.type === "link")
    return {
      type: "bone",
      bone: to.link as AutoMovieHumanoidBone,
      slack: bond.length,
    };
  if (to.type === "site" && to.entity !== undefined)
    return {
      type: "target",
      target: { kind: "prop", subject: to.entity, point: to.site },
      slack: bond.length,
    };
  if (to.type === "world")
    return {
      type: "target",
      target: { kind: "point", at: to.transform.position, frame: "world" },
      slack: bond.length,
    };
  throw new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis: "bond.to",
    value: to.type,
    feasible: { kind: "alternatives", values: ["link", "site", "world"] },
    reason: "a worn prop is tied to a bone, a prop's site or a world point",
    fix: "tie the prop to a bone with a link target, a prop's site or a world point",
  });
}
