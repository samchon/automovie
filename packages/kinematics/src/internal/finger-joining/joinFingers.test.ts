import { AutoMovieGeometryRigidTransform as Rigid } from "@automovie/geometry";
import type { AutoMovieHumanSide, IAutoMovieRigidTransform as Frame } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { joiningRig, JOINING_FIGURE } from "../test/finger-joining/joiningFigure";
import type { IJoiningHand } from "./IJoiningHand";
import { joinFingers } from "./joinFingers";
import { linkPose } from "./linkPose";
import { prepareJoiningHand } from "./prepareJoiningHand";

const FINGERS = ["Index", "Middle", "Ring", "Little"] as const;

function measured(side: AutoMovieHumanSide): IJoiningHand {
  const hand = prepareJoiningHand(joiningRig(side), side);
  assert.ok(hand.success);
  return hand.value;
}

const still: Frame = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
/** Palm on palm: the right hand turned half round the fingers' own direction. */
const facing: Frame = { position: { x: 0, y: -0.024, z: 0 }, rotation: { x: 0, y: 0, z: 1, w: 0 } };

test("the first segments of interlaced fingers stand in one row, a finger's width apart", () => {
  const left = measured("left"), right = measured("right");
  for (const leader of ["left", "right"] as const) {
    const joining = { type: "interlaced", first: { performer: "a", side: leader } } as const;
    const mine = joinFingers(joining, left, right, facing, leader === "left");
    const theirs = joinFingers(joining, right, left, Rigid.prepareRelative(facing)(still), leader === "right");
    assert.ok(mine.success && theirs.success);
    const row: { side: AutoMovieHumanSide; name: string; z: number }[] = [];
    for (const [hand, room, frame] of [[left, mine.value, undefined], [right, theirs.value, facing]] as const) for (const name of FINGERS) {
      const { links, place } = hand.digits.get(name)!;
      const [a, b] = place(links.map((link, i) => linkPose(link, 0, i === 0 ? room.aside!.get(name)! : 0)))[0]!;
      const middle = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2 };
      row.push({ side: hand.side, name, z: frame ? Rigid.preparePoint(frame)(middle).z : middle.z });
    }
    row.sort((a, b) => b.z - a.z);
    const other = leader === "left" ? "right" : "left";
    assert.deepEqual(row.map(({ side, name }) => `${side}${name}`), FINGERS.flatMap((name) => [`${leader}${name}`, `${other}${name}`]));
    // Eight fingers of one width, centred on knuckles that are centred on the hand.
    for (const [i, { z }] of row.entries()) assert.ok(Math.abs(z - (7 - 2 * i) * JOINING_FIGURE.finger) < 1e-9);
  }
});

test("hands with their thumbs on opposite sides cannot interlace their fingers", () => {
  // The right hand turned upside down keeps its fingers' line and swaps its thumb's side.
  const crossed: Frame = { position: { x: 0.2, y: -0.024, z: 0 }, rotation: { x: 1, y: 0, z: 0, w: 0 } };
  const result = joinFingers({ type: "interlaced", first: { performer: "a", side: "left" } },
    measured("left"), measured("right"), crossed, true);
  assert.ok(!result.success && result.errors[0]?.kind === "conflict");
});

test("only the named fingers hook, and all four where none is named", () => {
  const left = measured("left"), right = measured("right");
  const little = joinFingers({ type: "hooked", digits: ["little"] }, left, right, facing, false);
  assert.ok(little.success);
  assert.deepEqual([...little.value.hooks!], [["Little", JOINING_FIGURE.finger]]);
  const all = joinFingers({ type: "hooked" }, left, right, facing, false);
  assert.ok(all.success);
  assert.deepEqual([...all.value.hooks!.keys()], [...FINGERS]);
});
