import type {
  IAutoMovieStagedMotion,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsMotionWriting } from "../../services/AutoMovieKinematicsMotionWriting";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { answerWith } from "../staged-answers/answerWith";
import type { ReportFinding } from "./ReportFinding";
import { stagedFinding } from "./stagedFinding";
import { writeCurves } from "./writeCurves";
import { writeEvents } from "./writeEvents";

/** Write what a player reads of a motion, without anything that only one who keeps it needs. */
export function draftStagedMotion(
  props: AutoMovieKinematicsMotionWriting.IProps,
): IAutoMovieStagingResult<IAutoMovieStagedMotion, IAutoMovieStagedMotion> {
  const errors: StagedFinding[] = [];
  const report: ReportFinding = (finding) => {
    errors.push(
      stagedFinding("AutoMovieKinematicsMotionWriting.draft", finding),
    );
  };
  const { impacts, motion, numbers, schedule } = writeCurves(props, report);
  return answerWith(
    {
      ...motion,
      ...(props.ties && {
        bodies: motion.bodies.map((body, index) => {
          const ties = props.ties![index];
          return ties?.length ? { ...body, ties } : body;
        }),
      }),
      events: writeEvents(
        props.staging,
        schedule,
        motion.interval,
        impacts,
        numbers,
        report,
      ),
    },
    errors,
  );
}
