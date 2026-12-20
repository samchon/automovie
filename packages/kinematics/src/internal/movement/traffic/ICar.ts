import type { ITail } from "./ITail";
import type { ITrafficChange } from "./ITrafficChange";
import type { ITrafficEvent } from "./ITrafficEvent";
import type { ITrafficKey } from "./ITrafficKey";
import type { ITrafficVehicle } from "./ITrafficVehicle";

export interface ICar {
  readonly id: number;
  readonly data: ITrafficVehicle;
  readonly keys: ITrafficKey[];
  readonly events: ITrafficEvent[];
  lane: number;
  distance: number;
  speed: number;
  routeIndex: number;
  tails: ITail[];
  change: ITrafficChange | undefined;
  braking: boolean;
  left: boolean;
}
