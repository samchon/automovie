import { AutoMovieEngineFraming } from "@automovie/engine";
import type {
  IAutoMovieActionTarget,
  IAutoMovieClip,
  IAutoMovieCompiledFormation,
  IAutoMovieFramedSubject,
  IAutoMovieGeometry,
  IAutoMovieModel,
  IAutoMovieQuaternion,
  IAutoMovieSceneNode,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { createFilmFacadeTransform as transform } from "../../../../tooling/test-runner/src/support/engine/createFilmFacadeTransform";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * Group framing keeps the opening fit and reads the current union's center.
 *
 * Scenarios:
 *
 * 1. Two unmeasured subjects open six metres apart. The opening box is 1.7 metres
 *    tall and has radius three.
 * 2. Translation starts before rotation has authority, so the baked frame starts
 *    only when both channels have begun. Its moving union changes base on
 *    forward and reverse seeks, keeping the opening height and radius.
 * 3. The framer reads the unmeasured subjects' fallback rigs during opening fit
 *    and never requests either rig from its changing-time function.
 * 4. Two instances of a shared box use one geometry realization per group and
 *    keep their own placements. A later group sees the borrowed model's new
 *    width, while the first group still follows with its prepared width.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios identify the opening fit, later center sampling, paired transform authority and read counts for fallback rigs and shared geometry.
 * @evidence contracts/development/testing.md#behavioral-verification The test calls the group framer on prepared subjects and samples its opening and live positions in both orders. Counted inputs observe fallback rig requests and native geometry reads for shared instances, including a later request after the model changes.
 * @evidence contracts/development/testing.md#independent-expectations Two subjects six metres apart have half-span three and stand-in height 1.7. Translation alone cannot supply the baked frame before rotation starts. The shared boxes initially span nine metres across one metre of depth, with one instance scaled to twice its width. After the source width doubles the next group spans twelve metres.
 */
export function test_engine_film_subject_framer_group(): void {
  const moving: IAutoMovieClip = {
    id: "cross",
    name: null,
    duration: 1,
    loop: "none",
    tracks: [
      {
        channel: { kind: "node", node: "mover", path: "translation" },
        times: [0.25, 1],
        values: [2, 0, 0, 8, 0, 0],
        interpolation: "linear",
      },
      {
        channel: { kind: "node", node: "mover", path: "rotation" },
        times: [0.5, 1],
        values: [0, 0, 0, 1, 0, 0, 0, 1],
        interpolation: "linear",
      },
    ],
  };
  const queried: string[] = [];
  const context: Parameters<typeof AutoMovieEngineFraming.createPerformShotSubjectFramer>[0] = {
    staged: { scene: { nodes: [] } },
    nodePositions: new Map<string, IAutoMovieVector3>([
      ["mover", { x: 0, y: 0, z: 0 }],
      ["still", { x: 6, y: 0, z: 0 }],
    ]),
    formationById: new Map<string, IAutoMovieCompiledFormation>(),
    formationPoints: new Map<string, IAutoMovieVector3>(),
    targetAt: undefined,
    skeleton: (node: string): null => {
      queried.push(node);
      return null;
    },
  };
  const framer: ReturnType<typeof AutoMovieEngineFraming.createPerformShotSubjectFramer> =
    AutoMovieEngineFraming.createPerformShotSubjectFramer(context, {
      models: undefined,
      formationMotions: [],
      motions: {},
      objectMotions: [moving],
      rotations: new Map<string, IAutoMovieQuaternion>(),
    });
  const subject: IAutoMovieFramedSubject = framer({
    kind: "group",
    nodes: ["mover", "still"],
  });
  TestValidator.predicate(
    "opening group fit is the six-metre union",
    subject.base.x === 3 &&
      subject.base.y === 0 &&
      subject.base.z === 0 &&
      subject.height === 1.7 &&
      subject.radius === 3,
  );
  if (subject.at === null)
    throw new Error("the driven group lost its time reader");
  const at: NonNullable<IAutoMovieFramedSubject["at"]> = subject.at;
  const beforeRotation: IAutoMovieVector3 = at(0.375);
  const close: IAutoMovieVector3 = at(1);
  const reverse: IAutoMovieVector3 = at(0.625);
  TestValidator.predicate(
    "two started channels govern the group center at each seek",
    beforeRotation.x === 3 &&
      close.x === 7 &&
      reverse.x === 5.5 &&
      at(0).x === 3,
  );
  TestValidator.equals(
    "fallback geometry is read before sampling time",
    queried,
    ["mover", "still"],
  );

  let width: number = 2;
  let geometryReads: number = 0;
  const model: IAutoMovieModel = {
    id: "shared-box",
    name: null,
    origin: "generated",
    parts: [
      {
        id: "box",
        name: null,
        get geometry(): IAutoMovieGeometry {
          geometryReads++;
          return {
            type: "primitive",
            shape: { type: "box", width, height: 2, depth: 1 },
          };
        },
        material: null,
        attachedBone: null,
        transform: transform(0, 1, 0),
      },
    ],
    skeleton: null,
    body: null,
    materials: [],
    asset: null,
  };
  const mover: IAutoMovieSceneNode = {
    id: "mover",
    model: model.id,
    transform: transform(0, 0, 0),
    motion: null,
    pose: null,
  };
  const still: IAutoMovieSceneNode = {
    ...mover,
    id: "still",
    transform: { ...transform(6, 0, 0), scale: { x: 2, y: 1, z: 1 } },
  };
  const measured: typeof framer =
    AutoMovieEngineFraming.createPerformShotSubjectFramer(
      { ...context, staged: { scene: { nodes: [mover, still] } } },
      {
        models: [model],
        formationMotions: [],
        motions: {},
        objectMotions: [moving],
        rotations: new Map<string, IAutoMovieQuaternion>(),
      },
    );
  TestValidator.equals(
    "framer creation does not realize geometry",
    geometryReads,
    0,
  );
  const target: IAutoMovieActionTarget = {
    kind: "group",
    nodes: ["mover", "still"],
  };
  const first: IAutoMovieFramedSubject = measured(target);
  TestValidator.predicate(
    "the group box includes each occurrence at its own transform",
    nclose(first.base.x, 3.5) &&
      nclose(first.height, 2) &&
      first.radius !== undefined &&
      nclose(first.radius, Math.hypot(9, 1) / 2),
  );
  if (first.at === null)
    throw new Error("the measured group lost its time reader");
  TestValidator.predicate(
    "live sampling moves the prepared box through forward and reverse seeks",
    nclose(first.at(1).x, 6.5) && nclose(first.at(0).x, 3.5),
  );
  TestValidator.equals(
    "two instances realize their model once",
    geometryReads,
    1,
  );

  width = 4;
  const next: IAutoMovieFramedSubject = measured(target);
  TestValidator.predicate(
    "another group measures the current model and leaves the prepared group intact",
    nclose(next.base.x, 4) &&
      next.radius !== undefined &&
      nclose(next.radius, Math.hypot(12, 1) / 2) &&
      nclose(first.at(1).x, 6.5),
  );
  TestValidator.equals(
    "another group realizes the model once more",
    geometryReads,
    2,
  );
}
