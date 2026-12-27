import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { placeFramesIn } from "../frame-moving/placeFramesIn";
import { readPose } from "../frame-moving/readPose";
import { acceptStaged } from "../test/acceptStaged";
import { drawChain } from "../test/drawChain";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { baseOf } from "../test/trial/baseOf";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { playRounds } from "../test/trial/playRounds";
import { spanOf } from "../test/trial/spanOf";

/** Seconds in which the root draws the leg out from 0.8 m to its full length of 1 m. */
const LASTS = 0.2;

test.each([
  { name: "a knee without a limit keeps the foot in place", speed: undefined, isMissed: false },
  { name: "a knee that is too slow near the full length lets the foot go", speed: 400, isMissed: true },
])("a contact that a limited joint cannot hold is told wherever it misses: $name", ({ speed, isMissed }) => {
  const open = { type: "open" } as const;
  const anchor = { x: 0, y: 1, z: 0 };
  const { timed, movement, violations, detail } = playRounds({
    ...TRIAL_SETTING, id: "stretch", end: atMoment("end"),
    bodies: [placeBody("leg", drawChain("leg", [
      { length: 0.5 },
      { length: 0.5, freedom: { range: { least: 0, most: 150 }, ...(speed === undefined ? {} : { speed }) } },
    ]))],
    statements: [
      momentAt("begin", 0), momentAt("end", LASTS),
      baseOf("draws", "leg", spanOf(atMoment("begin")), [], {
        root: { keys: ([["begin", 0.2], ["end", 0]] as const).map(([moment, y]) => ({
          at: atMoment(moment), place: { ...TRIAL_ORIGIN, position: { x: 0, y, z: 0 } },
        })) },
      }),
      {
        type: "relation", id: "plant", meet: "frames", a: TRIAL_WORLD, b: onBody("leg", "tip"), during: spanOf(atMoment("begin")),
        hold: {
          x: { type: "held", value: anchor.x }, y: { type: "held", value: anchor.y }, z: { type: "held", value: anchor.z },
          turnX: open, turnY: open, turnZ: open,
        },
      },
    ],
  });
  const plant = timed.staging.statements.find(({ statement }) => statement.id === "plant")!;
  const frames = plant.frames.filter((frame) => frame.type === "fixed" && frame.body === 0);
  const missAt = (second: number): number => {
    const pose = acceptStaged(readPose({
      ...timed, pieces: movement.pieces, bodies: [0], second, side: second === LASTS ? "left" : "right",
    }));
    const [tip] = acceptStaged(placeFramesIn({ ...timed, pose, frames, relations: [] }));
    return AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.subtract(tip!.at.position, anchor));
  };
  const told = violations.filter(({ of }) => of.type === "statement" && of.statement.path.join() === "plant");
  const missed = Array.from({ length: 201 }, (_, index) => (LASTS * index) / 200)
    .filter((second) => missAt(second) > TRIAL_SETTING.tolerance.distance);
  assert.equal(missed.length > 0, isMissed, detail);
  assert.equal(told.length > 0, isMissed, detail);
  for (const second of missed)
    assert.ok(told.some(({ interval: { start, end } }) => start <= second && second <= end), `nothing tells the miss at ${second} s, ${detail}`);
  for (const { worst, remains } of told) near(Math.abs(remains.value), missAt(worst), 1e-6, `what is told at ${worst} s, ${detail}`);
});
