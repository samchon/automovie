import { AutoMovieArchetypeArticulation } from "@automovie/archetypes";
import {
  AutoMovieEngineEntity,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieEntity,
  IAutoMovieModel,
  IAutoMovieMotionSlot,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { createModel } from "../../../../tooling/test-runner/src/support/engine/createModel";
import { qclose } from "../../../../tooling/test-runner/src/support/numeric/qclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * `AutoMovieEngineEntity.fromModel` lowers a model's articulation affordances
 * into typed joints, and the lowered entity poses every contact where the
 * archetypes' articulation (`AutoMovieArchetypeArticulation.pose`) puts it.
 *
 * Scenarios:
 *
 * 1. A door's hinge (revolute about +Y, 0 to 90°) carrying a handle, a crank
 *    without travel (continuous) carrying a pedal, and a drawer slider
 *    following the hinge by a ratio: at several states the lowered entity's
 *    site frames equal the archetype articulation's affordance frames. The
 *    pedal keeps its orientation as the crank turns, through its `#level`
 *    link.
 * 2. Joint types and ranges follow the kinds: the hinge revolute [0, 90], the
 *    crank continuous, the slider prismatic along +X, the pedal prismatic along
 *    -Y; the hinge's parts ride its link.
 * 3. Slots follow the contact kinds: the handle and the crank take one grip, the
 *    pedal one foot; the hinge offers none.
 * 4. A model that declares its own entity is returned as declared.
 */
export function test_engine_entity_from_model(): void {
  const model: IAutoMovieModel = doorModel();
  const entity: IAutoMovieEntity = AutoMovieEngineEntity.fromModel(model);
  const prepared: IAutoMovieEntity.IPrepared =
    AutoMovieEngineEntity.prepare(entity);

  // 1. Agreement with the archetype articulation.
  for (const state of [
    { door: 0, crank: 0 },
    { door: 60, crank: 90 },
    { door: 90, crank: 400 },
  ]) {
    const posed: IAutoMovieEntity.IPosed = prepared.pose({
      root: {
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
      links: {},
      travels: state,
    });
    const reference: AutoMovieArchetypeArticulation.IResult =
      AutoMovieArchetypeArticulation.pose(
        "door",
        { parts: model.parts, affordances: model.affordances! },
        new Map(Object.entries(state)),
      );
    for (const affordance of reference.affordances) {
      const site: IAutoMovieRigidTransform | undefined = (
        posed.sites as Record<string, IAutoMovieRigidTransform | undefined>
      )[affordance.id];
      TestValidator.predicate(
        `${affordance.id} at door ${state.door}, crank ${state.crank}`,
        site !== undefined &&
          vclose(site.position, affordance.frame.translation, 1e-9) &&
          qclose(site.rotation, affordance.frame.rotation, 1e-9),
      );
    }
  }

  // 2. Joint types.
  const joints: Record<string, string> = Object.fromEntries(
    entity.rig.bones.map(
      (bone: IAutoMovieEntity["rig"]["bones"][number]): [string, string] => [
        bone.bone,
        bone.joint.type,
      ],
    ),
  );
  TestValidator.equals("lowered joint types", joints, {
    root: "fixed",
    door: "revolute",
    crank: "continuous",
    "pedal#level": "continuous",
    pedal: "prismatic",
    drawer: "prismatic",
  });
  TestValidator.predicate(
    "the hinge's parts ride its link",
    entity.bodies.some(
      (body: IAutoMovieEntity["bodies"][number]): boolean =>
        body.link === "door" && body.parts.includes("leaf"),
    ),
  );

  // 3. Slots.
  TestValidator.equals(
    "lowered slots",
    entity.slots.map(
      (slot: IAutoMovieMotionSlot.ISlot): string =>
        `${slot.site}:${slot.roles[0]}x${slot.capacity}`,
    ),
    ["handle:gripx1", "crank:gripx1", "pedal:footx1", "drawer:gripx1"],
  );

  // 4. A declared entity.
  TestValidator.predicate(
    "a declared entity is kept",
    AutoMovieEngineEntity.fromModel({ ...model, entity }) === entity,
  );
}

function frame(
  x: number,
  y: number,
  z: number,
  turn: number = 0,
): IAutoMovieTransform {
  return {
    translation: { x, y, z },
    rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(
      turn,
    ),
    scale: { x: 1, y: 1, z: 1 },
  };
}

/*
 * A door leaf hinged at (0.5, 0, 0) with its handle 0.8 m along, a crank at
 * (0, 0.5, 0) turned so its axle runs along +X, a pedal on the crank's arm,
 * and a drawer sliding 0.01 m per degree the door opens.
 */
function doorModel(): IAutoMovieModel {
  const base: IAutoMovieModel = createModel(null);
  const affordances: IAutoMovieAffordance[] = [
    {
      id: "door",
      kind: "hinge",
      frame: frame(0.5, 0, 0),
      extent: null,
      travel: 90,
      parts: ["leaf"],
    },
    {
      id: "handle",
      kind: "handle",
      frame: frame(1.3, 1, 0),
      extent: null,
      rides: "door",
      symmetry: "round",
    },
    {
      id: "crank",
      kind: "crank",
      frame: frame(0, 0.5, 0, -90),
      extent: null,
      radius: 0.17,
    },
    {
      id: "pedal",
      kind: "pedal",
      frame: frame(0, 0.5, 0.17, -90),
      extent: null,
      rides: "crank",
      travel: 0.01,
    },
    {
      id: "drawer",
      kind: "slider",
      frame: frame(0, 0.2, 0.3),
      extent: null,
      travel: 0.9,
      follows: { type: "ratio", id: "door", ratio: 0.01 },
    },
  ];
  return {
    ...base,
    id: "door",
    parts: [
      { ...base.parts[0]!, id: "body" },
      { ...base.parts[0]!, id: "leaf" },
    ],
    affordances,
  };
}
