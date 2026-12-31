import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieRig, IAutoMovieRigJoint } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { acceptStaged } from "../test/acceptStaged";
import { askPose } from "../test/askPose";
import { stateBodies } from "../test/stateBodies";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { wishFrame } from "../test/wishFrame";
import { solvePose } from "./solvePose";

/** Metres from hip to knee and from knee to ankle, and from hip to shoulder. */
const [BAR, TRUNK]: readonly [number, number] = [0.42, 0.5];

const jointOf = (id: string, parent: string, child: string, drop: number): IAutoMovieRigJoint => ({
  id, parent, child, frame: { ...TRIAL_ORIGIN, position: { x: 0, y: -drop, z: 0 } },
  motion: { type: "axes", axes: [{ id: "turn", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: -170, most: 170 }, rest: 0 }] },
});

/** A trunk on one leg whose joints all turn in one plane. The root is the trunk at its hip. */
const RIG: IAutoMovieRig = {
  type: "rig", id: "stands", materials: [{ id: "skin", friction: 0.8 }],
  links: ["trunk", "thigh", "shank", "foot"].map((id) => ({ id, mass: null, solids: [] })),
  joints: [jointOf("hip", "trunk", "thigh", 0), jointOf("knee", "thigh", "shank", BAR), jointOf("ankle", "shank", "foot", BAR)],
  sites: [{ id: "shoulder", material: "skin", surface: { type: "point" }, on: { type: "link", id: "trunk", frame: { ...TRIAL_ORIGIN, position: { x: 0, y: TRUNK, z: 0 } } } }],
};

test("a straight body that is asked to lean at its full length turns in its ankle alone", (): void => {
  const lean: number = 5.4;
  const [whole, turn]: readonly [number, number] = [2 * BAR + TRUNK, (lean * Math.PI) / 180];
  const stated: stateBodies.IStated = stateBodies({
    bodies: [{ rig: RIG, place: { ...TRIAL_ORIGIN, position: { x: 0, y: 2 * BAR, z: 0 } } }],
    statements: [
      wishFrame({ id: "sole", rank: 100, of: onBody("stands", "foot"), hold: { x: 0, y: 0, z: 0, turnX: 0, turnY: 0, turnZ: 0 } }),
      // The shoulder is as far from the ankle as the body is long, so no joint between them can bend.
      wishFrame({ id: "shoulder", rank: 100, of: onBody("stands", "shoulder"), hold: { y: whole * AutoMovieGeometryMath.cos(turn), z: whole * AutoMovieGeometryMath.sin(turn) } }),
    ],
    tolerance: { angle: 1 },
  });
  const solved = acceptStaged(solvePose(askPose(stated, { rounds: 20 })));
  const [hip, knee, ankle] = solved.pose.bodies[0]!.values;
  const told: string = `hip ${hip}, knee ${knee}, ankle ${ankle}, ${solved.stopped} after ${solved.rounds}`;
  assert.ok(solved.answers.every(({ outcome }) => outcome.type === "met"), told);
  near(hip!, 0, 1, told);
  near(knee!, 0, 1, told);
  near(Math.abs(ankle!), lean, 1, told);
});
