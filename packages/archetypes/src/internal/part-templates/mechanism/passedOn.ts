import type { IAutoMoviePartAssembly, IAutoMoviePartUse } from "@automovie/interface";

import { AutoMovieArchetypePart as A } from "../../../models/core/AutoMovieArchetypePart";
import { forwarded } from "./forwarded";

/**
 * A thing that is one use of a part and publishes all that the part does under the same names.
 *
 * @param part The part, whose sizes may be named dimensions.
 * @param options What the use states over it, such as the draw of those dimensions.
 */
export function passedOn(
  part: IAutoMoviePartAssembly,
  options: Omit<IAutoMoviePartUse, "part">,
): IAutoMoviePartAssembly {
  return A.assemble({
    base: "drawn",
    uses: { drawn: A.use(part, options) },
    joins: {},
    ...forwarded("drawn", part),
  });
}
