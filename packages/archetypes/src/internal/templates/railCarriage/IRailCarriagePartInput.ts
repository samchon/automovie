import type { IAutoMoviePartLeaf } from "@automovie/interface";

import type { IStandingFittings } from "../transport/vehicle-structures/IStandingFittings";
import type { E } from "./E";
import type { IRailCarriageBuild } from "./IRailCarriageBuild";
import type { RailCarriageColored } from "./RailCarriageColored";
import type { RailCarriageDoorwayId } from "./RailCarriageDoorwayId";

export interface IRailCarriagePartInput {
  readonly sizes?: "published" | "specimen";
  readonly seatHeight?: E;
  readonly principal?: RailCarriageDoorwayId;
  readonly build?: Readonly<Partial<IRailCarriageBuild>>;
  readonly colors?: Readonly<Partial<Record<RailCarriageColored, string>>>;
  readonly standingFittings?: IStandingFittings;
  readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
}
