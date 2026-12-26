import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieDirections, IAutoMovieRig, IAutoMovieStaging, IAutoMovieStagingResult } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import { firstWay } from "../leg-solving/firstWay";
import { layBase } from "../root-carrying/layBase";
import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createBarLink } from "../test/trial/createBarLink";
import { meetAt } from "../test/trial/meetAt";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { offsetFrom } from "../test/trial/offsetFrom";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { placeGround } from "../test/trial/placeGround";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";
import { askLed } from "./askLed";
import { findMassGroups } from "./findMassGroups";
import { leadsOfContacts } from "./leadsOfContacts";
import { prepareMassReaders } from "./prepareMassReaders";

const OPEN = { type: "open" } as const;
const TURNS: IAutoMovieDirections = { turnX: OPEN, turnY: OPEN, turnZ: OPEN };

/** Metres up the trunk from its root to its flank, and to the common centre with the leg below it. */
const [FLANK, CENTRE] = [0.3, 0.2];

/** A trunk of 8 kg with a flank, on a leg of 2 kg that turns under it. */
const createTrunkRig = (): IAutoMovieRig => {
  const bar = (id: string, from: number, to: number, mass: number) => createBarLink({
    id, from: { x: 0, y: from, z: 0 }, to: { x: 0, y: to, z: 0 }, radius: 0.05, material: "surface", mass, centre: 0.5, gyration: 0.3,
  });
  const site = (id: string, link: string, y: number) => ({
    id, material: "surface", surface: { type: "point" as const },
    on: { type: "link" as const, id: link, frame: { ...TRIAL_ORIGIN, position: { x: 0, y, z: 0 } } },
  });
  return {
    type: "rig", id: "trunk",
    materials: [{ id: "surface", friction: 0.6, restitution: 0, compliance: 0, damping: 0 }],
    links: [bar("body", 0, 0.6, 8), bar("leg", -0.4, 0, 2)],
    joints: [{
      id: "hip", parent: "body", child: "leg", frame: TRIAL_ORIGIN,
      motion: { type: "axes", axes: [{ id: "bend", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: -90, most: 90 }, rest: 0 }] },
    }],
    sites: [site("flank", "body", FLANK), site("sole", "leg", -0.4)],
  };
};

/** The trunk leans by 30 degrees within a second, with its flank at a rail and its leg on the ground. */
const leansAt = (hold: IAutoMovieDirections): IAutoMovieStaging => ({
  ...TRIAL_SETTING, id: "leans", end: atMoment("end"),
  bodies: [placeGround(), placeBody("trunk", createTrunkRig(), { place: { ...TRIAL_ORIGIN, position: { x: 0, y: 0.4, z: 0 } } })],
  statements: [
    momentAt("begin", 0), momentAt("end", 1),
    meetAt("rail", spanOf(atMoment("begin")), offsetFrom(onBody("ground", "floor"), { x: 0, y: 0.4 + FLANK, z: 0 }), onBody("trunk", "flank"), { hold: { ...TURNS, ...hold } }),
    meetAt("ground", spanOf(atMoment("begin")), onBody("ground", "floor"), onBody("trunk", "sole"), { hold: TURNS }),
    {
      type: "goal", id: "lean", when: { type: "moment", at: atMoment("end") },
      aim: { type: "frame", in: TRIAL_WORLD, frame: onBody("trunk"), hold: { x: OPEN, y: OPEN, z: OPEN, turnX: { type: "held", value: 30 } } },
    },
  ],
});

test("a contact without a joint to the root leads the mass as the root turns over it, but for what it leaves open", (): void => {
  for (const [hold, axes] of [[{}, []], [{ y: OPEN }, ["y"]], [{ x: OPEN, y: OPEN }, ["x", "y"]]] as const)
    withTimed(leansAt(hold), (timed): void => {
      const step: number = timed.steps.findIndex(({ stretches }) => stretches.some(({ body }) => body === 1));
      const { pieces, outside } = valueOf(firstWay(timed, { ...valueOf(layBase(timed)), led: [], corrections: [], masses: [] }, step));
      const group = valueOf(findMassGroups(timed, pieces, step, askLed(timed, step), outside)).groups[0]!;
      const leads: readonly AutoMovieKinematicsMassMovement.ILead[] =
        valueOf(leadsOfContacts(timed, pieces, group, group.phases[0]!, prepareMassReaders(timed, pieces)));
      // The sole has the hip between itself and the root, so only the flank leads.
      assert.equal(leads.length, 1, JSON.stringify(hold));
      const [{ way, open }] = leads as readonly [AutoMovieKinematicsMassMovement.ILead];
      assert.deepEqual(open.map(({ x, y, z }) => (["x", "y", "z"] as const).filter((_, index) => Math.abs([x, y, z][index]!) > 0.5)).flat(), axes);
      let greatest: number = 0;
      for (const second of [0, 0.25, 0.5, 0.75, 1]) {
        const [a, b, c, d]: readonly number[] =evaluateStagedCurve(pieces.find(({ body }) => body === 1)!.attitude!, second);
        const turned = AutoMovieGeometryQuaternion.rotateVector(
          AutoMovieGeometryQuaternion.normalize({ x: a!, y: b!, z: c!, w: d! }), { x: 0, y: CENTRE - FLANK, z: 0 },
        );
        const [x, y, z]: readonly number[] =evaluateStagedCurve(way, second);
        near(x!, 0, 0.001, `across at ${second} s`);
        near(y!, 0.4 + FLANK + turned.y, 0.001, `up at ${second} s`);
        near(z!, turned.z, 0.001, `ahead at ${second} s`);
        greatest = Math.max(greatest, Math.abs(z!));
      }
      near(greatest, 0.05, 0.001, "The lean brings the centre back by half of what it lies under the flank");
    });
});

function valueOf<Value>(result: IAutoMovieStagingResult<Value, unknown>): Value {
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors.map(({ segments, reason }) => ({ segments, reason }))));
  return result.value;
}
