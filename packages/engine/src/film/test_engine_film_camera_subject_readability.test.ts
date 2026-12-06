import {
  AutoMovieEngineCamera,
  AutoMovieEngineProjection,
} from "@automovie/engine";
import type {
  IAutoMovieCamera,
  IAutoMovieCameraAction,
  IAutoMovieResolvedCamera,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { namedFacts } from "../../../../tooling/test-runner/src/support/archetypes/namedFacts";

const HEIGHT: number = 1.7;
const ASPECT: number = 16 / 9;

function camera(): IAutoMovieCamera {
  return {
    id: "cam",
    transform: {
      translation: { x: 0, y: 1, z: 6 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    },
    fovY: 40,
    near: 0.1,
    far: 200,
    depthPrecision: { minimumDepthBits: 24, maximumStepMeters: 100 },
  };
}

function frame(
  framing: IAutoMovieCameraAction["framing"],
): IAutoMovieCameraAction {
  return {
    verb: "frame",
    actor: "cam",
    start: 0,
    duration: "auto",
    framing,
    move: "static",
    on: { kind: "node", node: "hero" },
  };
}

/** Solve the camera at shot second 2 for a subject standing at the origin. */
function solved(
  live: IAutoMovieCamera,
  framing: IAutoMovieCameraAction["framing"],
): IAutoMovieResolvedCamera {
  const clip: ReturnType<typeof AutoMovieEngineCamera.compileCameraMove> =
    AutoMovieEngineCamera.compileCameraMove({
      clipId: "clip",
      camera: live,
      entries: [
        {
          action: frame(framing),
          subject: { base: ORIGIN, height: HEIGHT, at: null },
        },
      ],
      shotDuration: 4,
    });
  const read = AutoMovieEngineCamera.prepareResolveCameraAt(
    live.transform,
    clip,
    live.id,
  );
  return read(2);
}

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/**
 * A required subject reads when the camera's frame contains part of the
 * subject, not when it contains the subject's ground point.
 *
 * The intended shot sizes provide the semantic oracle: wide and full include
 * the ground point, while medium and close can include the body without its
 * ground point. The staged camera has a slightly tilted bearing; no exact
 * world-height band is inferred from a perpendicular pinhole approximation.
 *
 * Scenarios:
 *
 * 1. All four framings read a correctly staged subject, including the cropped
 *    medium and close shot sizes.
 * 2. The negative twin: with the camera still framed on the origin, a subject
 *    displaced 1,000 m sideways reads at no framing, so widening the test did
 *    not make readability unconditional.
 * 3. The ground point alone still fails `medium` and `close` and still passes
 *    `wide` and `full`, which is exactly the asymmetry that made the point test
 *    wrong. This case tests point projection, not a separate zero-height
 *    solve.
 * 4. A subject behind the camera fails on the near plane, and one past `far` fails
 *    on the far plane, at a framing that otherwise reads.
 * 5. Horizontal segments at body height and far above the frame distinguish
 *    intersection from unconditional acceptance.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios describe four shot sizes, displaced subjects, ground-point controls, depth planes and a horizontal above-frame contrast.
 * @evidence contracts/development/testing.md#behavioral-verification The test compiles actual cameras, checks frame intersections against authored subject segments and separately projects their ground points. It uses explicit near and far violations and an above-view segment.
 * @evidence contracts/development/testing.md#independent-expectations A medium or close frame may include part of a body with its ground point outside. A subject displaced 1,000 metres off the original aim is a negative at every framing. The behind, beyond-far and above-view controls independently distinguish intersection from blanket acceptance.
 */
export function test_engine_film_camera_subject_readability(): void {
  const framings: readonly ["wide", "full", "medium", "close"] = [
    "wide",
    "full",
    "medium",
    "close",
  ];
  const live: IAutoMovieCamera = camera();
  const { near, far, fovY } = live;
  const halfY: number = Math.tan((fovY * Math.PI) / 360);
  const framed: [string, IAutoMovieResolvedCamera][] = framings.map(
    (framing) => [framing, solved(live, framing)],
  );

  function intersects(
    resolved: IAutoMovieResolvedCamera,
    from: IAutoMovieVector3,
    to: IAutoMovieVector3,
  ): boolean {
    return AutoMovieEngineProjection.intersectsPerspectiveFrustumSegment({
      camera: resolved,
      from,
      to,
      near,
      far,
      halfY,
      aspect: ASPECT,
    });
  }

  TestValidator.equals(
    "every shot size reads a correctly staged subject",
    namedFacts(
      framed.map(([name, resolved]) => [
        name,
        () => intersects(resolved, ORIGIN, { x: 0, y: HEIGHT, z: 0 }),
      ]),
    ),
    { wide: true, full: true, medium: true, close: true },
  );
  TestValidator.equals(
    "a displaced subject reads at no shot size",
    namedFacts(
      framed.map(([name, resolved]) => [
        name,
        () =>
          intersects(
            resolved,
            { x: 1_000, y: 0, z: 0 },
            { x: 1_000, y: HEIGHT, z: 0 },
          ),
      ]),
    ),
    { wide: false, full: false, medium: false, close: false },
  );

  function groundOnly(resolved: IAutoMovieResolvedCamera): boolean {
    const projection: ReturnType<typeof AutoMovieEngineProjection.projectToNdc> =
      AutoMovieEngineProjection.projectToNdc(resolved, ORIGIN, halfY, ASPECT);
    return (
      projection.depth >= near &&
      projection.depth <= far &&
      Math.abs(projection.ndcX) <= 1 &&
      Math.abs(projection.ndcY) <= 1
    );
  }
  TestValidator.equals(
    "the ground point alone is what the cropped shot sizes exclude",
    namedFacts(
      framed.map(([name, resolved]) => [name, () => groundOnly(resolved)]),
    ),
    { wide: true, full: true, medium: false, close: false },
  );

  const wide: IAutoMovieResolvedCamera = framed[0]![1];
  const behind: number = wide.position.z + 1;
  TestValidator.equals(
    "depth bounds still refuse a subject the frame cannot show",
    namedFacts([
      [
        "behindTheLens",
        (): boolean =>
          intersects(
            wide,
            { x: 0, y: 0, z: behind },
            { x: 0, y: HEIGHT, z: behind },
          ),
      ],
      [
        "beyondFar",
        (): boolean =>
          intersects(
            wide,
            { x: 0, y: 0, z: -1_000 },
            { x: 0, y: HEIGHT, z: -1_000 },
          ),
      ],
    ]),
    { behindTheLens: false, beyondFar: false },
  );

  // Fixed horizontal segments distinguish body-height intersection from a
  // segment far above the frame without assuming a particular clipping branch.
  TestValidator.equals(
    "a horizontal segment is decided by its own position",
    namedFacts([
      [
        "insideTheFrame",
        (): boolean =>
          intersects(
            wide,
            { x: -0.2, y: 0.85, z: 0 },
            { x: 0.2, y: 0.85, z: 0 },
          ),
      ],
      [
        "outsideTheFrame",
        (): boolean =>
          intersects(
            wide,
            { x: -0.2, y: 1_000, z: 0 },
            { x: 0.2, y: 1_000, z: 0 },
          ),
      ],
    ]),
    { insideTheFrame: true, outsideTheFrame: false },
  );
}
