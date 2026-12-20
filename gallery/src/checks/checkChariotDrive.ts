import {
  AutoMovieGeometryFilmToleranceOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieResolvedBones, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";

import { PlaygroundPerformance } from "../playground/package/PlaygroundPerformance";
import { SCENE_CHARIOT_DRIVE } from "../scenes/data/SCENE_CHARIOT_DRIVE";
import { FILM_FPS } from "../takes/FILM_FPS";
import { readPerformance } from "../takes/package/readPerformance";
import { checkSceneTakes } from "./checkSceneTakes";
import { requireSceneResult } from "./requireSceneResult";

/** Check the driver, team and both wheel paths at every film frame. */
export const checkChariotDrive: checkSceneTakes.IReader = {
  scene: SCENE_CHARIOT_DRIVE.id,
  takes: checkSceneTakes.list([SCENE_CHARIOT_DRIVE.id]).map(({ index }) => index),
  read({ composition, performance }): void {
    const deck = readPerformance.site(performance, "chariot", "floor");
    const wheels = readPerformance.state(performance, "chariot");
    const driver = composition.performers.find(({ subject }) => subject === "driver");
    assert(driver);
    const pose = readPerformance.bones(performance, "driver");
    const sockets = (["left", "right"] as const).map((side) =>
      readPerformance.prepareBoneFootSockets(driver.body, side, "driver"),
    );
    const horses = ["near", "off"].map((id: string) => readPerformance.prop(performance, id));
    const origins: number[] = horses.map((horse) => horse(0).position.z);
    const start: IAutoMovieVector3 = requireSceneResult(deck(0)).position;
    const plants: IAutoMovieVector3[] = [];
    // Carter 161 has 97 cm wheels and a 107 by 50 cm deck.
    const radius: number = 0.97 / 2;
    for (let frame: number = 0; frame <= performance.interval.end * FILM_FPS; ++frame) {
      const time: number = frame / FILM_FPS;
      const floor: IAutoMovieVector3 = requireSceneResult(deck(time)).position;
      const travel: number = floor.z - start.z;
      const braking: number = Math.min(1, Math.max(0, time - 4.5));
      const expected: number = 0.8 * Math.min(time, 5.5) - 0.4 * braking ** 2;
      assert(Math.abs(travel - expected) <= AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
        `The chariot leaves its walking and braking path at ${time} s`);
      const state: Record<string, number> = wheels(time);
      for (const spin of ["leftSpin", "rightSpin"]) {
        const error: number = state[spin]! * Math.PI / 180 - travel / radius;
        assert(Math.abs(Math.atan2(Math.sin(error), Math.cos(error))) * radius <= AutoMovieGeometryFilmToleranceOperations.FILM_SLIP,
          `${spin} slips at ${time} s`);
      }
      for (const [index, horse] of horses.entries()) {
        const station: IAutoMovieVector3 = horse(time).position;
        assert(Math.abs(station.x - (index === 0 ? 0.6 : -0.6)) <= AutoMovieGeometryFilmToleranceOperations.FILM_SITE);
        assert(Math.abs(station.z - origins[index]! - travel) <= AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
          `Horse ${index} leaves its station at ${time} s`);
      }
      const bones: IAutoMovieResolvedBones = pose(time);
      for (const [index, socket] of sockets.flatMap((read) => read(bones)).entries()) {
        const local: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(socket.point, floor);
        assert(Math.abs(local.x) <= 1.07 / 2 && Math.abs(local.z) <= 0.5 / 2,
          `${socket.socket} leaves the deck at ${time} s`);
        assert(
          local.y >= -AutoMovieGeometryFilmToleranceOperations.FILM_RIGID &&
            local.y <= AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
          `${socket.socket} is ${local.y} m above the deck at ${time} s`,
        );
        if (frame === 0) plants.push(local);
        else assert(AutoMovieGeometryVector3.distance(local, plants[index]!) <= AutoMovieGeometryFilmToleranceOperations.FILM_SLIP,
          `${socket.socket} slides at ${time} s`);
      }
    }
    const people = composition.performers.map(({ subject }) => subject);
    const audited = PlaygroundPerformance.prepare(
      composition,
      undefined,
      undefined,
      false,
      { keypoints: people, shapes: people, mass: people },
    );
    assert.ok(audited.success, audited.success ? undefined : JSON.stringify(audited.errors));
    const report = readPerformance.humanVerdicts(audited.value.performance, FILM_FPS);
    assert.ok(report.success, report.success ? undefined : JSON.stringify(report.errors));
    assert.deepEqual(report.value.findings, []);
    for (const time of [5.5, performance.interval.end])
      assert(Math.abs(requireSceneResult(deck(time)).position.z - start.z - 4) <= AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
        "the chariot stops four metres from its starting mark");
  },
};
