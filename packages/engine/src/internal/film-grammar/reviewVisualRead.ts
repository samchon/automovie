import {
  IAutoMovieCamera,
  IAutoMovieMotion,
  IAutoMovieReviewNote,
  IAutoMovieSceneNode,
  IAutoMovieShotPerformance,
  type IAutoMovieReviewVisualRead,
} from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { AutoMovieEngineMotionSampling } from "../../motion/AutoMovieEngineMotionSampling";
import { DEFAULT_ASPECT } from "../film-shared/DEFAULT_ASPECT";
import { DEFAULT_FRAME_RATE } from "../production-clock/DEFAULT_FRAME_RATE";
import { DEFAULT_CONTACT_RADIUS } from "./DEFAULT_CONTACT_RADIUS";
import { DEFAULT_SILHOUETTE_RADIUS } from "./DEFAULT_SILHOUETTE_RADIUS";
import type { IPerformer } from "./IPerformer";
import { cameraNotes } from "./cameraNotes";
import { grammarDiagnosticsToReviewNotes } from "./grammarDiagnosticsToReviewNotes";
import { missNote } from "./missNote";
import { prepareWorldRootAt } from "./prepareWorldRootAt";

export function reviewVisualRead(
  props: IAutoMovieReviewVisualRead.IProps,
): IAutoMovieReviewNote[] {
  function performerOf(
    performance: IAutoMovieShotPerformance,
  ): IPerformer | null {
    const node: IAutoMovieSceneNode | undefined = props.scene.nodes.find(
      (candidate: IAutoMovieSceneNode): boolean =>
        candidate.id === performance.node,
    );
    const motion: IAutoMovieMotion | undefined =
      performance.motion === null
        ? undefined
        : props.motions.find(
            (candidate: IAutoMovieMotion): boolean =>
              candidate.id === performance.motion,
          );
    return node === undefined || motion === undefined
      ? null
      : {
          name: performance.node,
          node,
          motion,
          offset: performance.startOffset,
        };
  }
  const notes: IAutoMovieReviewNote[] = grammarDiagnosticsToReviewNotes({
    beat: props.beat,
    diagnostics: props.grammarDiagnostics ?? [],
  });

  const camera: IAutoMovieCamera | undefined = props.scene.cameras.find(
    (candidate: IAutoMovieCamera): boolean =>
      candidate.id === props.shot.camera,
  );
  if (
    camera !== undefined &&
    camera.fovY > 0 &&
    camera.fovY < 180 &&
    camera.far > camera.near
  )
    notes.push(
      ...cameraNotes({
        beat: props.beat,
        shot: props.shot,
        camera,
        performers: props.shot.performances.flatMap(
          (performance: IAutoMovieShotPerformance): IPerformer[] => {
            const performer: IPerformer | null = performerOf(performance);
            return performer === null ? [] : [performer];
          },
        ),
        times: AutoMovieEngineMotionSampling.prepareWindowSampleTimes(
          0,
          props.shot.duration,
          props.sampleRate ?? DEFAULT_FRAME_RATE,
        ),
        aspect: props.aspect ?? DEFAULT_ASPECT,
        silhouetteRadius: props.silhouetteRadius ?? DEFAULT_SILHOUETTE_RADIUS,
      }),
    );

  const contactRadius: number = props.contactRadius ?? DEFAULT_CONTACT_RADIUS;
  for (const event of props.shot.events ?? []) {
    if (
      (event.kind !== "hit" && event.kind !== "contact") ||
      event.point === null ||
      event.target === null
    )
      continue;
    const performance: IAutoMovieShotPerformance | undefined =
      props.shot.performances.find(
        (candidate: IAutoMovieShotPerformance): boolean =>
          candidate.node === event.target,
      );
    const performer: IPerformer | null =
      performance === undefined ? null : performerOf(performance);
    if (performer === null) continue;
    const distance: number = AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.subtract(
        prepareWorldRootAt(performer)(event.time),
        event.point,
      ),
    );
    if (distance > contactRadius)
      notes.push(missNote(props.beat, event, distance, contactRadius));
  }
  return notes;
}
