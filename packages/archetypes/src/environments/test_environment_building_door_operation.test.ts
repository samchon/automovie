import {
  AutoMovieEngineArchitecture,
  AutoMovieEngineBuiltEnvironment,
  AutoMovieEngineBuiltEnvironmentWorkflow,
  AutoMovieEngineQuaternion,
  AutoMovieEngineSequence,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieBuiltEnvironment,
  IAutoMovieBuiltOpening,
  IAutoMovieClip,
  IAutoMovieEnvironment,
  IAutoMovieMotionHumanProp,
  IAutoMovieMovablePanel,
  IAutoMovieOpeningPanelPlacement,
  IAutoMovieOpeningSweep,
  IAutoMovieQuaternion,
  IAutoMovieSampledChannel,
  IAutoMovieStageSetPiece,
  IAutoMovieSubjectContribution,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanObject } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieArchetypeEnvironment } from "./AutoMovieArchetypeEnvironment";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { qclose } from "../../../../tooling/test-runner/src/support/numeric/qclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Pin that a stock building door states its leaf's travel as an opening
 * operation the swing clip, the envelope and lowering agree with.
 *
 * Scenarios:
 *
 * 1. Four doors cover both hinge sides and both wall facings: west to east and
 *    east to west through one partition, and west and east out to the yard. The
 *    building record validates, and each opening declares one revolute panel
 *    `leaf` on its leaf element, travelling from 0 to the hinge's travel, with
 *    `closed` at 0 and `open` at the authored swing, standing `closed`.
 * 2. Each leaf's four rectangle corners, carried by its swing clip at five seconds
 *    from its start to its end, lie inside the panel's swept envelope.
 * 3. The `open` state places the leaf at the clip's last orientation.
 * 4. Lowering at `closed` stages every leaf exactly where the same record without
 *    operations stages it.
 * 5. The motion reader exposes colliders for the moving leaf and hardware in the
 *    same hinge-local frames as their visible parts.
 */
export function test_environment_building_door_operation(): void {
  const swings: Record<string, number> = { a: 90, b: 80, c: 60, d: 45 };
  const environment: IAutoMovieEnvironment =
    AutoMovieArchetypeEnvironment.create({
      id: "doors",
      items: {
        house: {
          use: AutoMovieArchetypeEnvironment.building({
            type: "levels",
            levels: [
              {
                id: "ground",
                rooms: {
                  west: {
                    type: "rectangle",
                    value: { x: 0, z: 0, width: 4, depth: 4 },
                  },
                  east: {
                    type: "rectangle",
                    value: { x: 4, z: 0, width: 4, depth: 4 },
                  },
                },
                openings: [
                  {
                    id: "a",
                    kind: "door",
                    between: { from: "west", to: "east" },
                    offset: -1,
                    door: { hinge: "right" },
                    swing: { from: 0, to: 1, degrees: swings.a! },
                  },
                  {
                    id: "b",
                    kind: "door",
                    between: { from: "east", to: "west" },
                    offset: -1,
                    door: { hinge: "left" },
                    swing: { from: 0.5, to: 1.5, degrees: swings.b! },
                  },
                  {
                    id: "c",
                    kind: "door",
                    between: { from: "west", to: null },
                    edge: { from: { x: 0, z: 0 }, to: { x: 4, z: 0 } },
                    door: { hinge: "left" },
                    swing: { from: 0, to: 2, degrees: swings.c! },
                  },
                  {
                    id: "d",
                    kind: "door",
                    between: { from: "east", to: null },
                    edge: { from: { x: 4, z: 0 }, to: { x: 8, z: 0 } },
                    door: { hinge: "right" },
                    swing: { from: 1, to: 2, degrees: swings.d! },
                  },
                ],
              },
            ],
          }),
        },
      },
    });
  const building: IAutoMovieBuiltEnvironment =
    environment.builtEnvironments[0]!;
  const doors: IAutoMovieBuiltOpening[] = building.openings.filter(
    (opening: IAutoMovieBuiltOpening): boolean => opening.kind === "door",
  );
  TestValidator.predicate(
    "the record validates and every door states one closed revolute leaf",
    AutoMovieEngineArchitecture.validateBuiltEnvironment({
      environment: building,
    }).success &&
      doors.length === 4 &&
      doors.every((opening: IAutoMovieBuiltOpening): boolean => {
        const operation: IAutoMovieBuiltOpening["operation"] =
          opening.operation;
        if (operation === undefined || operation.panels.length !== 1)
          return false;
        const panel: IAutoMovieMovablePanel = operation.panels[0]!;
        const degrees: number = swings[opening.id.split("/")[1]!]!;
        return (
          panel.id === "leaf" &&
          panel.element === opening.fill &&
          panel.motion.kind === "revolute" &&
          panel.motion.min === 0 &&
          panel.motion.max > 0 &&
          operation.state === "closed" &&
          operation.states.length === 2 &&
          operation.states[0]!.id === "closed" &&
          operation.states[0]!.panels[0]!.value === 0 &&
          operation.states[1]!.id === "open" &&
          nclose(
            operation.states[1]!.panels[0]!.value,
            (degrees * Math.PI) / 180,
            1e-12,
          )
        );
      }),
  );

  const bare: IAutoMovieBuiltEnvironment = {
    ...building,
    openings: building.openings.map(
      ({
        operation,
        ...rest
      }: IAutoMovieBuiltOpening): IAutoMovieBuiltOpening => rest,
    ),
  };
  const lowered: IAutoMovieSubjectContribution =
    AutoMovieEngineBuiltEnvironmentWorkflow.lowerBuiltEnvironment(building);
  const reference: IAutoMovieSubjectContribution =
    AutoMovieEngineBuiltEnvironmentWorkflow.lowerBuiltEnvironment(bare);
  for (const opening of doors) {
    const node: string = `${building.id}/${opening.fill!}`;
    const panel: IAutoMovieMovablePanel = opening.operation!.panels[0]!;
    const piece: IAutoMovieStageSetPiece = environment.stage.set.find(
      (entry: IAutoMovieStageSetPiece): boolean => entry.node === node,
    )!;
    const model = environment.runtime.props.find(
      (prop) => prop.node === node,
    )!.model;
    const motionProp: IAutoMovieMotionHumanProp =
      AutoMovieMotionHumanObject.prop(node, model, {
        position: piece.position,
        rotation: piece.rotation ?? AutoMovieEngineQuaternion.identity(),
        fixed: true,
      });
    const shapes = motionProp.shapes ?? [];
    TestValidator.predicate(
      `door ${opening.id} exposes hinge-local leaf and handle colliders`,
      shapes.length === model.parts.length &&
        shapes.some((shape) => shape.id === "leaf") &&
        shapes.some((shape) => shape.id === "pull-grip") &&
        shapes.every((shape) => {
          const part = model.parts.find((part) => part.id === shape.id);
          return (
            part?.transform !== undefined &&
            part.transform !== null &&
            vclose(
              shape.transform.position,
              part.transform.translation,
              1e-12,
            ) &&
            qclose(shape.transform.rotation, part.transform.rotation, 1e-12)
          );
        }),
    );
    const clip: IAutoMovieClip = environment.runtime.objectMotions.find(
      (entry: IAutoMovieClip): boolean => entry.id === `${node}/swing`,
    )!;
    const sampled = AutoMovieEngineSequence.prepareSampleClip(clip);
    const times: number[] = clip.tracks[0]!.times;
    const sweep: IAutoMovieOpeningSweep =
      AutoMovieEngineBuiltEnvironment.openingSweepEnvelope(
        building,
        opening.id,
      )[0]!;
    const orientations: IAutoMovieQuaternion[] = [0, 0.25, 0.5, 0.75, 1].map(
      (fraction: number): IAutoMovieQuaternion => {
        const seconds: number = times[0]! + fraction * (times[1]! - times[0]!);
        const channel: IAutoMovieSampledChannel = sampled.sample(seconds)[0]!;
        const [x, y, z, w] = channel.value;
        return { x: x!, y: y!, z: z!, w: w! };
      },
    );
    TestValidator.predicate(
      `door ${opening.id} stays inside its envelope through its swing`,
      orientations.every((rotation: IAutoMovieQuaternion): boolean =>
        [
          { x: 0, y: 0, z: 0 },
          { x: panel.width, y: 0, z: 0 },
          { x: panel.width, y: panel.height, z: 0 },
          { x: 0, y: panel.height, z: 0 },
        ].every((corner: IAutoMovieVector3): boolean => {
          const point: IAutoMovieVector3 = AutoMovieEngineVector3.add(
            piece.position,
            AutoMovieEngineQuaternion.rotateVector(rotation, corner),
          );
          return (["x", "y", "z"] satisfies ("x" | "y" | "z")[]).every(
            (axis: "x" | "y" | "z"): boolean =>
              sweep.min[axis] - 1e-9 <= point[axis] &&
              point[axis] <= sweep.max[axis] + 1e-9,
          );
        }),
      ),
    );
    const open: IAutoMovieOpeningPanelPlacement =
      AutoMovieEngineBuiltEnvironment.openingPanelPlacements(
        building,
        opening.id,
        "open",
      )[0]!;
    TestValidator.predicate(
      `door ${opening.id} opens to its clip's last orientation`,
      qclose(open.rotation, orientations[4]!, 1e-9) &&
        vclose(open.position, piece.position, 1e-9),
    );
    const staged: IAutoMovieStageSetPiece = lowered.set!.find(
      (entry: IAutoMovieStageSetPiece): boolean => entry.node === node,
    )!;
    const expected: IAutoMovieStageSetPiece = reference.set!.find(
      (entry: IAutoMovieStageSetPiece): boolean => entry.node === node,
    )!;
    TestValidator.predicate(
      `door ${opening.id} lowers at closed where the bare record does`,
      vclose(staged.position, expected.position, 1e-12) &&
        qclose(staged.rotation!, expected.rotation!, 1e-12),
    );
  }
}
