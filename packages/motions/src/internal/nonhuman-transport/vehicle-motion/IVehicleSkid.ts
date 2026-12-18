import type { IVehicleSlide } from "./IVehicleSlide";

/** A straight skid with the chassis aligned to the course. */
export interface IVehicleSkid<
  Link extends string,
> extends Omit<IVehicleSlide<Link>, "slide"> {
  /** The rear axle locks between these stations. */
  slide: Omit<IVehicleSlide<Link>["slide"], "angle">;
}
