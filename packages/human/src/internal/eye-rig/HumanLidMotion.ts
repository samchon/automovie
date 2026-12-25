import type { IHumanGazeChannel } from "./IHumanGazeChannel";
import type { IHumanLidChannel } from "./IHumanLidChannel";

/** A motion that carries one eye's lids. */
export type HumanLidMotion = IHumanLidChannel | IHumanGazeChannel;
