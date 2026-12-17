import { AutoMovieCoreEntity } from "@automovie/core";
import type {
  IAutoMovieMotionAnimalDraft,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionEntityReader,
  IAutoMovieMotionError,
  IAutoMovieMotionLegged,
  IAutoMovieMotionLeggedMoved,
  IAutoMovieMotionVehicleDrive,
} from "@automovie/interface";

import { AutoMovieMotionVehicle } from "../../primitives/entity/vehicle/AutoMovieMotionVehicle";
import type { VehicleDriveRefusal } from "../nonhuman-transport/VehicleDriveRefusal";
import { refuseVehicleDrive } from "../nonhuman-transport/refuseVehicleDrive";

/**
 * Follow the animal's posed hitch for the prescribed course. A cart-only
 * edit can reuse the animal plan. Hitch admission still runs on a refused
 * movement so the two findings retain their original order.
 */
export function finishAnimalDraft<
  Gait extends string,
  Effector extends string,
  Animal extends string,
  Cart extends string,
>(
  support: Pick<IAutoMovieMotionLegged.IMove<Gait, Effector, Animal, string>, "entity">,
  moved: IAutoMovieMotionLegged.IMoveResult<Gait, Effector, Animal>,
  props: Pick<IAutoMovieMotionAnimalDraft.IProps<Gait, Effector, Animal, Cart>, "cart">,
  prepare?: (
    plan: IAutoMovieMotionEntityPlan<Animal>,
  ) => IAutoMovieMotionEntityReader | undefined,
): IAutoMovieMotionAnimalDraft.IResult<Gait, Effector, Animal, Cart> {
  if (!support.entity.sites.some(
    (site: (typeof support.entity.sites)[number]): boolean => site.id === props.cart.site,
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
  const animal: IAutoMovieMotionLeggedMoved<Gait, Effector, Animal> = moved.value;
  const { plan }: typeof animal = animal;
  const cart: IAutoMovieMotionVehicleDrive.IResult<Cart> = AutoMovieMotionVehicle.tow(
    {
      ...props.cart,
      leader: prepare?.(plan) ?? AutoMovieCoreEntity.prepareReader(plan),
      start: plan.start,
      end: plan.end,
    },
  );
  const warnings: readonly (IAutoMovieMotionError | IAutoMovieMotionVehicleDrive.IError)[] = [
    ...(moved.warnings ?? []),
    ...(cart.warnings ?? []),
  ];
  const notes: Pick<IAutoMovieMotionAnimalDraft.IResult<Gait, Effector, Animal, Cart>, "warnings"> = warnings.length === 0
    ? {}
    : { warnings };
  return cart.success
    ? { success: true, value: { animal, cart: cart.value }, ...notes }
    : {
        success: false,
        value: { animal, cart: cart.value },
        errors: cart.errors,
        ...notes,
      };
}
