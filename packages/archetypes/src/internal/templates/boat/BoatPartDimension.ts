import type { BoatDimension } from "./BoatDimension";

export type BoatPartDimension = Exclude<BoatDimension, "thwarts">;
