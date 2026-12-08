import type { IAutoMovieScanJointRom } from "@automovie/interface";

export type IRomReport = (
  part: IAutoMovieScanJointRom.Part,
  actual: number,
  overshoot: number,
) => void;
