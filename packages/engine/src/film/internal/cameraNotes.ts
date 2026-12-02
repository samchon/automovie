import {
  IAutoMovieCamera,
  IAutoMovieReviewNote,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { IAutoMovieResolvedCamera } from "@automovie/interface";

import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { AutoMovieEngineCamera } from "../AutoMovieEngineCamera";
import type { ICameraNotesProps } from "./ICameraNotesProps";
import { inFrame } from "./inFrame";
import type { IPerformer } from "./IPerformer";
import { worldRootAt } from "./worldRootAt";

/*
 * The framing and silhouette notes, from one table of cameras and roots.
 */
export function cameraNotes(props: ICameraNotesProps): IAutoMovieReviewNote[] {
  const notes: IAutoMovieReviewNote[] = [];
  const camera: IAutoMovieCamera = props.camera;
  const halfY: number = Math.tan((camera.fovY * Math.PI) / 360);
  const cameraAt: (time: number) => IAutoMovieResolvedCamera =
    AutoMovieEngineCamera.prepareResolveCameraAt(
      camera.transform,
      props.shot.cameraMotion,
      camera.id,
    );
  const cameras: IAutoMovieResolvedCamera[] = props.times.map(cameraAt);
  const roots: IAutoMovieVector3[][] = props.performers.map(
    (performer: IPerformer): IAutoMovieVector3[] =>
      props.times.map(
        (time: number): IAutoMovieVector3 => worldRootAt(performer, time),
      ),
  );

  props.performers.forEach((actor: IPerformer, p: number): void => {
    const off: number = props.times.findIndex(
      (_time: number, t: number): boolean =>
        !inFrame(cameras[t]!, roots[p]![t]!, camera, halfY, props.aspect),
    );
    if (off >= 0)
      notes.push({
        beat: props.beat,
        tier: "visual",
        issue: `subject "${actor.name}" leaves the camera frame at t=${AutoMovieEngineMath.roundToThousandths(props.times[off]!)}s (drifts off-screen or behind the camera)`,
        suggestion: `keep "${actor.name}" in shot, widen or re-aim camera "${camera.id}", or restage the action within the frame`,
      });
  });

  for (let i: number = 0; i < props.performers.length; ++i)
    for (let j: number = i + 1; j < props.performers.length; ++j) {
      const merge: number = props.times.findIndex(
        (_time: number, t: number): boolean => {
          const lens: IAutoMovieVector3 = cameras[t]!.position;
          const va: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
            roots[i]![t]!,
            lens,
          );
          const vb: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
            roots[j]![t]!,
            lens,
          );
          const da: number = AutoMovieEngineVector3.length(va);
          const db: number = AutoMovieEngineVector3.length(vb);
          // Too close to the lens is the framing metric's concern and makes
          // the angular radius degenerate; do not report it twice.
          if (Math.min(da, db) < camera.near) return false;
          const cos: number = Math.min(
            1,
            Math.max(-1, AutoMovieEngineVector3.dot(va, vb) / (da * db)),
          );
          return (
            Math.acos(cos) <
            Math.atan(props.silhouetteRadius / da) +
              Math.atan(props.silhouetteRadius / db)
          );
        },
      );
      if (merge < 0) continue;
      const a: string = props.performers[i]!.name;
      const b: string = props.performers[j]!.name;
      notes.push({
        beat: props.beat,
        tier: "visual",
        issue: `subjects "${a}" and "${b}" merge in silhouette at t=${AutoMovieEngineMath.roundToThousandths(props.times[merge]!)}s (they overlap into one blob from this camera)`,
        suggestion: `separate "${a}" and "${b}" on screen, stagger their depth, re-block, or move the camera off the line that stacks them`,
      });
    }
  return notes;
}
