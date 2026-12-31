import type { IAutoMovieRig, IAutoMovieStagingMeeting } from "@automovie/interface";
import type { AutoMoviePhysicsLooseSimulation } from "@automovie/physics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";
import { contactsOfLoose } from "./contactsOfLoose";

type IContact = AutoMoviePhysicsLooseSimulation.IContact;

const PLAIN: IAutoMovieRig = createBlockRig({ id: "plain", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });
/** A block with a second solid beside its first one. */
const RIDGED: IAutoMovieRig = {
  ...PLAIN,
  links: PLAIN.links.map((link) => ({
    ...link, solids: [...link.solids, { kind: "sphere", id: "ridge", material: link.solids[0]!.material, radius: 0.02, transform: { ...TRIAL_ORIGIN, position: { x: 0, y: 0.1, z: 0 } } }],
  })),
};

/** What two bodies do as a meeting states it, where some of them move by themselves. */
function read(meeting: Pick<IAutoMovieStagingMeeting, "a" | "b" | "law">, loose: readonly number[]): readonly Omit<IContact, "statement" | "during">[] {
  const staging = {
    ...TRIAL_SETTING, id: "meets", end: atMoment("end"), bodies: [placeBody("hand", PLAIN), placeBody("blade", RIDGED)],
    statements: [
      momentAt("begin", 0), momentAt("end", 1),
      { type: "meeting" as const, id: "touch", during: spanOf(atMoment("begin"), atMoment("end")), ...meeting },
    ],
  };
  return withTimed(staging, (timed) => contactsOfLoose(timed, ({ body }) => loose.includes(body)).map(({ statement: _, during: __, ...rest }) => rest));
}

describe("What an author states about touches of loose things", (): void => {
  const whole = { a: { bodies: ["hand"] }, b: { bodies: ["blade"] } };

  test("of two bodies that both move by themselves the one that answers is handed over", (): void => {
    const [contact, ...rest] = read({ ...whole, law: { type: "solid", moves: "b" } }, [0, 1]);
    assert.deepEqual([contact?.moves, contact?.response, rest], ["b", { type: "meets" }, []]);
  });

  test("a ranked meeting stands behind a later one without a rank, so that it counts", (): void => {
    const during = spanOf(atMoment("begin"), atMoment("end"));
    const statement = withTimed({
      ...TRIAL_SETTING, id: "ranks", end: atMoment("end"), bodies: [placeBody("hand", PLAIN), placeBody("blade", RIDGED)],
      statements: [
        momentAt("begin", 0), momentAt("end", 1),
        { type: "meeting", id: "kept", during, ...whole, law: { type: "stick" }, rank: 1 },
        { type: "meeting", id: "after", during, ...whole, law: { type: "pass" } },
      ],
    }, (timed) => contactsOfLoose(timed, ({ body }) => body === 1).map(({ statement, response }) => [timed.staging.statements[statement]!.statement.id, response]));
    assert.deepEqual(statement, [["after", "passes"], ["kept", "sticks"]]);
  });

  test("where neither answers both pass each other", (): void => {
    assert.deepEqual(read({ ...whole, law: { type: "solid", moves: "none" } }, [0, 1]).map(({ moves, response }) => [moves, response]), [[undefined, { type: "meets" }], [undefined, "passes"]]);
  });

  test("a solid is handed over by its name, and a whole link without one", (): void => {
    const law: IAutoMovieStagingMeeting["law"] = { type: "pass" };
    const [one] = read({ ...whole, b: { bodies: ["blade"], only: [{ body: "blade", part: "ridge" }] }, law }, [1]);
    assert.deepEqual(one?.b, [{ body: 1, link: 0, loose: null, solids: ["ridge"] }]);
    const [other] = read({ ...whole, b: { bodies: ["blade"], only: [{ body: "blade", part: "plainBody" }] }, law }, [1]);
    assert.deepEqual(other?.b, [{ body: 1, link: 0, loose: null }]);
  });

  test("C106: contactsOfLoose skips interval lookup for non-relation and non-meeting statements", (): void => {
    const instants = Array.from({ length: 24 }, (_, i) => momentAt(`m${i}`, i * 0.04));
    withTimed({
      ...TRIAL_SETTING, id: "skip-instants", end: atMoment("end"),
      bodies: [placeBody("hand", PLAIN), placeBody("blade", RIDGED)],
      statements: [
        momentAt("begin", 0), momentAt("end", 1),
        ...instants,
        { type: "meeting", id: "touch", during: spanOf(atMoment("begin"), atMoment("end")), ...whole, law: { type: "pass" } },
      ],
    }, (timed) => {
      let fromReads: number = 0;
      const instrumented = {
        ...timed,
        staging: {
          ...timed.staging,
          statements: timed.staging.statements.map((one) => new Proxy(one, {
            get(target, prop, receiver) {
              if (prop === "from" && target.statement.type === "instant") ++fromReads;
              return Reflect.get(target, prop, receiver);
            },
          })),
        },
      };
      const contacts = contactsOfLoose(instrumented, ({ body }) => body === 1);
      assert.equal(contacts.length, 1);
      assert.equal(fromReads, 0);
    });
  });
});
