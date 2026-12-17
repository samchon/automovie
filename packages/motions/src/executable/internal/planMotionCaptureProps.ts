import type {
  IAutoMoviePose,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { markMotionCaptureCase } from "../../internal/capture/markMotionCaptureCase";
import { planMotionCaptureInstants } from "../../internal/capture/planMotionCaptureInstants";
import type { IMotionCaptureCase } from "./IMotionCaptureCase";
import type { IMotionCaptureProps } from "./IMotionCaptureProps";

/*
 * Turn a built motion case into the data its draw page receives: every
 * performer and ghost posed at each of the case's instants and at every frame
 * of a 32 fps grid up to the last instant, so stills draw the case's beats and
 * a video draws every frame of its clock; the clock, `N / 32` seconds with `N`
 * the frames up to the last instant; the instants drawn with their labels from
 * `planMotionCaptureInstants`; and the case's prepared overlay marks.
 * Parameter capture: The built case.
 * Parameter raster: Width and height in pixels of every still.
 * Returns: The page's props.
 */
export function planMotionCaptureProps(
  capture: IMotionCaptureCase,
  raster: IPlanMotionCapturePropsRaster,
): IMotionCaptureProps {
  // The case's own instants, then every frame of the grid up to the last of them that is not one already.
  const instants: number[] = capture.times.map(
    (item: IMotionCaptureCase.ITime): number => item.time,
  );
  const listed: Record<number, true> = {};
  for (const t of instants) listed[t] = true;
  let last: number = 0;
  for (const t of instants) last = Math.max(last, t);
  const frames: number = Math.floor(last * FPS) + 1;
  const times: number[] = [
    ...instants,
    ...Array.from(
      { length: frames },
      (_: unknown, k: number): number => k / FPS,
    ).filter((t: number): boolean => listed[t] === undefined),
  ];
  function figure(
    performer: IMotionCaptureCase.IPerformer,
  ): IMotionCaptureProps.IFigure {
    return {
      id: performer.id,
      body: performer.body,
      color: performer.color ?? null,
      poses: times.map((t: number): IAutoMoviePose => performer.pose(t)),
    };
  }
  return {
    name: capture.name,
    fps: FPS,
    end: frames / FPS,
    times,
    instants: planMotionCaptureInstants(capture.times),
    raster,
    performers: capture.performers.map(figure),
    ...(capture.spheres === undefined ? {} : {
      spheres: capture.spheres.map(
        (
          { id, radius, color, centre }: IMotionCaptureCase.ISphere,
        ): IMotionCaptureProps.ISphere => ({
          id,
          radius,
          color,
          centres: times.map((t: number): IAutoMovieVector3 => centre(t)),
        }),
      ),
    }),
    ...(capture.solids === undefined ? {} : {
      solids: capture.solids.map(
        (
          { id, color, shapes, frame }: IMotionCaptureCase.ISolid,
        ): IMotionCaptureProps.ISolid => ({
          id,
          color,
          shapes: [...shapes],
          frames: times.map((t: number): IAutoMovieRigidTransform => frame(t)),
        }),
      ),
    }),
    ghosts: (capture.ghosts ?? []).map(
      (
        ghost: IMotionCaptureCase.IGhost,
      ): IMotionCaptureProps["ghosts"][number] => ({
        ...figure(ghost),
        opacity: ghost.opacity,
      }),
    ),
    marks: markMotionCaptureCase({
      trails: capture.trails ?? [],
      targets: capture.targets ?? [],
      drift: capture.drift ?? [],
    }),
    boxes: capture.boxes ?? [],
  };
}
/*
 * Frames per second of a case's grid: 32, a power of two, so every frame second
 * `k / 32` and the clock `N / 32` are exact binary fractions, which a video's
 * whole-frame check needs and a seek's match of seconds relies on.
 */
const FPS: number = 32;

/*
 * The record of `IPlanMotionCapturePropsRaster`'s site.
 */
type IPlanMotionCapturePropsRaster = { width: number; height: number };
