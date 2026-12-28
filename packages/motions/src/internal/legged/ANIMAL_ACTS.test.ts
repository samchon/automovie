import { AutoMovieArchetypeHorse, AutoMovieArchetypePart } from "@automovie/archetypes";
import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type { IAutoMovieRigRange } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HORSE_INPUTS } from "../test/staging/HORSE_INPUTS";
import { ANIMAL_ACTS } from "./ANIMAL_ACTS";
import type { IAnimalAct } from "./IAnimalAct";

test("every bend and swing of an act is one that a joint of a horse has, within its range", (): void => {
  const session = new AutoMovieCompiler();
  try {
    const joints = session.model.product(AutoMovieArchetypePart.model("horse", AutoMovieArchetypePart.use(AutoMovieArchetypeHorse.part(HORSE_INPUTS.horse), { seed: 3 })), { type: "joints" });
    assert.ok(joints.success, JSON.stringify(joints));
    // The names under which a staging moves each joint.
    const ranges = new Map<string, IAutoMovieRigRange | null>(joints.value.flatMap(({ id, axes }) => {
      const motion = AutoMovieGeometryRigReadingOperations.resolveJointMotion(axes);
      return motion.type === "axes" ? motion.axes.map((axis) => [motion.axes.length === 1 ? id : `${id}.${axis.id}`, axis.range] as const)
        : (["x", "y", "twist"] as const).map((axis) => [`${id}.${axis}`, motion[axis].range] as const);
    }));
    const acts: readonly (readonly [string, IAnimalAct])[] = Object.entries(ANIMAL_ACTS);
    const wrong = acts.flatMap(([name, { beats, swings }]) => [
      ...beats.flatMap(({ bends = {} }) => Object.entries(bends)),
      ...Object.entries(swings?.joints ?? {}).flatMap(([joint, degrees]) => [[joint, degrees], [joint, -degrees]] as const),
    ].flatMap(([joint, degrees]) => {
      const range = ranges.get(joint);
      return range === undefined || (range !== null && (degrees < range.least || range.most < degrees)) ? [`${name}: ${joint} ${degrees} of ${JSON.stringify(range)}`] : [];
    }));
    assert.deepEqual(wrong, []);
  } finally {
    session.close();
  }
});

test("every animal act closes each foothold before a later stand of the same foot", (): void => {
  for (const [name, act] of Object.entries(ANIMAL_ACTS)) {
    const order = new Map<string, number>([["begin", 0], ...act.beats.map((beat, index) => [beat.name, index + 1] as const)]);
    for (const [foot, stands] of Object.entries(act.stands ?? {})) {
      let ended = -1;
      for (let index = 0; index < stands.length; ++index) {
        const { from = "begin", to = null } = stands[index]!;
        const start = order.get(from);
        assert.notEqual(start, undefined, `${name}.${foot}[${index}] from "${from}"`);
        assert.ok(start! >= ended, `${name}.${foot}[${index}] overlaps previous stand`);
        if (index < stands.length - 1) {
          assert.notEqual(to, null, `${name}.${foot}[${index}] stays open before next stand`);
          const stop = order.get(to!);
          assert.notEqual(stop, undefined, `${name}.${foot}[${index}] to "${to}"`);
          assert.ok(stop! > start!, `${name}.${foot}[${index}] has non-positive duration`);
          ended = stop!;
        }
      }
    }
  }
});
