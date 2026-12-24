import {
  AutoMovieGeometryBoneIndex,
  AutoMovieGeometryFilmToleranceOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMoviePerformanceReader,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { AutoMovieMotionHumanTextile } from "@automovie/motions";
import assert from "node:assert/strict";

import { playgroundRefusal } from "../playground/package/playgroundRefusal";
import { readPerformance } from "../takes/package/readPerformance";
import type { checkSceneTakes } from "./checkSceneTakes";

/** Observe the cord, hand contact and both actors on the baked rehearsal. */
export const checkTugOfWar: checkSceneTakes.IReader = {
  scene: "tug-of-war",
  takes: [0, 2],
  read({ composition, baked, performance, compiler }): void {
    const rope = baked.textiles?.find(({ subject }) => subject === "tug-rope");
    assert(rope && rope.replaces.some(({ part }) => part === "line") && rope.status === "solved");
    const routes = ["ari", "bez"].map((subject) => {
      const action = readPerformance.actions(performance, subject, false).find(
        ({ program }) => program === "pullRope",
      );
      assert(action, `${subject} plays the material draw`);
      return action;
    });
    const grasped = cue(routes[0]!, "grasped");
    const pulled = cue(routes[0]!, "pulled");
    const released = cue(routes[0]!, "released");
    const authored = composition.performers.map((performer) => {
      const action = performer.actions.find(({ name }) => name === "pullRope");
      assert(action, `${performer.subject} declares the draw`);
      return action.params as unknown as AutoMovieMotionHumanTextile.IPull;
    });
    const ready = readPerformance.instant(performance, "rehearsal", "ready");
    for (const { approach, pull, hold } of authored) {
      assert(Math.abs(grasped - (ready + approach)) <= 1e-9, "the hands close after the declared approach");
      assert(Math.abs(pulled - (grasped + pull.seconds)) <= 1e-9, "the draw lasts as declared");
      assert(Math.abs(released - (pulled + hold)) <= 1e-9, "the drawn rope is held as declared");
    }
    assert(Math.abs(cue(routes[1]!, "grasped") - grasped) <= 1e-9);
    assert(Math.abs(cue(routes[1]!, "pulled") - pulled) <= 1e-9);
    assert(Math.abs(cue(routes[1]!, "released") - released) <= 1e-9);

    const index = Math.ceil(pulled * baked.track.fps);
    const heldTime = index / baked.track.fps;
    assert(heldTime < released, "the baked take samples both grips before release");
    const drawn = rope.frames[index]?.mesh.positions;
    const opening = rope.frames[0]?.mesh.positions;
    assert(drawn && opening && drawn.length === opening.length);
    // The particle midway along the cord travels as the first actor's hands draw.
    const middle = 3 * Math.floor(drawn.length / 6);
    const travel: IAutoMovieVector3 = {
      x: drawn[middle]! - opening[middle]!,
      y: drawn[middle + 1]! - opening[middle + 1]!,
      z: drawn[middle + 2]! - opening[middle + 2]!,
    };
    const { grasp, pull } = authored[0]!;
    const draw = AutoMovieGeometryVector3.subtract(placeOf(pull.to.left), placeOf(grasp.left.at));
    const level: IAutoMovieVector3 = { ...draw, y: 0 };
    assert(
      AutoMovieGeometryVector3.dot(travel, AutoMovieGeometryVector3.normalize(level)) >
        AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
      "the rope's middle actually travels toward the pulling end",
    );

    for (const [i, subject] of ["ari", "bez"].entries()) {
      const body = readPerformance.bodyOf(composition, subject);
      const action = routes[i]!;
      const actionContacts = performance.contacts.filter(
        (contact) => contact.performer === subject && contact.action === action.action,
      );
      assert(actionContacts.every(({ support }) => support.kind !== "person"));
      const bones = readPerformance.bones(performance, subject);
      const feetAtGrasp = bones(grasped);
      const held = bones(heldTime);
      for (const side of ["Left", "Right"] as const) {
        const lower = side === "Left" ? "left" : "right";
        const { particle } = authored[i]!.grasp[lower];
        const grip = actionContacts.find(({ part, kind }) => part === `${lower}Hand` && kind === "grip");
        assert(grip?.support.kind === "prop" && grip.support.subject === "tug-rope");
        assert.equal(grip.support.materialParticle, particle);
        assert(heldTime < grip.end);

        const socket = readPerformance.prepareBoneSite(compiler, body, `grip${side}`, subject);
        const gripPosition = socket.at(held).point;
        const material: IAutoMovieVector3 = { x: drawn[3 * particle]!, y: drawn[3 * particle + 1]!, z: drawn[3 * particle + 2]! };
        assert(AutoMovieGeometryVector3.distance(material, gripPosition) <= AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
          `${subject}'s ${lower} hand keeps the baked material contact`);

        const foot = AutoMovieGeometryBoneIndex[`${lower}Foot`];
        assert(AutoMovieGeometryVector3.distance(feetAtGrasp[foot]!.worldPosition, held[foot]!.worldPosition)
          <= AutoMovieGeometryFilmToleranceOperations.FILM_SITE, `${subject} stays planted through the draw`);
      }
      assert((["left", "right"] as const).some((side) => {
        const result = performance.softLoad("tug-rope", subject, side, { filmSecond: heldTime });
        if (!result.success) assert.fail(playgroundRefusal(result.errors, result.warnings).message);
        const load = result.value;
        return load.x ** 2 + load.y ** 2 + load.z ** 2 > 0;
      }), `${subject} receives material load through the rope`);
    }
  },
};

/** The world point of a hand's authored mark on the rope. */
function placeOf(target: IAutoMovieMotionFrameTarget): IAutoMovieVector3 {
  assert(target.type === "world", "the rehearsal marks its draw in the world");
  return target.transform.position;
}

/** Read the cue on the action's placed film clock. */
function cue(action: IAutoMoviePerformanceReader.IAction, name: string): number {
  return readPerformance.eventTime(action, name);
}
