import type { AutoMovieKinematicsConditionJudging } from "../../services/AutoMovieKinematicsConditionJudging";
import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import { createContext } from "../motion-measuring/createContext";
import { judgeCondition } from "./judgeCondition";

/** Share a motion reading only within one decision and its current schedule. */
export function prepareConditionJudge(): typeof AutoMovieKinematicsConditionJudging.judge {
  let context: IMeasureContext | undefined;
  const contextOf = (props: AutoMovieKinematicsConditionJudging.IProps): IMeasureContext => {
    if (!context || context.staging !== props.staging || context.motion !== props.motion ||
      context.schedule !== props.schedule || context.tracks !== props.tracks)
      context = createContext(props, null);
    return context;
  };
  return (props) => judgeCondition(props, contextOf);
}
