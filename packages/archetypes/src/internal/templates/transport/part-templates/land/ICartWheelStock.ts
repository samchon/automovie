import type { IPartSolid } from "../mechanism/IPartSolid";

/** What an axle and the tyres of its wheels are made of. */
export interface ICartWheelStock {
  readonly tyre: IPartSolid["material"];
  readonly axle: IPartSolid["material"];
}
