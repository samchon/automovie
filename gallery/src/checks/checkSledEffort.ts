import { AutoMovieEngineBoneIndex, AutoMovieEngineFilmTolerance, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanSegment } from "@automovie/interface";
import { strict as assert } from "node:assert";

import type { checkSceneTakes } from "./checkSceneTakes";

/** Read the distinct planted press and moving drag in the published takes. */
export const checkSledEffort: readonly checkSceneTakes.IReader[] = [
  { scene: "stuck-sled", takes: [0, 2], read: press },
  { scene: "trailing-sled", takes: [0, 2], read: drag },
];

function press({ performance }: checkSceneTakes.IPlayed): void {
  const acts = performance.segments("ath").filter(({ name }) => name === "pushPull");
  assert.equal(acts.length, 3);
  const sled = performance.prop("sled");
  const standing = performance.bones("ath");
  const start = sled(0);
  for (const [index, id] of ["push-light", "push-firm", "pull-light"].entries()) {
    const contact = performance.time({ of: id, event: "press" });
    const release = performance.time({ of: id, event: "release" });
    assert(release > contact, `${id} bears before releasing`);
    const middle = (contact + release) / 2;
    const action = acts[index]!;
    handPair(action, middle, "bear");
    for (const time of [contact, middle, release]) {
      assert.deepEqual(sled(time), start, `${id} leaves the sled at rest`);
      for (const part of ["leftFoot", "rightFoot"] as const) {
        const bone = AutoMovieEngineBoneIndex[part];
        const drift = AutoMovieEngineVector3.distance(
          standing(time)[bone]!.worldPosition,
          standing(contact)[bone]!.worldPosition,
        );
        assert(drift <= AutoMovieEngineFilmTolerance.SITE, `${part} slips during ${id}`);
      }
    }
  }
}

function drag({ performance }: checkSceneTakes.IPlayed): void {
  const roll = performance.time({ of: "drag", event: "roll" });
  const release = performance.time({ of: "drag", event: "release" });
  assert(release > roll, "the loaded sled travels before release");
  const sled = performance.prop("sled");
  const left = performance.site("sled", "right");
  const right = performance.site("sled", "left");
  const hips = performance.bones("ath");
  const action = performance.segments("ath").find(({ name }) => name === "pushPull");
  assert(action);
  const middle = (roll + release) / 2;
  handPair(action, middle, "grip");
  for (const time of [roll, middle, release]) {
    const hip = hips(time)[AutoMovieEngineBoneIndex.hips]!.worldPosition;
    assert(left(time).position.z < hip.z && right(time).position.z < hip.z, "both handles trail the hips");
  }
  assert(sled(release).position.z - sled(roll).position.z > 1, "the sled follows the athlete down the lane");
  assert.deepEqual(sled(performance.end), sled(release), "the floor load rests at release");
}

function handPair(action: IAutoMovieMotionHumanSegment, at: number, expected: "bear" | "grip"): void {
  const share = (at - action.offset) / action.motion.end;
  const hands = action.motion.contacts.filter(({ start, end, kind, support }) =>
    start <= share && share < end && kind === expected && support.kind === "prop" && support.subject === "sled",
  );
  assert.deepEqual(hands.map(({ part }) => part).sort(), ["leftHand", "rightHand"]);
}
