import type { IAutoMovieFrameReference, IAutoMovieResolvedStaging, IAutoMovieStagingResult, IAutoMovieStagingStatement } from "@automovie/interface";
import type { AutoMovieKinematicsFrameReading } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { atMoment } from "../test/trial/atMoment";
import { cartWithout } from "../test/trial/cartWithout";
import { createDrive } from "../test/trial/createDrive";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { withTimed } from "../test/trial/withTimed";
import type { IPasses } from "./IPasses";
import type { ITimed } from "./ITimed";
import type { IWorlds } from "./IWorlds";
import { groundMovement } from "./groundMovement";
import { playSteps } from "./playSteps";
import { readFrameCurves } from "./readFrameCurves";
import { stagingFinding } from "./stagingFinding";
import { trackWorlds } from "./trackWorlds";

const { distance } = TRIAL_SETTING.tolerance;

const valueOf = <Value>(result: IAutoMovieStagingResult<Value, unknown>): Value => {
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors.map(({ segments, reason }) => ({ segments, reason }))));
  return result.value;
};

/** The cart stands aside from its way at half of the time. */
const EVADES: IAutoMovieStagingStatement = goalOnPlace("evades", atMoment("half"), onBody("cart"), { x: 1, y: 0, z: 2 });

/** A body comes to a frame at a moment. */
const reach = (id: string, body: string, within: IAutoMovieFrameReference, moment: string = "half"): IAutoMovieStagingStatement => {
  const goal = goalOnPlace(id, atMoment(moment), onBody(body), { x: 0, y: 0, z: 0 });
  return goal.aim.type === "frame" ? { ...goal, aim: { ...goal.aim, in: within } } : goal;
};

const worldsOf = ({ passes }: ITimed, play: IWorlds["play"]): IWorlds => ({ passes, silent: new Set(), played: new Map(), play });

/** Plays every pass at the seconds that stand. What it asks for belongs to the movement that is played. */
const whole = (timed: ITimed, inside: IWorlds | null): ReturnType<IWorlds["play"]> => {
  const played = playSteps(timed, { durations: [], limits: new Map(), wanted: [], counts: new Map() }, null, inside);
  if (!played.success) return played;
  assert.ok(played.value.type === "played", "the seconds stand");
  return { success: true, value: played.value };
};

const placeAt = ({ place, attitude }: AutoMovieKinematicsFrameReading.ITrack, second: number): readonly [number, number, number] => {
  const { x, y, z } = readFrameCurves(place, attitude, second, "right").at.position;
  return [x, y, z];
};

/** The numbers of the statements that ask for something. */
const speaking = ({ statements }: IAutoMovieResolvedStaging): readonly string[] =>
  statements.filter(({ statement }) => statement.type !== "instant").map(({ address }) => address.path[0]!);

describe("Frames that are read from a movement without some statements", (): void => {
  test("each is where the others alone bring its body", (): void => {
    for (const [silent, expected] of [["evades", [0, 0, 2]], ["drives", [1, 0, 2]]] as const)
      withTimed(createDrive([EVADES, reach("strikes", "box", cartWithout([silent]))]), (timed) => {
        const { tracks } = valueOf(trackWorlds(timed, worldsOf(timed, whole)));
        assert.equal(tracks.length, 1);
        placeAt(tracks[0]!, 2).forEach((value, axis) => near(value, expected[axis]!, 2 * distance, `the cart without ${silent}, axis ${axis}`));
      });
  });

  test("one that is read there from the bases alone is among them", (): void => {
    withTimed(createDrive([EVADES, reach("strikes", "box", cartWithout(["evades"])), reach("stays", "box", cartWithout(), "end")]), (timed) => {
      const { tracks } = valueOf(trackWorlds(timed, worldsOf(timed, whole)));
      assert.deepEqual(tracks.map(({ frame }) => frame.type === "derived" && frame.rule.type === "base" && frame.rule.without !== undefined), [true, false]);
    });
  });

  test("a movement that another one asks for has more silent statements, and an equal one is played once", (): void => {
    const drive = createDrive([
      reach("strikes", "box", cartWithout(["evades"])),
      reach("evades", "cart", { type: "base", frame: onBody("box"), without: ["leaves"] }),
      reach("leaves", "box", onBody("crate"), "end"),
      reach("again", "crate", cartWithout(["evades"])),
    ]);
    withTimed(drive, (timed) => {
      const spoke: (readonly string[])[] = [];
      const worlds: IWorlds = worldsOf(timed, (own, inside) => {
        spoke.push(speaking(own.staging));
        const { tracks } = valueOf(trackWorlds(own, inside));
        const { movement } = valueOf(groundMovement({ ...own, tracks }));
        return { success: true, value: { movement, tracks, loose: [] } };
      });
      valueOf(trackWorlds(timed, worlds));
      assert.deepEqual(spoke, [["drives", "strikes", "leaves", "again"], ["drives", "strikes", "evades", "again"], ["drives", "strikes", "again"]]);
      assert.equal(worlds.played.size, 3);
    });
  });

  test("two bodies that each meet the other one's way without a statement are played, one movement inside the other", (): void => {
    const drive = createDrive([
      reach("strikes", "box", cartWithout(["evades"])),
      reach("evades", "cart", { type: "base", frame: onBody("box"), without: ["leaves"] }),
      reach("leaves", "box", onBody("crate"), "end"),
    ]);
    withTimed(drive, (timed) => {
      const { tracks } = valueOf(whole(timed, null));
      assert.equal(tracks.length, 2);
      // Without its evasion the cart is there, and without its leaving the box has come to it.
      for (const track of tracks) placeAt(track, 2).forEach((value, axis) => near(value, [0, 0, 2][axis]!, 2 * distance, `a body at the meeting, axis ${axis}`));
    });
  });

  test("where no movement comes out the frame is read from the one that asks, and that is told", (): void => {
    withTimed(createDrive([EVADES, reach("strikes", "box", cartWithout(["evades"]))]), (timed) => {
      const told: IPasses.IFinding[] = [];
      const passes: IPasses = { ...timed.passes, tell: (finding) => told.push(finding) };
      const nothing: IWorlds["play"] = () => ({
        success: false, value: null,
        errors: [stagingFinding({ kind: "missing", segments: [], value: null, expected: "", reason: "The cart has no place.", fix: "" })],
      });
      const answer = valueOf(trackWorlds({ ...timed, passes }, worldsOf(timed, nothing)));
      assert.deepEqual(answer.tracks, []);
      assert.deepEqual(told.map(({ segments, value }) => [segments, value]), [[["statements", 5], "evades"]]);
      assert.ok(told[0]!.reason.includes("The cart has no place."));
      const [within] = answer.staging.statements[5]!.frames;
      assert.ok(within?.type === "fixed" && within.body === 0);
      assert.equal(answer.schedule.seconds, timed.schedule.seconds);
    });
  });

  test("a touch that is taken over from the whole staging is told where its frame is read", (): void => {
    withTimed(createDrive([EVADES, reach("strikes", "box", cartWithout(["evades"]))]), (timed) => {
      for (const [second, kinds] of [[1, ["uncalculated"]], [100, []]] as const) {
        const told: IPasses.IFinding[] = [];
        const passes: IPasses = { ...timed.passes, tell: (finding) => told.push(finding) };
        const [a, b] = [0, 1].map((body) => ({ type: "fixed", body, link: 0, site: -1, transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } }) as const);
        // Statement 5 asks for the frame, and none of these is left out with the evasion.
        const touches: ITimed["touches"] = [{ meeting: 5, relation: -1, second, a: a!, b: b! }];
        const { tracks } = valueOf(trackWorlds({ ...timed, passes, touches }, worldsOf(timed, (own, inside) => whole({ ...own, touches: [] }, inside))));
        assert.equal(tracks.length, 1);
        assert.deepEqual(told.map(({ kind }) => kind), kinds);
      }
    });
  });

  test("a staging without such a frame stays as it is", (): void => {
    withTimed(createDrive([EVADES, reach("strikes", "box", onBody("cart"))]), (timed) => {
      const answer = valueOf(trackWorlds(timed, worldsOf(timed, () => assert.fail("nobody asks for another movement"))));
      assert.equal(answer.staging, timed.staging);
      assert.deepEqual(answer.tracks, []);
    });
  });
});
