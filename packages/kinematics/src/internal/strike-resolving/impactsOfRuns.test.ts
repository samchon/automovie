import type { AutoMoviePhysicsLooseSimulation } from "@automovie/physics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { atMoment } from "../test/trial/atMoment";
import { momentAt } from "../test/trial/momentAt";
import { timeStaging } from "../test/trial/timeStaging";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { impactsOfRuns } from "./impactsOfRuns";

type IEvent = AutoMoviePhysicsLooseSimulation.IEvent;

const { staging } = timeStaging({
  ...TRIAL_SETTING, id: "met", end: atMoment("end"), bodies: [], statements: [momentAt("begin", 0), momentAt("end", 4)],
});
const part = (body: number): IEvent["a"] => ({ body, link: null, loose: null });
const up = { x: 0, y: 1, z: 0 };
const impact: IEvent = {
  second: 1.5, statement: 1, kind: "impact", a: part(0), b: part(2), point: { x: 1, y: 2, z: 3 }, impulse: { x: 0, y: 4, z: 0 }, normal: up, speed: 2,
};

describe("Impacts of what moved by itself", (): void => {
  test("simultaneous impacts of the same bodies retain distinct ordered links", () => {
    const links = new Map<Int32Array, readonly [number | null, number | null]>();
    const events = impactsOfRuns(staging, [{ events: [3, 0].map((link) => ({
      ...impact, a: { ...part(0), link }, b: { ...part(2), link: 1 },
    })) }], links);
    assert.deepEqual(events.map(({ bodies }) => links.get(bodies)), [[3, 1], [0, 1]]);
    assert.equal(links.size, 2);
  });

  test("one keeps its place, push, normal and speed, and names its statement and both bodies", (): void => {
    assert.deepEqual(impactsOfRuns(staging, [{ events: [impact] }]), [{
      second: 1.5, kind: "impact", statement: staging.statements[1]!.address, bodies: Int32Array.of(0, 2), relation: -1,
      point: impact.point, impulse: impact.impulse, normal: up, speed: 2,
    }]);
  });

  test("a hold that lets go is none", (): void => {
    assert.deepEqual(impactsOfRuns(staging, [{ events: [{ ...impact, kind: "parted", normal: null, speed: null }] }]), []);
  });

  test("one that nobody stated has an empty address, and a body that meets itself stands once", (): void => {
    const [found] = impactsOfRuns(staging, [{ events: [] }, { events: [{ ...impact, statement: -1, b: part(0) }] }]);
    assert.deepEqual([found!.statement, found!.bodies], [{ path: [], passes: [] }, Int32Array.of(0)]);
  });
});
