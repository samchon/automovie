import type { IPartPlace } from "./IPartPlace";
import type { IPartTread } from "./IPartTread";

/** A round surface of a member itself, laid in the model's rest frame with `+Y` along its axis. */
export interface IPartRoad
  extends Required<Pick<IPartPlace, "at" | "turn">>, Omit<IPartTread, "port"> {}
