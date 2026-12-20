import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import { AutoMovieGeometryBoneIndex, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieMotionHumanSegment } from "@automovie/interface";
import { strict as assert } from "node:assert";

import { requireSceneResult } from "./requireSceneResult";
import { SceneArchetype } from "../scenes/package/SceneArchetype";
import type { checkSceneTakes } from "./checkSceneTakes";
import { sceneAffordanceFrame } from "./sceneAffordanceFrame";

/** Observe the real tool, jack and wheel as the service sequence plays. */
export const checkWheelService: checkSceneTakes.IReader = {
  scene: "wheel-service",
  takes: [0, 2],
  read: ({ performance, composition }): void => {
    const time = (of: string, event: string): number => requireSceneResult(performance.time({ of, event }));
    const loosened: number = time("loosen", "turned");
    const raised: number = time("raise", "turned");
    const removed: number = time("wheel", "removed");
    const seated: number = time("wheel", "mounted");
    const lowered: number = time("lower", "turned");
    const tightened: number = time("tighten", "turned");
    assert(loosened < raised && raised < removed && removed < seated && seated < lowered && lowered < tightened);

    const bones = performance.bones("mechanic");
    for (const [begin, end] of [
      [time("loosen", "engaged"), loosened],
      [time("raise", "engaged"), raised],
      [time("wheel", "supported"), seated],
      [time("lower", "engaged"), lowered],
      [time("tighten", "engaged"), tightened],
    ] as const) {
      const first = bones(begin);
      const last = bones(end);
      for (const name of ["leftLowerLeg", "rightLowerLeg", "leftFoot", "rightFoot"] as const) {
        const slot = AutoMovieGeometryBoneIndex[name];
        const drift = AutoMovieGeometryVector3.distance(first[slot]!.worldPosition, last[slot]!.worldPosition);
        assert(drift <= AutoMovieCoreFilmTolerance.SITE, `${name} drifts ${drift} m during wheel service`);
      }
    }

    const nut = performance.state("fastener");
    assert.equal(nut(loosened)["turn"], -90);
    assert.equal(nut(tightened)["turn"], 0);
    const jack = performance.state("jack");
    assert(jack(raised)["lift"]! > 0);
    assert.equal(jack(lowered)["lift"], 0);
    const hub = performance.prop("hub");
    assert(hub(raised).position.y > hub(0).position.y, "the hub follows the raised saddle");
    assert.equal(hub(lowered).position.y, hub(0).position.y);

    const action: IAutoMovieMotionHumanSegment | undefined = performance.segments("mechanic")
      .find(({ name }) => name === "reseatWheel");
    assert(action);
    const share: number = (removed - action.offset) / action.motion.end;
    const hands = action.motion.contacts.filter(({ start, end, support }) =>
      start <= share && share < end && support.kind === "prop" && support.subject === "wheel",
    );
    assert.deepEqual(hands.map(({ part }) => part).sort(), ["leftHand", "rightHand"]);

    function mount(subject: string): (seconds: number) => sceneAffordanceFrame.AtTime {
      const object = composition.objects?.find((item) => item.subject === subject);
      assert(object, `The service rig needs ${subject}`);
      return sceneAffordanceFrame.prepare(performance, SceneArchetype.model(object), subject);
    }
    const hubMount = mount("hub");
    const wheelMount = mount("wheel");
    function separation(seconds: number): number {
      return AutoMovieGeometryVector3.distance(
        hubMount(seconds)("mount").pose.translation,
        wheelMount(seconds)("mount").pose.translation,
      );
    }
    assert(separation(removed) > 0.075, "the wheel clears the pilot");
    assert(separation(seated) <= AutoMovieCoreFilmTolerance.SITE, "the same wheel reseats on the hub");
    assert(separation(lowered) <= AutoMovieCoreFilmTolerance.SITE, "the installed wheel follows the lowered hub");
  },
};
