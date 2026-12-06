import {
  AutoMovieEngineEntity,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieEntity,
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMovieMotionPose,
  IAutoMovieQuaternion,
  IAutoMovieTransform,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { createModel } from "../../../../tooling/test-runner/src/support/engine/createModel";
import { qclose } from "../../../../tooling/test-runner/src/support/numeric/qclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * `AutoMovieEngineEntity.draw` moves each part a link body names rigidly with
 * its link and leaves every other part where the model has it.
 *
 * Scenarios:
 *
 * 1. At rest every part keeps the model's own transform.
 * 2. A door leaf hinged at (1, 0, 0) about `+Y`, turned 90°, carries its panel
 *    from (1.8, 1, 0) to (1, 1, -0.8) and turns it by the same quarter turn;
 *    the frame's part stays put.
 * 3. A part with no transform rides as from the identity: turned 90°, the
 *    leaf's latch at the model's origin goes to (1, 0, 1).
 * 4. The pose's root is not applied: a root moved 5 m draws the same model.
 * 5. The input model is unchanged, and drawing twice gives the same model.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the rest identity, the rigid quarter turn about the hinge, the absent transform, the ignored root and the unchanged input checked.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares a real two-link entity and draws a model through the engine's public call at real poses.
 * @evidence contracts/development/testing.md#independent-expectations A rotation by 90° about `+Y` through (1, 0, 0) sends (1.8, 1, 0) to (1, 1, -0.8) and the origin to (1, 0, 1) (`x' = x cos + z sin`, `z' = -x sin + z cos` about the hinge); a rigid motion turns a part's attitude by the link's turn.
 */
export function test_engine_entity_draw(): void {
  const base: IAutoMovieModel = createModel(null);
  const box: IAutoMovieModelPart = base.parts[0]!;
  const model: IAutoMovieModel = {
    ...base,
    parts: [
      { ...box, id: "post", transform: at(0, 1, 0) },
      { ...box, id: "panel", transform: at(1.8, 1, 0) },
      { ...box, id: "latch", transform: null },
    ],
  };
  const entity: IAutoMovieEntity<Link> = {
    id: "door",
    profile: null,
    rig: {
      id: "door",
      bones: [
        {
          bone: "frame",
          parent: null,
          rest: at(0, 0, 0),
          joint: { type: "fixed" },
        },
        {
          bone: "leaf",
          parent: "frame",
          rest: at(1, 0, 0),
          joint: {
            type: "revolute",
            axis: { x: 0, y: 1, z: 0 },
            limit: { type: "range", min: -180, max: 180 },
          },
        },
      ],
    },
    bodies: [
      {
        link: "leaf",
        body: { mass: 20, centerOfMass: { x: 0.8, y: 1, z: 0 } },
        shapes: [],
        parts: ["panel", "latch"],
      },
    ],
    sites: [],
    slots: [],
    effectors: [],
  };
  const prepared: IAutoMovieEntity.IPrepared<Link, string> =
    AutoMovieEngineEntity.prepare(entity);
  const draw = AutoMovieEngineEntity.prepareDraw(model, prepared);
  const pose: (leaf: number) => IAutoMovieMotionPose<Link> = (
    leaf: number,
  ): IAutoMovieMotionPose<Link> => ({
    root: {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
    links: {},
    travels: { leaf },
  });
  const part: (drawn: IAutoMovieModel, id: string) => IAutoMovieTransform = (
    drawn: IAutoMovieModel,
    id: string,
  ): IAutoMovieTransform =>
    drawn.parts.find((p: IAutoMovieModelPart): boolean => p.id === id)!
      .transform!;

  // 1. Rest.
  const rest: IAutoMovieModel = draw(pose(0));
  TestValidator.predicate(
    "at rest the panel keeps its transform",
    vclose(part(rest, "panel").translation, { x: 1.8, y: 1, z: 0 }, 1e-12) &&
      qclose(part(rest, "panel").rotation, { x: 0, y: 0, z: 0, w: 1 }, 1e-12),
  );
  TestValidator.equals(
    "at rest the frame's part is the model's own",
    part(rest, "post"),
    model.parts[0]!.transform!,
  );

  // 2. A quarter turn about the hinge.
  const open: IAutoMovieModel = draw(pose(90));
  const quarter: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(
    90,
  );
  TestValidator.predicate(
    "the panel turns about the hinge",
    vclose(part(open, "panel").translation, { x: 1, y: 1, z: -0.8 }, 1e-12),
  );
  TestValidator.predicate(
    "the panel turns by the leaf's quarter turn",
    qclose(part(open, "panel").rotation, quarter, 1e-12),
  );
  TestValidator.equals(
    "the frame's part stays put",
    part(open, "post"),
    model.parts[0]!.transform!,
  );

  // 3. A part without a transform.
  TestValidator.predicate(
    "the latch rides from the identity",
    vclose(part(open, "latch").translation, { x: 1, y: 0, z: 1 }, 1e-12),
  );

  // 4. The root is not applied.
  TestValidator.equals(
    "a moved root draws the same model",
    JSON.stringify(
      draw({
        ...pose(90),
        root: { position: { x: 5, y: 0, z: 0 }, rotation: quarter },
      }),
    ),
    JSON.stringify(open),
  );

  // 5. The input is unchanged and drawing is repeatable.
  TestValidator.equals(
    "the input model is unchanged",
    model.parts[2]!.transform,
    null,
  );
  TestValidator.equals(
    "drawing twice gives the same model",
    JSON.stringify(draw(pose(90))),
    JSON.stringify(open),
  );
}

type Link = "frame" | "leaf";

function at(x: number, y: number, z: number): IAutoMovieTransform {
  return {
    translation: { x, y, z },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };
}
