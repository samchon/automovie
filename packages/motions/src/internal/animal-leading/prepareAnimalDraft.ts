import { AutoMovieCoreEntity } from "@automovie/core";
import type {
  IAutoMovieMotionAnimalDraft,
  IAutoMovieMotionError,
  IAutoMovieMotionLegged,
  IAutoMovieMotionVehicleDrive,
} from "@automovie/interface";

import { AutoMovieMotionVehicle } from "../../primitives/entity/vehicle/AutoMovieMotionVehicle";
import { AutoMovieMotionLegged } from "../../primitives/legged/quadruped/AutoMovieMotionLegged";
import { refuseVehicleDrive } from "../nonhuman-transport/refuseVehicleDrive";
import type { VehicleDriveRefusal } from "../nonhuman-transport/VehicleDriveRefusal";

/** Route the original moving hitch into the cart's tow planner. */
export function prepareAnimalDraft<
  Gait extends string,
  Effector extends string,
  Animal extends string,
  Cart extends string,
>(
  props: IAutoMovieMotionAnimalDraft.IProps<Gait, Effector, Animal, Cart>,
): IAutoMovieMotionAnimalDraft.IResult<Gait, Effector, Animal, Cart> {
  const moved: IAutoMovieMotionLegged.IMoveResult<Gait, Effector, Animal> =
    AutoMovieMotionLegged.move(props.animal);
  if (!props.animal.entity.sites.some(
    ({ id }): boolean => id === props.cart.site,
  )) {
    const refused: VehicleDriveRefusal = refuseVehicleDrive(
      "cart.site",
      props.cart.site,
      "the draft animal declares no such hitch",
      "name a hitch site on the animal's rig",
    );
    return {
      success: false,
      value: moved.success ? { animal: moved.value, cart: null } : null,
      errors: [...(moved.success ? [] : moved.errors), ...refused.errors],
      ...(moved.warnings === undefined ? {} : { warnings: moved.warnings }),
    };
  }
  if (!moved.success) return moved;
  const animal = moved.value;
  const { plan } = animal;
  const cart: IAutoMovieMotionVehicleDrive.IResult<Cart> =
    AutoMovieMotionVehicle.tow({
      ...props.cart,
      leader: AutoMovieCoreEntity.prepareReader(plan),
      start: plan.start,
      end: plan.end,
    });
  const warnings: readonly (IAutoMovieMotionError | IAutoMovieMotionVehicleDrive.IError)[] = [
    ...(moved.warnings ?? []),
    ...(cart.warnings ?? []),
  ];
  const notes = warnings.length === 0 ? {} : { warnings };
  return cart.success
    ? { success: true, value: { animal, cart: cart.value }, ...notes }
    : {
        success: false,
        value: { animal, cart: cart.value },
        errors: cart.errors,
        ...notes,
      };
}
