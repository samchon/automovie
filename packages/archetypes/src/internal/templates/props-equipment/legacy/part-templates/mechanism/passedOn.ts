import type { IAutoMoviePartAssembly, IAutoMoviePartUse } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../../../../primitives/assembly/AutoMovieArchetypePart";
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
  return AutoMovieArchetypePart.assemble({
    base: "drawn",
    uses: { drawn: AutoMovieArchetypePart.use(part, options) },
    joins: {},
    ...forwarded("drawn", part),
  });
}
