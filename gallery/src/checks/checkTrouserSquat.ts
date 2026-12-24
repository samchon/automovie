import { AutoMovieCompiler } from "@automovie/compiler";
import {
  AutoMovieGeometryBoneIndex,
  AutoMovieGeometryFilmToleranceOperations,
} from "@automovie/geometry";
import { AutoMovieRenderFrameGrid } from "@automovie/render";
import assert from "node:assert/strict";

import { PlaygroundBodies } from "../playground/package/PlaygroundBodies";
import { playgroundRefusal } from "../playground/package/playgroundRefusal";
import { playgroundGarments } from "../playground/package/playgroundGarments";
import { readPerformance } from "../takes/package/readPerformance";
import type { checkSceneTakes } from "./checkSceneTakes";
import { measureWornCloth } from "./measureWornCloth";
import { prepareDrawnWearer } from "./prepareDrawnWearer";

/** Metres of cloth above and below the knee joint where a bent leg folds it. */
const KNEE: number = 0.1;

/**
 * The trousers stay off the drawn body and within their cloth's stretch in every
 * frame, hang at their cut length while the wearer stands, and fold behind both
 * knees at the bottom of the squat.
 */
export const checkTrouserSquat: checkSceneTakes.IReader = {
  scene: "entity-trouser-bend",
  takes: [0, 1, 2, 3],
  read({ composition, performance, baked, compiler: played }): void {
    const garment = composition.garments![0]!;
    const { subject, wearer, layer: { garment: pattern, stretch } } = garment;
    const body = readPerformance.bodyOf(composition, wearer);
    const compiler: AutoMovieCompiler = played ?? new AutoMovieCompiler();
    try {
      const cut = compiler.model.product(pattern, { type: "cut" });
      assert(cut.success && cut.value.topology !== null);
      const { topology } = cut.value;
      const track = baked.textiles?.find((textile) => textile.subject === subject);
      assert(track, `${subject} is drawn`);
      assert.equal(track.frames.length, baked.track.frames);

      const dressing = playgroundGarments.dressing(composition, wearer, new Map());
      assert(dressing, `${wearer} is a performer`);
      const clear = prepareDrawnWearer(dressing, PlaygroundBodies.source(body, wearer), compiler);
      const faces: number[] = topology.indices.map((row) => topology.particles[row]!);
      const bones = readPerformance.bones(performance, wearer);
      const inspect = measureWornCloth.prepare(topology, compiler);
      let lowest: number = Infinity;
      let deepest: number = 0;
      let deepestTime: number = 0;
      for (const [frame, { mesh: { positions } }] of track.frames.entries()) {
        const time: number = AutoMovieRenderFrameGrid.time(frame, baked.duration, baked.track.fps);
        const native = performance.soft(subject, { filmSecond: time });
        if (!native.success) assert.fail(playgroundRefusal(native.errors, native.warnings).message);
        assert.equal(positions.length, native.value.length);
        assert(positions.every((value, i) => value === native.value[i]), `the drawn cloth differs at ${time} s`);
        const posed = bones(time);
        const gap: number = clear(posed, positions, faces);
        assert(gap >= -AutoMovieGeometryFilmToleranceOperations.FILM_RIGID, `the cloth lies ${-gap} m inside the body at ${time} s`);
        const extension: number = inspect.extension(positions);
        assert(extension <= stretch, `the cloth stretches by ${extension} at ${time} s`);
        const { y } = posed[AutoMovieGeometryBoneIndex.hips]!.worldPosition;
        if (y < lowest) {
          lowest = y;
          deepest = frame;
          deepestTime = time;
        }
      }

      const first = track.frames[0]!.mesh.positions;
      for (const positions of [first, track.frames.at(-1)!.mesh.positions]) {
        const rise: number = inspect.rise(positions, "waist");
        assert(rise <= AutoMovieGeometryFilmToleranceOperations.FILM_RIGID, `the cloth stands ${rise} m above the waist`);
        for (const side of ["left", "right"] as const) {
          const drop: number = inspect.drop(positions, "waist", `${side}.cuff`);
          assert(Math.abs(drop - 1) <= stretch, `the ${side} leg hangs ${drop} of its cut length`);
        }
      }
      const atDeepest = bones(deepestTime);
      for (const side of ["left", "right"] as const) {
        const knee = atDeepest[AutoMovieGeometryBoneIndex[`${side}LowerLeg`]]!.worldPosition.y;
        const { span, area } = inspect.fold(track.frames[deepest]!.mesh.positions, {
          panel: `${side}Back`,
          height: knee,
          reach: KNEE,
        });
        assert(area >= 1 - stretch, `the cloth behind the ${side} knee shrinks to ${area}`);
        assert(span <= 1 - stretch, `the cloth behind the ${side} knee spans ${span} without a fold`);
      }
    } finally {
      if (!played) compiler.close();
    }
  },
};
