import type {
  IAutoMovieConstructionChartPoint,
  IAutoMovieConstructionPortLoop,
} from "@automovie/interface";

/** Generated armscye contact loop, chart seeds, gap bound, and faired stations. */
export interface IHumanArmscyeContact {
  /** Closed star-shaped contact loop on the trunk chart. */
  readonly loop: IAutoMovieConstructionPortLoop;
  /** Arm chart seed at clock 0 (station in metres, phase in radians). */
  readonly part: IAutoMovieConstructionChartPoint;
  /** Trunk chart seed at clock 0 (station in metres, phase in radians). */
  readonly host: IAutoMovieConstructionChartPoint;
  /** Maximum Euclidean gap between the arm and trunk skins along the loop, mm. */
  readonly gap: number;
  /** Faired contact station along the arm path at each sampled arm phase, mm. */
  readonly stations: number[];
}
