import type { IWalkReachGround } from "../walking-terrain/IWalkReachGround";

export type IWalkSwingPelvis = Pick<IWalkReachGround, "yaw" | "hips" | "pelvis">;
