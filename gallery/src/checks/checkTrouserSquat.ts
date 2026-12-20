import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import { AutoMovieGeometryBoneIndex } from "@automovie/geometry";
import { AutoMovieMotionHumanPosture } from "@automovie/motions";
import { AutoMovieRenderFrameGrid } from "@automovie/render";
import assert from "node:assert/strict";

import { playgroundRefusal } from "../playground/package/playgroundRefusal";
import { playgroundTrousers } from "../playground/package/playgroundTrousers";
import type { checkSceneTakes } from "./checkSceneTakes";
import { measureWornCloth } from "./measureWornCloth";

/** Metres of cloth above and below the knee joint where a bent leg folds it. */
const KNEE: number = 0.1;

/**
 * The trousers stay off the body and within their cloth's stretch in every
 * frame, hang at their cut length while the wearer stands, and fold behind both
 * knees at the bottom of the squat.
 */
export const checkTrouserSquat: checkSceneTakes.IReader = {
  scene: "entity-trouser-bend",
  takes: [0, 1, 2, 3],
  read({ composition, performance, baked }): void {
    const { subject, wearer } = composition.garments![0]!;
    const cut = playgroundTrousers.draft(
      composition.performers.find((person) => person.subject === wearer)!.body,
    );
    assert(cut.success && cut.value.topology !== null);
    const { topology } = cut.value;
    const track = baked.textiles?.find((textile) => textile.subject === subject);
    assert(track, `${subject} is drawn`);
    assert.equal(track.frames.length, baked.track.frames);
    const soft = performance.soft(subject);
    if (!soft.success) assert.fail(playgroundRefusal(soft.errors, soft.warnings).message);

    const place = AutoMovieMotionHumanPosture.prepareColliderPlacement(
      performance.segments(wearer)[0]!.context.body,
    );
    const bones = performance.bones(wearer);
    const clearance = measureWornCloth.prepareClearance(topology);
    let lowest: number = Infinity;
    let deepest: number = 0;
    for (const [frame, { mesh: { positions } }] of track.frames.entries()) {
      const time: number = AutoMovieRenderFrameGrid.time(frame, baked.duration, baked.track.fps);
      const native = soft.value(time);
      assert.equal(positions.length, native.length);
      assert(positions.every((value, i) => value === native[i]), `the drawn cloth differs at ${time} s`);
      const posed = bones(time);
      const gap: number = clearance(positions, place(posed));
      assert(gap >= -AutoMovieCoreFilmTolerance.RIGID, `the cloth lies ${-gap} m inside the body at ${time} s`);
      const extension: number = measureWornCloth.extension(topology, positions);
      assert(extension <= playgroundTrousers.STRETCH, `the cloth stretches by ${extension} at ${time} s`);
      const { y } = posed[AutoMovieGeometryBoneIndex.hips]!.worldPosition;
      if (y < lowest) {
        lowest = y;
        deepest = frame;
      }
    }

    const first = track.frames[0]!.mesh.positions;
    for (const positions of [first, track.frames.at(-1)!.mesh.positions]) {
      const rise: number = measureWornCloth.rise(topology, positions, "waist");
      assert(rise <= AutoMovieCoreFilmTolerance.RIGID, `the cloth stands ${rise} m above the waist`);
      for (const side of ["left", "right"] as const) {
        const drop: number = measureWornCloth.drop(topology, positions, "waist", `${side}.cuff`);
        assert(Math.abs(drop - 1) <= playgroundTrousers.STRETCH, `the ${side} leg hangs ${drop} of its cut length`);
      }
    }
    const standing = bones(0);
    for (const side of ["left", "right"] as const) {
      const knee = standing[AutoMovieGeometryBoneIndex[`${side}LowerLeg`]]!.worldPosition.y;
      const patch = measureWornCloth.patch(topology, first, `${side}Back`, knee, KNEE);
      const { span, area } = measureWornCloth.fold(topology, track.frames[deepest]!.mesh.positions, patch);
      assert(area >= 1 - playgroundTrousers.STRETCH, `the cloth behind the ${side} knee shrinks to ${area}`);
      assert(span <= 1 - playgroundTrousers.STRETCH, `the cloth behind the ${side} knee spans ${span} without a fold`);
    }
  },
};
