import assert from "node:assert/strict";

import type { IPlaygroundComposition } from "../playground/structures/IPlaygroundComposition";
import { SceneTrack } from "../scenes/SceneTrack";
import type { ITake } from "../takes/structures/ITake";
import { checkEntityTakeSurfaces } from "./checkEntityTakeSurfaces";

/** Check that the take shows every staged entity's declared replacement, surface and motion. */
export function checkEntityTake(
  motion: IPlaygroundComposition.IEntityMotion,
  baked: ITake,
): void {
  assert.ok(baked.track.frames > 1, "the entity take needs multiple frames");
  checkEntityTakeSurfaces(motion, baked);
  assert.deepEqual(
    baked.fractures?.map(({ subject }) => subject) ?? [],
    motion.laws.filter(({ name }) => name === "AutoMovieMotionProp.fracture")
      .map(({ subject }) => subject),
    "every declared fracture supplies baked replacement geometry",
  );

  const subjects: string[] = [
    ...motion.laws.map(({ subject }) => subject),
    ...(motion.groups ?? []).flatMap(({ subjects }) => subjects),
  ];
  if (motion.cloth !== undefined) subjects.push(motion.cloth.capsule);
  const { offsets, width } = SceneTrack.prepare(baked.track);
  const { values, frames } = baked.track;
  assert.equal(
    values.length,
    width * frames,
    "every entity frame has its declared pose values",
  );
  for (const subject of subjects) {
    const index: number = baked.props.indexOf(subject);
    assert.ok(index >= 0, `${subject} has no baked prop`);
    const group: number = baked.figures.length + index;
    const from: number | undefined = offsets[group];
    assert.ok(from !== undefined, `${subject} has no baked prop group`);
    const to: number = offsets[group + 1] ?? width;
    const initial: SceneTrack.Values = values.subarray(from, to);
    assert.ok(initial.length > 0, `${subject} has no baked pose values`);
    let moves: boolean = false;
    for (let frame: number = 1; frame < frames && !moves; ++frame) {
      const at: number = frame * width + from;
      moves = initial.some(
        (value, column): boolean => values[at + column] !== value,
      );
    }
    assert.ok(moves, `${subject} holds its initial pose throughout the take`);
  }
}
