import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanGuardFist } from "../../guard-pose/IHumanGuardFist";

/** A guarding fist's place from the face and the shoulder. */
export type IFist = (
  at: Pick<
    IHumanGuardFist,
    "jaw" | "outward" | "ear" | "shoulder" | "forward"
  >,
) => IAutoMovieVector3;
