import type {
  IAutoMovieAffordance,
  IAutoMovieVehicleOar,
} from "@automovie/interface";

/** Which joints and sites of a finished boat make one oar. */
export interface IHullOar<Link extends string> extends Pick<
  IAutoMovieVehicleOar<Link>,
  "sweep" | "dip" | "feather"
> {
  /** The grip's handle site. */
  handle: Link;

  /** The surface site on the blade's outer edge. */
  tip: Link;

  /** The blade's length along the loom, metres. */
  blade: number;
}

/** State one oar of a vehicle sheet from the finished boat's joints and sites. */
export function readHullOar<Link extends string>(
  hull: { affordance(id: Link): IAutoMovieAffordance<Link> },
  { handle, tip, blade, ...links }: IHullOar<Link>,
): IAutoMovieVehicleOar<Link> {
  const grip: IAutoMovieAffordance<Link> = hull.affordance(handle);
  const edge: IAutoMovieAffordance<Link> = hull.affordance(tip);
  return {
    ...links,
    lock: hull.affordance(links.dip).frame.translation,
    handle: grip.frame.translation,
    grip: grip.length!,
    blade: {
      tip: edge.frame.translation,
      length: blade,
      depth: edge.depth!,
      thickness: edge.width!,
    },
  };
}
