import { AutoMovieGeometryMath, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieDirections, IAutoMovieRig, IAutoMovieRigJoint, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsFramePlaying } from "../../services/AutoMovieKinematicsFramePlaying";
import { AutoMovieKinematicsMovementWriting } from "../../services/AutoMovieKinematicsMovementWriting";
import { acceptStaged } from "../test/acceptStaged";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { goalOnValue } from "../test/trial/goalOnValue";
import { meetAt } from "../test/trial/meetAt";
import { momentAt } from "../test/trial/momentAt";
import { offsetFrom } from "../test/trial/offsetFrom";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import { turnBy } from "../test/trial/turnBy";
import type { IPasses } from "./IPasses";
import { playSteps } from "./playSteps";

const OPEN: IAutoMovieDirections = { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } };
const SIDES = [["left", 1], ["right", -1]] as const;

/** Metres of the bars of an arm with its hand, of the trunk from the shoulders to the hips, and of a leg with its foot. */
const [UPPER, LOWER, HAND, TRUNK, THIGH, SHANK, FOOT] = [0.33, 0.28, 0.08, 0.5, 0.42, 0.4, 0.15];
const ARM: number = UPPER + LOWER + HAND;
const LEG: number = THIGH + SHANK + FOOT;

/** Metres from the middle of the breast to the girdle, and from there to the shoulder. */
const [BREAST, GIRDLE] = [0.04, 0.16];

/** Degrees by which a raised arm takes its girdle along, by the angle between both. */
const FOLLOWS = [[0, 0], [30, 0], [39, 1], [55.5, 4.5], [80, 10], [104, 16], [128, 22], [152, 28]] as const;

/** That angle for an arm that stands upright on the trunk. It lies on the straight row between 80 and 104 degrees. */
const TAKEN: number = 12.5;

/** A body that lies along Z with its head ahead and its front down. Every arm and leg rests along it, toward the toes. */
function lyingRig(): IAutoMovieRig {
  type Axis = readonly [id: string, direction: Partial<IAutoMovieVector3>, least: number, most: number];
  const joint = (id: string, parent: string, position: Partial<IAutoMovieVector3>, ...axes: readonly Axis[]): IAutoMovieRigJoint => ({
    id, parent, child: id, frame: { ...TRIAL_ORIGIN, position: { x: 0, y: 0, z: 0, ...position } },
    motion: { type: "axes", axes: axes.map(([axis, direction, least, most]) => ({ id: axis, motion: "turn", direction: { x: 0, y: 0, z: 0, ...direction }, range: { least, most }, rest: 0 })) },
  });
  const site = (id: string, link: string, z: number) =>
    ({ id, material: "skin", surface: { type: "point" as const }, on: { type: "link" as const, id: link, frame: { ...TRIAL_ORIGIN, position: { x: 0, y: 0, z } } } });
  const back: readonly Axis[] = [["x", { x: 1 }, -30, 30], ["y", { y: 1 }, -15, 15], ["z", { z: 1 }, -20, 20]];
  return {
    type: "rig", id: "lying", materials: [{ id: "skin", friction: 0.8, restitution: 0, compliance: 0, damping: 0 }],
    links: ["hips", "spine", "chest", ...SIDES.flatMap(([side]) => ["Girdle", "Upper", "Lower", "Hand", "Thigh", "Shank", "Foot"].map((name) => side + name))].map((id) => ({ id, mass: null, solids: [] })),
    joints: [
      joint("spine", "hips", { z: 0.1 }, ...back), joint("chest", "spine", { z: 0.15 }, ...back),
      ...SIDES.flatMap(([side, way]): readonly IAutoMovieRigJoint[] => [
        joint(`${side}Girdle`, "chest", { x: way * BREAST, z: TRUNK - 0.25 }, ["follows", { y: -way }, 0, 28], ["raise", { y: -way }, -28, 40], ["ahead", { z: -way }, -20, 20]),
        {
          id: `${side}Upper`, parent: `${side}Girdle`, child: `${side}Upper`, frame: { ...TRIAL_ORIGIN, position: { x: way * GIRDLE, y: 0, z: 0 } },
          motion: {
            type: "ball", axis: { x: 0, y: 0, z: -1 }, side: { x: 1, y: 0, z: 0 },
            x: { range: { least: -180, most: 180 }, rest: 0 }, y: { range: { least: -180, most: 180 }, rest: 0 }, twist: { range: { least: -70, most: 90 }, rest: 0 },
          },
        },
        joint(`${side}Lower`, `${side}Upper`, { z: -UPPER }, ["x", { x: 1 }, -150, 0], ["z", { z: 1 }, -80, 80]),
        joint(`${side}Hand`, `${side}Lower`, { z: -LOWER }, ["x", { x: 1 }, -70, 80], ["y", { y: 1 }, -20, 30]),
        joint(`${side}Thigh`, "hips", { x: way * 0.1 }, ["x", { x: 1 }, -120, 30], ["y", { y: 1 }, -40, 40], ["z", { z: 1 }, -40, 40]),
        joint(`${side}Shank`, `${side}Thigh`, { z: -THIGH }, ["x", { x: 1 }, 0, 150]),
        joint(`${side}Foot`, `${side}Shank`, { z: -SHANK }, ["x", { x: 1 }, -70, 20]),
      ]),
    ],
    shares: ["x", "y", "z"].map((axis) => ({ id: `back${axis}`, parts: ["spine", "chest"].map((of) => ({ coordinate: { of, axis }, share: 0.5 })) })),
    couplings: SIDES.flatMap(([side]) => [
      { type: "swing" as const, id: `${side}Follows`, ball: `${side}Upper`, from: { x: 0, y: 0, z: -1 }, follower: { of: `${side}Girdle`, axis: "follows" }, rows: FOLLOWS.map(([angle, follower]) => ({ angle, follower })) },
      { type: "sum" as const, id: `${side}Raise`, terms: ["follows", "raise"].map((axis) => ({ coordinate: { of: `${side}Girdle`, axis }, factor: 1 })), range: { least: 0, most: 40 } },
    ]),
    sites: SIDES.flatMap(([side]) => [site(`${side}Palm`, `${side}Hand`, -HAND), site(`${side}Toes`, `${side}Foot`, -FOOT), site(`${side}Shoulder`, `${side}Upper`, 0), site(`${side}Wrist`, `${side}Hand`, 0)]),
  };
}

test("a body on its palms and toes goes down and up with its elbows, each pass like the first", (): void => {
  const taken: number = (TAKEN * Math.PI) / 180;
  // The girdle turns about the way of the arm, so it moves the shoulder and leaves the arm upright on the trunk.
  const [aside, ahead] = [BREAST + GIRDLE * AutoMovieGeometryMath.cos(taken), TRUNK + GIRDLE * AutoMovieGeometryMath.sin(taken)];
  const tilt: number = AutoMovieGeometryMath.atan2(ARM, ahead + LEG);
  const [cos, sin] = [AutoMovieGeometryMath.cos(tilt), AutoMovieGeometryMath.sin(tilt)];
  const ends: readonly (readonly [string, IAutoMovieVector3])[] = SIDES.flatMap(([side, way]): readonly (readonly [string, IAutoMovieVector3])[] => [
    [`${side}Palm`, { x: way * aside, y: 0, z: ahead * cos + ARM * sin }],
    [`${side}Toes`, { x: way * 0.1, y: 0, z: -LEG * cos }],
  ]);
  const passes = [0, 1, 2];
  const timed = timeStaging({
    ...TRIAL_SETTING, id: "presses", tolerance: { distance: 0.001, angle: 0.5, time: 0.001 }, end: atMoment("end"),
    bodies: [placeBody("lying", lyingRig(), {
      place: { position: { x: 0, y: LEG * sin, z: 0 }, rotation: turnBy("x", (-tilt * 180) / Math.PI) },
      values: SIDES.map(([side]) => ({ of: `${side}Upper`, axis: "x", value: -90 })),
    })],
    statements: [
      momentAt("begin", 0), momentAt("end", 6.5), ...passes.flatMap((pass) => [momentAt(`low${pass}`, 2 * pass + 1), momentAt(`high${pass}`, 2 * pass + 2)]),
      ...ends.map(([end, place]) => meetAt(`${end}Stays`, spanOf(atMoment("begin")), offsetFrom(TRIAL_WORLD, place), onBody("lying", end), { hold: OPEN })),
      ...passes.flatMap((pass) => SIDES.flatMap(([side]) => [
        { ...goalOnValue({ id: `${side}Low${pass}`, at: atMoment(`low${pass}`), body: "lying", of: `${side}Lower`, axis: "x", value: -90, spread: 0 }), approach: { from: atMoment(pass === 0 ? "begin" : `high${pass - 1}`) } },
        goalOnValue({ id: `${side}High${pass}`, at: atMoment(`high${pass}`), body: "lying", of: `${side}Lower`, axis: "x", value: 0, spread: 0 }),
      ])),
    ],
  });
  const solves: string[] = [];
  let iterated = 0;
  const failed: string[] = [];
  const passed: IPasses = {
    ...timed.passes,
    solvePose: (unit, asked) => {
      const index = solves.push(`${unit} ${asked.second} ${asked.side} (${asked.rounds})`) - 1;
      const solved = timed.passes.solvePose(unit, asked);
      if (!solved.success) failed.push(solves[index]!);
      else {
        const { rounds, stopped } = solved.value;
        solves[index] += ` ran ${rounds} rounds, ${stopped}`;
        if (rounds > asked.rounds) failed.push(solves[index]!);
        if (rounds > 0) ++iterated;
      }
      return solved;
    },
  };
  const played = playSteps({ ...timed, passes: passed }, { durations: [], limits: new Map(), wanted: [], counts: new Map() }, null);
  assert.ok(played.type === "played");
  const written = AutoMovieKinematicsMovementWriting.write(played.timed, played.movement, { name: "presses", loose: [], end: 6.5 });
  assert.ok(written.value !== null);
  const names: readonly string[] = SIDES.flatMap(([side]) => [`${side}Palm`, `${side}Toes`, `${side}Shoulder`, `${side}Wrist`]);
  const count = solves.length;
  const reader = acceptStaged(AutoMovieKinematicsFramePlaying.prepare({ motion: written.value, frames: names.map((name) => onBody("lying", name)), tolerance: 0.001 }));
  const misses: string[] = [];
  for (const pass of passes) for (const [second, reach] of [[2 * pass + 1, Math.sqrt(UPPER * UPPER + LOWER * LOWER)], [2 * pass + 2, UPPER + LOWER]] as const) {
    const frames = reader.read({ second, side: "right" });
    const at = (name: string): IAutoMovieVector3 => frames[names.indexOf(name)]!.at.position;
    for (const [end, place] of ends) if (AutoMovieGeometryVector3.distance(at(end), place) > 0.001) misses.push(`${end} at ${second}: ${AutoMovieGeometryVector3.distance(at(end), place)} m off`);
    // By the law of cosines, from the two bars and the angle between them.
    for (const [side] of SIDES) {
      const length: number = AutoMovieGeometryVector3.distance(at(`${side}Shoulder`), at(`${side}Wrist`));
      if (Math.abs(length - reach) > 0.003) misses.push(`${side} arm at ${second}: ${length} m for ${reach}`);
    }
  }
  const other = acceptStaged(AutoMovieKinematicsFramePlaying.prepare({ motion: written.value, frames: names.map((name) => onBody("lying", name)), tolerance: 0.001 }));
  for (const second of [6, 1, 4, 1, 5, 3, 2]) for (const side of ["left", "right"] as const)
    assert.deepEqual(reader.read({ second, side }), other.read({ second, side }));
  assert.equal(solves.length, count);
  assert.ok(iterated > 0, solves.join("\n"));
  assert.deepEqual({ failed, misses }, { failed: [], misses: [] }, solves.join("\n"));
});
