import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStaging,
  IAutoMovieRigidTransform,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import { stagingFinding } from "../finding-placing/stagingFinding";
import { WORLD } from "../frame-moving/WORLD";
import { placeFramesIn } from "../frame-moving/placeFramesIn";
import { placeStarts } from "../frame-moving/placeStarts";
import { relativeMotion } from "../frame-moving/relativeMotion";
import { relativeTo } from "../frame-moving/relativeTo";
import { bodiesOfFrame } from "../frame-owners/bodiesOfFrame";
import type { IPasses } from "../leg-solving/IPasses";
import { standAtOrigin } from "../staging-opening/standAtOrigin";

/**
 * Read one frame in another one while every body stands where it begins.
 *
 * A body without a start stands at rest at the origin of the world, and that is told.
 */
export function placeAtStart(props: {
  readonly passes: Pick<IPasses, "sweepTree" | "placeFrames" | "startsOf" | "tell">;
  readonly staging: IAutoMovieResolvedStaging;
  readonly frame: IAutoMovieResolvedFrame;
  readonly within: IAutoMovieResolvedFrame;
}): IAutoMovieStagingResult<{
  readonly at: IAutoMovieRigidTransform;
  readonly rate: IAutoMovieVector3 | null;
}> {
  const starts: IAutoMovieStagingResult<IAutoMovieResolvedPose> = placeStarts(
    props,
  );
  if (!starts.success) return starts;
  const named: ReadonlySet<number> = new Set([
    ...bodiesOfFrame(props.frame),
    ...bodiesOfFrame(props.within),
  ]);
  const missing: readonly number[] = [...named].filter(
    (body) => !starts.value.bodies.some((one) => one.body === body),
  );
  for (const body of missing) {
    const { id } = props.staging.bodies[body]!;
    props.passes.tell(
      stagingFinding({
        kind: "missing",
        severity: "warning",
        segments: ["course"],
        value: id,
        expected: "A way with the place at which it begins",
        reason: `The way states where it goes and not where it begins, and ${id} has no start from which that could be read. It is taken to stand at the origin of the world.`,
        fix: "State the first place of the way as its first point, or give this body a start.",
      }),
    );
  }
  const origins: readonly IAutoMovieResolvedPose.IBody[] = missing.map((body) =>
    standAtOrigin(props.staging, body),
  );
  const pose: IAutoMovieResolvedPose = {
    bodies: [...starts.value.bodies, ...origins],
  };
  const placed: IAutoMovieStagingResult<readonly AutoMovieKinematicsFrameReading.IPlaced[]> = placeFramesIn({
    passes: props.passes,
    staging: props.staging,
    pose,
    // No correction has moved anything where it begins.
    bases: pose,
    frames: [props.frame, props.within],
    relations: [],
  });
  if (!placed.success) return placed;
  const framePlaced = placed.value[0]!;
  const withinPlaced = placed.value[1]!;
  const rel = relativeMotion(
    { at: withinPlaced.at, velocity: withinPlaced.velocity ?? WORLD.velocity },
    { at: framePlaced.at, velocity: framePlaced.velocity ?? WORLD.velocity },
  );
  const [rx, ry, rz] = rel.place.rates;
  const hasRate: boolean = rx !== 0 || ry !== 0 || rz !== 0;
  return {
    success: true,
    value: {
      at: relativeTo(withinPlaced.at, framePlaced.at),
      rate: hasRate ? { x: rx!, y: ry!, z: rz! } : null,
    },
  };
}
