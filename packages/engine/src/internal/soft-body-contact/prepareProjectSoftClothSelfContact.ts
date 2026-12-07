import type { IAutoMovieProjectSoftClothSelfContact } from "@automovie/interface";

import { prepareSoftClothSelfContact } from "./prepareSoftClothSelfContact";

/** Prepare one cloth self-contact projection on a rectangular lattice. */
export function prepareProjectSoftClothSelfContact(
  props: Pick<
    IAutoMovieProjectSoftClothSelfContact.IProps,
    "columns" | "rows" | "thickness" | "friction"
  >,
): (
  moment: Pick<
    IAutoMovieProjectSoftClothSelfContact.IProps,
    "position" | "predicted" | "inverseMass"
  >,
) => IAutoMovieProjectSoftClothSelfContact.IResult {
  return prepareSoftClothSelfContact(props)();
}
