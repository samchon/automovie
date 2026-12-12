import { qclose, vclose } from "@automovie/config";
import type {
  IAutoMovieMotionChain,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareAdvance } from "./prepareAdvance";
import { prepareLeggedArticulationClosure } from "./prepareLeggedArticulationClosure";
import { prepareLeggedArticulationProjection } from "./prepareLeggedArticulationProjection";

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const ROOT: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: IDENTITY,
};
const DOWN: IAutoMovieVector3 = { x: 0, y: -1, z: 0 };

// ozz-animation 744eb9d, ik_two_bone_job_tests.cc, Pole, rotated into
// the sagittal plane. Fix the two unit links at a right angle and attach
// one more unit link. Its joint lies on a sphere of radius sqrt(2).
test("holds the foot when a joint stop fixes the proximal span", (): void => {
  const chain: IAutoMovieMotionChain.ILink[] = [
    { link: "upper", rest: ROOT, limit: { type: "free" } },
    {
      link: "lower",
      rest: { position: DOWN, rotation: { ...IDENTITY, x: -Math.SQRT1_2, w: Math.SQRT1_2 } },
      limit: { type: "clinical", constraint: { flexion: null, abduction: null, twist: null } },
    },
    {
      link: "distal",
      rest: { position: DOWN, rotation: { ...IDENTITY, x: Math.SQRT1_2, w: Math.SQRT1_2 } },
      limit: { type: "free" },
    },
    { link: "foot", rest: { position: DOWN, rotation: IDENTITY }, limit: { type: "free" } },
  ];
  const advances: ReturnType<typeof prepareAdvance>[] =
    chain.map(({ rest }) => prepareAdvance(rest));
  const close: ReturnType<typeof prepareLeggedArticulationClosure> =
    prepareLeggedArticulationClosure(
      chain, DOWN, prepareLeggedArticulationProjection(chain), advances,
    );
  // sqrt(4.25) lies strictly between sqrt(2) - 1 and sqrt(2) + 1.
  const tip: IAutoMovieVector3 = { x: 0, y: -2, z: 0.5 };
  const turns: IAutoMovieQuaternion[] =
    close(ROOT, chain.map(() => IDENTITY), tip, IDENTITY);
  let foot: IAutoMovieRigidTransform = ROOT;
  for (const [i, advance] of advances.entries()) foot = advance(foot, turns[i]!);
  assert.ok(qclose(turns[1]!, IDENTITY, 1e-12));
  assert.ok(vclose(foot.position, tip, 1e-9), JSON.stringify(foot.position));
  assert.ok(qclose(foot.rotation, IDENTITY, 1e-12));
});

// With the upper link fixed, the two remaining unit segments can bend
// between the fixed knee and any point strictly inside the 2 m sphere.
test("the distal pair closes a plant with an immobile upper link", (): void => {
  const chain: IAutoMovieMotionChain.ILink[] = [
    {
      link: "upper",
      rest: ROOT,
      limit: { type: "clinical", constraint: { flexion: null, abduction: null, twist: null } },
    },
    ...["lower", "distal", "foot"].map((link): IAutoMovieMotionChain.ILink => ({
      link, rest: { position: DOWN, rotation: IDENTITY }, limit: { type: "free" },
    })),
  ];
  const advances: ReturnType<typeof prepareAdvance>[] =
    chain.map(({ rest }) => prepareAdvance(rest));
  const close: ReturnType<typeof prepareLeggedArticulationClosure> =
    prepareLeggedArticulationClosure(
      chain, DOWN, prepareLeggedArticulationProjection(chain), advances,
    );
  const tip: IAutoMovieVector3 = { x: 0, y: -2, z: 0.5 };
  const turns: IAutoMovieQuaternion[] =
    close(ROOT, chain.map(() => IDENTITY), tip, IDENTITY);
  let foot: IAutoMovieRigidTransform = ROOT;
  for (const [i, advance] of advances.entries()) foot = advance(foot, turns[i]!);
  assert.ok(qclose(turns[0]!, IDENTITY, 1e-12));
  assert.ok(vclose(foot.position, tip, 1e-9), JSON.stringify(foot.position));
  assert.ok(qclose(foot.rotation, IDENTITY, 1e-12));
});
