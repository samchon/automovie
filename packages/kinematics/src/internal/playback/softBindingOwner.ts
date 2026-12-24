import type { IAutoMovieSoftAnchorBinding } from "@automovie/interface";

/** The subject whose motion carries a bound particle. */
export function softBindingOwner(binding: IAutoMovieSoftAnchorBinding): string {
  switch (binding.kind) {
    case "node":
      return binding.node;
    case "actor-bone":
      return binding.actor;
    case "site":
      return binding.prop;
  }
}
