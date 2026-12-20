import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieMotionHumanPerformer,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanSignature, AutoMovieMotionHumanVerdicts } from "@automovie/motions";
import assert from "node:assert/strict";

import { SCENE_CHARIOT_DRIVE } from "../scenes/data/SCENE_CHARIOT_DRIVE";
import { FILM_FPS } from "../takes/FILM_FPS";
import { checkSceneTakes } from "./checkSceneTakes";
import { requireSceneResult } from "./requireSceneResult";

/** Check the driver, team and both wheel paths at every film frame. */
export const checkChariotDrive: checkSceneTakes.IReader = {
  scene: SCENE_CHARIOT_DRIVE.id,
  takes: checkSceneTakes.list([SCENE_CHARIOT_DRIVE.id]).map(({ index }) => index),
  read({ performance }): void {
    const deck: ReturnType<typeof performance.site> = performance.site("chariot", "floor");
    const wheels: ReturnType<typeof performance.state> = performance.state("chariot");
    const driver: IAutoMovieMotionHumanPerformer | undefined =
      performance.performers.find(({ subject }) => subject === "driver");
    assert(driver);
    const pose: ReturnType<typeof performance.bones> = performance.bones("driver");
    const sockets: ReturnType<typeof AutoMovieMotionHumanSignature.prepareFootSockets>[] =
      (["left", "right"] as const).map((side) =>
        AutoMovieMotionHumanSignature.prepareFootSockets(driver.body, side),
      );
    const horses: ReturnType<typeof performance.prop>[] =
      ["near", "off"].map((id: string) => performance.prop(id));
    const origins: number[] = horses.map((horse) => horse(0).position.z);
    const start: IAutoMovieVector3 = requireSceneResult(deck(0)).position;
    const plants: IAutoMovieVector3[] = [];
    // Carter 161 has 97 cm wheels and a 107 by 50 cm deck.
    const radius: number = 0.97 / 2;
    for (let frame: number = 0; frame <= performance.end * FILM_FPS; ++frame) {
      const time: number = frame / FILM_FPS;
      const floor: IAutoMovieVector3 = requireSceneResult(deck(time)).position;
      const travel: number = floor.z - start.z;
      const braking: number = Math.min(1, Math.max(0, time - 4.5));
      const expected: number = 0.8 * Math.min(time, 5.5) - 0.4 * braking ** 2;
      assert(Math.abs(travel - expected) <= AutoMovieCoreFilmTolerance.SITE,
        `The chariot leaves its walking and braking path at ${time} s`);
      const state: Record<string, number> = wheels(time);
      for (const spin of ["leftSpin", "rightSpin"]) {
        const error: number = state[spin]! * Math.PI / 180 - travel / radius;
        assert(Math.abs(Math.atan2(Math.sin(error), Math.cos(error))) * radius <= AutoMovieCoreFilmTolerance.SLIP,
          `${spin} slips at ${time} s`);
      }
      for (const [index, horse] of horses.entries()) {
        const station: IAutoMovieVector3 = horse(time).position;
        assert(Math.abs(station.x - (index === 0 ? 0.6 : -0.6)) <= AutoMovieCoreFilmTolerance.SITE);
        assert(Math.abs(station.z - origins[index]! - travel) <= AutoMovieCoreFilmTolerance.SITE,
          `Horse ${index} leaves its station at ${time} s`);
      }
      const bones: IAutoMovieResolvedBones = pose(time);
      for (const [index, socket] of sockets.flatMap((read) => read(bones)).entries()) {
        const local: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(socket.point, floor);
        assert(Math.abs(local.x) <= 1.07 / 2 && Math.abs(local.z) <= 0.5 / 2,
          `${socket.socket} leaves the deck at ${time} s`);
        assert(local.y >= -AutoMovieCoreFilmTolerance.RIGID && local.y <= AutoMovieCoreFilmTolerance.SITE,
          `${socket.socket} is ${local.y} m above the deck at ${time} s`);
        if (frame === 0) plants.push(local);
        else assert(AutoMovieGeometryVector3.distance(local, plants[index]!) <= AutoMovieCoreFilmTolerance.SLIP,
          `${socket.socket} slides at ${time} s`);
      }
    }
    assert.deepEqual(AutoMovieMotionHumanVerdicts.read(performance, FILM_FPS).findings, []);
    for (const time of [5.5, performance.end])
      assert(Math.abs(requireSceneResult(deck(time)).position.z - start.z - 4) <= AutoMovieCoreFilmTolerance.SITE,
        "the chariot stops four metres from its starting mark");
  },
};
