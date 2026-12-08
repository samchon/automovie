import { prepareHumanFootOffset } from "../jump/prepareHumanFootOffset";

export interface IBearingFootPlantWindow {
  start: number;
  end: number;
  local: ReturnType<typeof prepareHumanFootOffset> | undefined;
}
