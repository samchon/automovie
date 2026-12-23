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

/** Check the driver, team and both wheel paths at every film frame. */
export const checkChariotDrive: checkSceneTakes.IReader = {
  scene: SCENE_CHARIOT_DRIVE.id,
  takes: checkSceneTakes.list([SCENE_CHARIOT_DRIVE.id]).map(({ index }) => index),
  read({ composition, performance, compiler }): void {
    const deck = readPerformance.sitePoint(performance, "chariot", "floor");
    const wheels = readPerformance.state(performance, "chariot");
    const driver = composition.performers.find(({ subject }) => subject === "driver");
    assert(driver);
    const pose = readPerformance.bones(performance, "driver");
    const sockets = (["left", "right"] as const).map((side) =>
      readPerformance.prepareBoneFootSockets(compiler, driver.body, side, "driver"),
    );
    // A flat foot bears on its heel and ball. The toe tip clears the ground by
    // the body's own toe spring, so each point stands as high over the deck as
    // it does over the lowest one at rest.
    const rest: IAutoMovieResolvedBones = readPerformance.restBones(compiler, driver.body, "driver");
    const flat: number[] = sockets.flatMap((read) => read(rest)).map(({ point }) => point.y);
    const heights: number[] = flat.map((height) => height - Math.min(...flat));
    const horses =["near", "off"].map((id: string) => readPerformance.prop(performance, id));
    const origins: number[] = horses.map((horse) => horse(0).position.z);
    const start: IAutoMovieVector3 = deck(0);
    const plants: IAutoMovieVector3[] = [];
    // Carter 161 has 97 cm wheels and a 107 by 50 cm deck.
    const radius: number = 0.97 / 2;
    for (let frame: number = 0; frame <= performance.interval.end * FILM_FPS; ++frame) {
      const time: number = frame / FILM_FPS;
      const floor: IAutoMovieVector3 = deck(time);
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
        const lifted: number = local.y - heights[index]!;
        assert(
          lifted >= -AutoMovieGeometryFilmToleranceOperations.FILM_RIGID &&
            lifted <= AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
          `${socket.socket} stands ${lifted} m off its flat footing on the deck at ${time} s`,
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
      compiler,
    );
    assert.ok(audited.success, audited.success ? undefined : JSON.stringify(audited.errors));
    const report = readPerformance.humanVerdicts(compiler, audited.value.performance, FILM_FPS);
    assert.ok(report.success, report.success ? undefined : JSON.stringify(report.errors));
    assert.deepEqual(report.value.findings, []);
    for (const time of [5.5, performance.interval.end])
      assert(Math.abs(deck(time).z - start.z - 4) <= AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
        "the chariot stops four metres from its starting mark");
  },
};
