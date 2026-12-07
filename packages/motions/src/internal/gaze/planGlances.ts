import type {
  IAutoMovieMotionHumanConversation,
  IAutoMovieMotionHumanGaze,
  IAutoMovieMotionHumanLook,
} from "@automovie/interface";

import type { IGlancesPlanned } from "./IGlancesPlanned";
import { admitGlanceAnchors } from "./admitGlanceAnchors";
import { planTurnGlances } from "./planTurnGlances";
import { prepareGlanceDraws } from "./prepareGlanceDraws";

/**
 * Where a person in a conversation looks: at the partner's face for seeded
 * glances, away between them, more while listening than while speaking.
 *
 * Acarturk et al. (2021, J Eye Mov Res 14(1):1, mobile eye tracking of mock job
 * interviews) measured both parties (Tables 3 and 5). Both durations are drawn
 * from exponential distributions of the study's means, its standard deviations
 * being about their means. Each aversion turns the gaze by the eyes' own share
 * of a gaze shift (`gaze.eyeShare`, under which the head stays put, Freedman
 * 2008), split evenly between aside and down on a diagonal. A turn boundary
 * starts a new glance at the partner, as speakers look up at the end of their
 * turn (Kendon 1967).
 */
export function planGlances(
  props: IAutoMovieMotionHumanLook.IGlances,
): IAutoMovieMotionHumanGaze.ILayer[] {
  admitGlanceAnchors(props.turns);
  return props.turns.reduce(
    (
      planned: IGlancesPlanned,
      turn: IAutoMovieMotionHumanConversation.ITurn,
    ): IGlancesPlanned => {
      const glances: IGlancesPlanned = planTurnGlances(
        props,
        turn,
        prepareGlanceDraws(props.random, props.subject, turn),
        planned.drawn,
      );
      return {
        layers: [...planned.layers, ...glances.layers],
        drawn: glances.drawn,
      };
    },
    { layers: [], drawn: 0 },
  ).layers;
}
