import type { IAutoMovieModelOption } from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";
import type { IQuadrupedProportionsHead } from "./IQuadrupedProportionsHead";

/** The head's rest span when the nose is given by offsets from the poll. */
export function noseMeasures(
  { nose }: Readonly<IQuadrupedProportionsHead>,
): NonNullable<IAutoMovieModelOption["laws"]> {
  if ("length" in nose) return {};
  const height = { dimension: "withersHeight" } as const;
  return {
    noseDrop: scaled(nose.drop, height),
    noseAhead: scaled(nose.ahead, height),
    noseLength: { type: "distance", offsets: ["noseDrop", "noseAhead"] },
  };
}
