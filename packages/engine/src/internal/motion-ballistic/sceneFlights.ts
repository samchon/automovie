import type { AutoMovieEngineMotionBallistic } from "../../motion/AutoMovieEngineMotionBallistic";
import type { ISceneFlightData } from "./ISceneFlightData";

export const sceneFlights: WeakMap<AutoMovieEngineMotionBallistic.ISceneFlight, ISceneFlightData> = new WeakMap();
