import type { IPartComparison } from "./IPartComparison";
import type { IPartProducts } from "./IPartProducts";

/** The products in which two things differ, in the order of the comparison. */
export function listChangedProducts(comparison: IPartComparison): readonly (keyof IPartProducts)[] {
  return (Object.keys(comparison) as (keyof IPartProducts)[])
    .filter((product) => comparison[product].length > 0);
}
