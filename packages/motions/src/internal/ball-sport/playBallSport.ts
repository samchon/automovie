import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBallSport,
} from "@automovie/interface";

import { AutoMovieMotionHumanCourt } from "../../templates/activity/sport/AutoMovieMotionHumanCourt";
import { playHighHandContest } from "../court-basketball/playHighHandContest";
import type { performLayered } from "../layered-action/performLayered";
import { playCourtStroke } from "../racket-stroke/playCourtStroke";
import { playCourtBall } from "./playCourtBall";
import { playTeamSkill } from "./playTeamSkill";

/** Perform the team ball skill its kind names. */
export function playBallSport(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanBallSport.IParams>,
): ReturnType<typeof performLayered> {
  const p: IAutoMovieMotionHumanBallSport.IParams = context.params;
  switch (p.kind) {
    case "chestPass":
      return AutoMovieMotionHumanCourt.chestPass({ ...context, params: p });
    case "dribbleRelease":
      return playCourtBall(context, p);
    case "bouncePass":
    case "setShot":
    case "handballThrow":
      return playCourtBall(context, { ...p, kind: p.kind });
    case "highHandContest":
      return playHighHandContest(context);
    case "volleyballServe":
    case "volleyballSpike":
    case "volleyballBlock":
    case "volleyballReceive":
    case "volleyballSet":
      return playCourtStroke(context, {
        kind: p.kind,
        family: "ballSport",
        ...(p.hand === undefined ? {} : { hand: p.hand }),
        ...(p.contactAt === undefined ? {} : { contactAt: p.contactAt }),
        ...(p.manner === undefined ? {} : { manner: p.manner }),
      });
    case "dribble":
    case "dig":
    case "set":
    case "ready":
    case "throwIn":
      return playTeamSkill(context, p.kind, p);
  }
}
