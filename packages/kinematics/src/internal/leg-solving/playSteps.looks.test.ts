import type { IAutoMovieStagingBody, IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { baseOf } from "../test/trial/baseOf";
import { createReachRig } from "../test/trial/createReachRig";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { momentAt } from "../test/trial/momentAt";
import { offsetFrom } from "../test/trial/offsetFrom";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import { playSteps } from "./playSteps";

const ARM: string = "arm";
const CARRIAGE: string = "carriage";

interface IMember {
  readonly body: IAutoMovieStagingBody;
  readonly statements: readonly IAutoMovieStagingStatement[];
}

/** An arm that shall reach a place once. The poses at its targets meet all that it is asked. */
const REACHES: IMember = {
  body: placeBody(ARM, createReachRig(ARM, ["y", "y"], 0.5, 20), { place: { ...TRIAL_ORIGIN, position: { x: 5, y: 0, z: 0 } } }, true),
  statements: [goalOnPlace("reaches", atMoment("off"), onBody(ARM, "tip"), { x: 5.45, y: 0, z: 0.6 })],
};

/** An arm whose tip shall stay in the world while its root drives off late, which no pose at its targets tells. */
const STAYS: IMember = {
  body: placeBody(CARRIAGE, createReachRig(CARRIAGE, ["y", "y"], 0.5, 45), {
    place: TRIAL_ORIGIN,
    values: [{ of: "h0", axis: "turn", value: -45.573 }, { of: "h1", axis: "turn", value: 91.146 }],
  }),
  statements: [
    baseOf("drives", CARRIAGE, spanOf(atMoment("start"), atMoment("end")), [], {
      root: {
        in: TRIAL_WORLD,
        keys: ([["start", 0], ["off", 0], ["end", 0.3]] as const).map(([at, x]) => ({ at: atMoment(at), place: { ...TRIAL_ORIGIN, position: { x, y: 0, z: 0 } } })),
      },
    }),
    {
      type: "goal", id: "stays", when: spanOf(atMoment("start"), atMoment("end")),
      aim: {
        type: "frame", in: offsetFrom(TRIAL_WORLD, { x: 0, y: 0, z: 0.7 }), frame: onBody(CARRIAGE, "tip"),
        hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } },
      },
    },
  ],
};

/** A look at the movement, or a solve with the bodies that it may move. */
type Work =
  | { readonly type: "look"; readonly checked: AutoMovieKinematicsBaseChecking.IChecked }
  | { readonly type: "solve"; readonly bodies: readonly string[] };

/** What some members, each a step of its own, take to be played. */
function play(...members: readonly IMember[]) {
  const timed = timeStaging({
    ...TRIAL_SETTING, id: "members", end: atMoment("end"), tolerance: { ...TRIAL_SETTING.tolerance, distance: 0.0005 },
    bodies: members.map(({ body }) => body),
    statements: [momentAt("start", 0), momentAt("off", 1.25), momentAt("end", 2), ...members.flatMap(({ statements }) => statements)],
  });
  assert.equal(timed.steps.length, members.length);
  const works: Work[] = [];
  const played = playSteps({
    ...timed, passes: {
      ...timed.passes,
      solvePose: (unit, props) => {
        works.push({ type: "solve", bodies: props.part.unknowns.map(({ body }) => props.staging.bodies[body]!.id) });
        return timed.passes.solvePose(unit, props);
      },
      checkBase: (unit, props) => {
        const answer = timed.passes.checkBase(unit, props);
        if (answer.success) works.push({ type: "look", checked: answer.value });
        return answer;
      },
    },
  }, { durations: [], limits: new Map(), wanted: [], counts: new Map() }, null);
  assert.ok(played.type === "played");
  assert.deepEqual(played.checked.violations, []);
  return { works, story: works.map((one) => (one.type === "look" ? "look" : one.bodies.join("+"))).join(" "), statements: timed.staging.statements };
}

test("a movement that misses nothing is looked at once, and another one once more behind each correction", (): void => {
  const met = play(REACHES);
  assert.ok(met.works[0]?.type === "solve", met.story);
  assert.deepEqual(met.works.map(({ type }) => type === "look"), met.works.map((_, index) => index === met.works.length - 1), met.story);

  const corrected = play(STAYS);
  const looks: readonly number[] = corrected.works.flatMap(({ type }, index) => (type === "look" ? [index] : []));
  assert.ok(looks.length > 1, corrected.story);
  // The last look is the end of the work, and no look follows another one with nothing solved between both.
  assert.equal(looks.at(-1), corrected.works.length - 1, corrected.story);
  assert.ok(looks.every((one, index) => index === 0 || one - looks[index - 1]! > 1), corrected.story);
});

test("the corrections of one body solve and judge nothing again of another one that it does not touch", (): void => {
  const { works, story, statements } = play(REACHES, STAYS);
  const last = (body: string): number => works.map((one) => one.type === "solve" && one.bodies.includes(body)).lastIndexOf(true);
  const first: number = works.findIndex(({ type }, index) => type === "look" && index > last(ARM));
  assert.ok(last(ARM) >= 0 && first < last(CARRIAGE), story);
  // All that was solved of the arm was solved before anybody has looked at it.
  assert.ok(works.slice(0, last(ARM)).every(({ type }) => type === "solve"), story);

  const number: number = statements.findIndex(({ address }) => address.path.at(-1) === "reaches");
  const answers = works.slice(first).flatMap((one) =>
    (one.type === "look" ? [one.checked.answers.requirements.find(({ asked }) => asked?.name.startsWith(`${number}/`) === true)] : []));
  assert.ok(answers.length > 2 && answers[0] !== undefined, story);
  assert.ok(answers.every((one) => one === answers[0]), story);
});
