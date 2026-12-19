import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanScheduledInstant,
  IAutoMovieComposition,
  IAutoMovieInteractionEvent,
  IAutoMovieMotionCondition,
  IAutoMovieMotionConditionVerdict,
  IAutoMovieMotionEntityReader,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanBallPlay,
  IAutoMovieMotionHumanContinuation,
  IAutoMovieMotionHumanObject,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPerformanceAim,
  IAutoMovieMotionHumanPlayback,
  IAutoMovieMotionHumanPlaybackAttachment,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropFlight,
  IAutoMovieMotionHumanPropFracture,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionHumanSimulation,
  IAutoMovieMotionHumanSimulationWindow,
  IAutoMovieMotionTarget,
  IAutoMoviePerformanceMode,
  IAutoMoviePose,
  IAutoMoviePreparationHost,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { read as humanBallPlayRead } from "../../ball-play/human-ball-play/read";
import { hits as humanPerformanceHits } from "../../human-hit-resolution/human-performance-hits/hits";
import { prepareHumanRhythmBearing } from "../../human-motion-verdict/prepareHumanRhythmBearing";
import { prepareHumanAimTarget } from "../../human-performance-aim/prepareHumanAimTarget";
import { prepareHumanPerformancePosture } from "../../human-performance-reading/prepareHumanPerformancePosture";
import { prepareHumanPerformanceProp } from "../../human-performance-reading/prepareHumanPerformanceProp";
import { prepareHumanPerformanceSite } from "../../human-performance-reading/prepareHumanPerformanceSite";
import { readHumanPerformanceOverlays } from "../../human-performance-reading/readHumanPerformanceOverlays";
import { readHumanPerformancePerson } from "../../human-performance-reading/readHumanPerformancePerson";
import { readHumanPerformanceSegments } from "../../human-performance-reading/readHumanPerformanceSegments";
import { readHumanPropAttachments } from "../../human-performance-reading/readHumanPropAttachments";
import { readHumanPerformanceInstant } from "../../performance-layers/readHumanPerformanceInstant";
import { fractureHumanPerformanceProp } from "../../performance-playback/fractureHumanPerformanceProp";
import { prepareHumanDisplayedPerformer } from "../../performance-playback/prepareHumanDisplayedPerformer";
import { prepareHumanPlaybackBones } from "../../performance-playback/prepareHumanPlaybackBones";
import { prepareHumanPlaybackFrame } from "../../performance-playback/prepareHumanPlaybackFrame";
import { prepareHumanPlaybackPose } from "../../performance-playback/prepareHumanPlaybackPose";
import { prepareHumanPlaybackPropState } from "../../performance-playback/prepareHumanPlaybackPropState";
import { readHumanPlaybackFlights } from "../../performance-playback/readHumanPlaybackFlights";
import { readHumanPlaybackSimulations } from "../../performance-playback/readHumanPlaybackSimulations";
import { prepareHumanSoftGripLoad } from "../../soft-prop-display/prepareHumanSoftGripLoad";
import { prepareHumanSoftParticlePositions } from "../../soft-prop-display/prepareHumanSoftParticlePositions";
import { prepareHumanSoftRim } from "../../soft-prop-display/prepareHumanSoftRim";
import { prepareHumanTetherSpan } from "../../tethered-props/prepareHumanTetherSpan";
import { performers } from "../../performance-state/human-performance-entities/performers";
import { judgeMotionCondition } from "../condition/judgeMotionCondition";
import type {
  IFilmConditionPerson,
  IFilmConditionSources,
} from "../condition/prepareFilmConditionReads";
import { prepareFilmConditionReads } from "../condition/prepareFilmConditionReads";
import type { MovementResult } from "../movement/MovementResult";
import type { IMotionFilm } from "./IMotionFilm";
import { continueMotionFilm } from "./continueMotionFilm";
import { prepareSubjectReaders } from "./prepareSubjectReaders";
import { readRealizedSchedule } from "./readRealizedSchedule";
import { simulateMotionFilm } from "./simulateMotionFilm";

/**
 * Read a prepared film. No member plans or solves the film again, and reads
 * agree in any order.
 *
 * @param film The prepared film.
 * @returns Its playback.
 */
export function createMotionPlayback(
  film: IMotionFilm,
): IAutoMovieMotionHumanPlayback {
  const { state, windows }: IMotionFilm = film;
  const diagnostics: readonly IAutoMovieMotionError[] = [
    ...film.diagnostics,
  ].sort(
    (a: IAutoMovieMotionError, b: IAutoMovieMotionError): number =>
      (a.location?.filmTime ?? 0) - (b.location?.filmTime ?? 0),
  );
  const errors: readonly IAutoMovieMotionError[] = diagnostics.filter(
    ({ severity }: IAutoMovieMotionError): boolean => severity === "error",
  );
  if (errors.length !== 0)
    (globalThis as IAutoMoviePreparationHost).__automovieMotionProgress?.({
      type: "findings",
      errors,
    });
  const conditionSources = (): IFilmConditionSources => {
    const readers: readonly IAutoMovieMotionEntityReader[] = performers(state);
    return {
      end: state.end,
      time: playback.time,
      bones: playback.bones,
      prop: playback.prop,
      propAttachments: playback.propAttachments,
      props: state.props.map(({ prop }) => prop),
      people: state.people.map(
        (
          { performer: { body } }: IAutoMovieMotionHumanSegment.IPerson,
          index: number,
        ): IFilmConditionPerson => ({ body, reader: readers[index]! }),
      ),
      entities: state.entities,
    };
  };
  const playback: IAutoMovieMotionHumanPlayback = {
    schedule: readRealizedSchedule(state),
    end: state.end,
    performers: state.performers,
    errors,
    warnings: diagnostics.filter(
      ({ severity }: IAutoMovieMotionError): boolean => severity === "warning",
    ),
    pose: prepareSubjectReaders<IAutoMoviePose>(
      (subject: string): ((t: number) => IAutoMoviePose) =>
        prepareHumanPlaybackPose(state, windows, subject),
    ),
    bones: prepareSubjectReaders<IAutoMovieResolvedBones>(
      (subject: string): ((t: number) => IAutoMovieResolvedBones) =>
        prepareHumanPlaybackBones(state, windows, subject),
    ),
    posture: prepareSubjectReaders<IAutoMovieMotionHumanPosture>(
      (subject: string): ((t: number) => IAutoMovieMotionHumanPosture) =>
        prepareHumanPerformancePosture(state, subject),
    ),
    prop: prepareSubjectReaders<IAutoMovieRigidTransform>(
      (subject: string): ((t: number) => IAutoMovieRigidTransform) =>
        prepareHumanPerformanceProp(state, subject),
    ),
    preparePerformer: (
      subject: string,
    ): IAutoMovieMotionHumanPerformance.IDisplayedPerformer =>
      prepareHumanDisplayedPerformer(state, windows, subject),
    prepareRhythmBearing: (
      subject: string,
    ): ReturnType<IAutoMovieMotionHumanPlayback["prepareRhythmBearing"]> => {
      const person: IAutoMovieMotionHumanSegment.IPerson =
        readHumanPerformancePerson(state, subject);
      return prepareHumanRhythmBearing(person.segments, person.holds);
    },
    frame: (
      demand: IAutoMovieMotionHumanPerformance.IDisplayDemand,
    ): ReturnType<IAutoMovieMotionHumanPlayback["frame"]> =>
      prepareHumanPlaybackFrame(state, windows, state.end, demand),
    segments: (subject: string): readonly IAutoMovieMotionHumanSegment[] =>
      readHumanPerformanceSegments(state, subject),
    overlays: (
      subject: string,
    ): readonly IAutoMovieMotionHumanSegment.IOverlay[] =>
      readHumanPerformanceOverlays(state, subject),
    time: (
      at: AutoMovieMotionHumanScheduledInstant,
    ): ReturnType<IAutoMovieMotionHumanPlayback["time"]> =>
      readHumanPerformanceInstant(state, at),
    prepareAim: (
      target: IAutoMovieMotionTarget,
      own: IAutoMovieMotionHumanPerformanceAim.IOwn,
    ): ReturnType<IAutoMovieMotionHumanPlayback["prepareAim"]> =>
      prepareHumanAimTarget(state, target, own),
    propAttachments: (
      subject: string,
    ): readonly IAutoMovieMotionHumanPlaybackAttachment[] =>
      readHumanPropAttachments(state, subject),
    site: (
      subject: string,
      point: string,
    ): ReturnType<IAutoMovieMotionHumanPlayback["site"]> =>
      prepareHumanPerformanceSite(state, subject, point),
    state: (subject: string): ((t: number) => Record<string, number>) =>
      prepareHumanPlaybackPropState(state, subject),
    tether: (
      subject: string,
      id: string,
    ): ReturnType<IAutoMovieMotionHumanPlayback["tether"]> =>
      prepareHumanTetherSpan(state, subject, id),
    flights: (
      subject: string,
    ): readonly IAutoMovieMotionHumanPropFlight.IFlight[] =>
      readHumanPlaybackFlights(state, subject),
    play: (subject: string): IAutoMovieMotionHumanBallPlay =>
      humanBallPlayRead(state, subject),
    hits: (subject?: string): readonly IAutoMovieInteractionEvent[] =>
      humanPerformanceHits(state, subject),
    fracture: <Piece extends IAutoMovieMotionHumanObject.IModel>(
      request: IAutoMovieMotionHumanPropFracture.IRequest<Piece>,
    ): ReturnType<typeof fractureHumanPerformanceProp<Piece>> =>
      fractureHumanPerformanceProp(playback, state, request),
    soft: (subject: string): ReturnType<IAutoMovieMotionHumanPlayback["soft"]> =>
      prepareHumanSoftParticlePositions(state, subject),
    softRim: (
      subject: string,
      name: string,
    ): ReturnType<IAutoMovieMotionHumanPlayback["softRim"]> =>
      prepareHumanSoftRim(state, subject, name),
    softLoad: (
      subject: string,
      person: string,
      side: AutoMovieHumanSide,
    ): ReturnType<IAutoMovieMotionHumanPlayback["softLoad"]> =>
      prepareHumanSoftGripLoad(state, subject, person, side),
    simulations: (): readonly IAutoMovieMotionHumanSimulation[] =>
      readHumanPlaybackSimulations(windows),
    judge: (
      condition: IAutoMovieMotionCondition,
      step: number,
    ): ReturnType<IAutoMovieMotionHumanPlayback["judge"]> => {
      const verdict: MovementResult<IAutoMovieMotionConditionVerdict> =
        judgeMotionCondition(condition, prepareFilmConditionReads(conditionSources(), step), "$input");
      return verdict.success
        ? verdict
        : { success: false, value: null, errors: verdict.errors };
    },
    simulate: (
      window: IAutoMovieMotionHumanSimulationWindow,
      mode: IAutoMoviePerformanceMode,
    ): ReturnType<IAutoMovieMotionHumanPlayback["simulate"]> =>
      simulateMotionFilm(film, playback, window, mode),
    continue: (
      sourceTime: number,
      retainedParts: number,
      suffix: IAutoMovieComposition,
    ): IAutoMovieMotionHumanContinuation.Outcome =>
      continueMotionFilm(film.input, playback, {
        sourceTime,
        retainedParts,
        suffix,
      }),
  };
  return playback;
}
